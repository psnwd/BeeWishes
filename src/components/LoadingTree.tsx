'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DotLottie as DotLottieInstance } from '@lottiefiles/dotlottie-react';

import { LOTTIE_WASM_URL } from '../lib/cdnAssets';
import { LOADER_SCENE } from '../lib/loaderScene';
import { LoadingTreePoster } from './LoadingTreePoster';
import { useSplashCoversStage } from './LoaderStage';

/**
 * "Lighting the tree" — a dotLottie animation (https://dotlottie.io/) rendered
 * on a single canvas by the LottieFiles player.
 *
 * Performance notes:
 *  - the player JS is code-split and only fetched on the client, after the
 *    server-rendered poster has already painted;
 *  - the WASM runtime is served from /lottie (same origin, no CDN);
 *  - the archive is ~2 KB and the scene uses opacity/scale only;
 *  - the player is paused and released shortly after the loader is dismissed,
 *    so it never competes with the 3D scene for frames;
 *  - prefers-reduced-motion skips playback and parks on the fully lit frame.
 */

const PLAYER_SRC = '/lottie/lighting-the-tree.lottie';
// WASM comes from the CDN (src/lib/cdnAssets.json); works cross-origin because
// ufs.sh sends `Access-Control-Allow-Origin: *` + `Content-Type: application/wasm`.
const WASM_URL = LOTTIE_WASM_URL;
const RELEASE_DELAY_MS = 420;

let playerModule: Promise<typeof import('@lottiefiles/dotlottie-react').DotLottieReact> | null = null;
function loadPlayer() {
  if (!playerModule) {
    playerModule = import('@lottiefiles/dotlottie-react').then((mod) => {
      mod.setWasmUrl(WASM_URL);
      return mod.DotLottieReact;
    });
  }
  return playerModule;
}
const DotLottie = dynamic(loadPlayer, { ssr: false, loading: () => null });

// Start fetching the player chunk as soon as this module evaluates on the
// client (instead of waiting for React effects after hydration), so the lights
// begin lighting the tree immediately on first load and refresh.
if (typeof window !== 'undefined') void loadPlayer().catch(() => {});

const LAYOUT = { fit: 'contain' as const, align: [0.5, 0.5] as [number, number] };
const RENDER_CONFIG = { autoResize: true, freezeOnOffscreen: true, devicePixelRatio: 2 };

function isPlayerLoaded(player: DotLottieInstance): boolean {
  const value = (player as unknown as { isLoaded?: (() => boolean) | boolean }).isLoaded;
  return typeof value === 'function' ? value.call(player) : Boolean(value);
}

/**
 * Skip the ~500 KB (gzip) WASM runtime on data-saver or 2G connections — the
 * poster plus hairline is the calmer choice there and keeps the 3D scene fast.
 */
function loaderAllowed(): boolean {
  const connection = (
    navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }
  ).connection;
  if (!connection) return true;
  if (connection.saveData) return false;
  return connection.effectiveType !== 'slow-2g' && connection.effectiveType !== '2g';
}

/**
 * Warm the archive and the WASM runtime at low request priority. The 3D scene
 * chunk and the tree model (the content the visitor is actually waiting for)
 * keep the connection first; by the time the player mounts, both files are in
 * the HTTP cache and playback starts immediately.
 *
 * Shared across every LoadingTree on the page (splash + scene skeleton) so the
 * WASM runtime is only ever fetched once.
 */
let warmPromise: Promise<void> | null = null;
function warmPlayerAssets(): Promise<void> {
  if (!warmPromise) {
    const request = (url: string) =>
      fetch(url, { priority: 'low' } as RequestInit).then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.arrayBuffer();
      });
    warmPromise = Promise.all([request(PLAYER_SRC), request(WASM_URL)]).then(
      () => undefined,
      (error) => {
        warmPromise = null;
        throw error;
      },
    );
  }
  return warmPromise;
}

export function LoadingTree({
  className = '',
  active = true,
  onLive,
}: {
  className?: string;
  /** False once the 3D scene is ready: the player holds its last frame while the loader fades out, then unmounts. */
  active?: boolean;
  /** Called once the dotLottie player has loaded and taken over from the static poster. */
  onLive?: () => void;
}) {
  const [shouldMount, setShouldMount] = useState(false);
  const [live, setLive] = useState(false);
  const [reduced, setReduced] = useState(false);
  const reducedRef = useRef(false);
  const playerRef = useRef<DotLottieInstance | null>(null);
  const onLiveRef = useRef(onLive);
  onLiveRef.current = onLive;
  const splashCovers = useSplashCoversStage();

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedRef.current = query.matches;
      setReduced(query.matches);
    };
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  // Mount the player only while the loader is on stage; release it once hidden.
  useEffect(() => {
    if (!active) {
      const player = playerRef.current;
      if (player) {
        try {
          player.pause();
        } catch {
          // Instance already destroyed.
        }
      }
      const timer = window.setTimeout(() => {
        playerRef.current = null;
        setLive(false);
        setShouldMount(false);
      }, RELEASE_DELAY_MS);
      return () => window.clearTimeout(timer);
    }
    // One live player at a time: while the launch splash owns the stage, the
    // scene skeleton stays on its static poster (same frame 0) underneath.
    if (shouldMount || splashCovers || !loaderAllowed()) return;

    let cancelled = false;
    warmPlayerAssets().then(
      () => {
        if (!cancelled) setShouldMount(true);
      },
      () => {
        // Network hiccup: stay on the static poster, which is frame 0.
      },
    );
    return () => {
      cancelled = true;
    };
  }, [active, shouldMount, splashCovers]);

  const handlePlayer = useCallback((player: DotLottieInstance | null) => {
    playerRef.current = player;
    if (!player) return;

    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      if (reducedRef.current) {
        try {
          player.pause();
          player.setFrame(LOADER_SCENE.litFrame);
        } catch {
          // Ignore playback errors on exotic engines; the poster stays visible.
        }
      }
      window.requestAnimationFrame(() => {
        setLive(true);
        onLiveRef.current?.();
      });
    };

    if (isPlayerLoaded(player)) {
      reveal();
      return;
    }
    const onLoad = () => {
      player.removeEventListener('load', onLoad);
      reveal();
    };
    player.addEventListener('load', onLoad);
  }, []);

  // Keep playback in sync with reduced-motion changes and with the loader's visibility.
  useEffect(() => {
    if (!live) return;
    const player = playerRef.current;
    if (!player) return;
    try {
      if (reduced) {
        player.pause();
        player.setFrame(LOADER_SCENE.litFrame);
      } else if (active) {
        player.play();
      }
    } catch {
      // Ignore playback errors; the static poster remains as a fallback.
    }
  }, [reduced, live, active]);

  return (
    <div className={`ltree ${className}`.trim()} aria-hidden="true">
      <LoadingTreePoster className="ltree__poster" />
      {shouldMount && (
        <div className={`ltree__player ${live ? 'is-live' : ''}`}>
          <DotLottie
            src={PLAYER_SRC}
            autoplay
            loop
            /* The archive is authored at 30 fps with calm opacity/scale motion:
               render native frames instead of interpolating at 60 Hz, which
               halves the canvas work while the 3D scene is compiling. */
            useFrameInterpolation={false}
            layout={LAYOUT}
            renderConfig={RENDER_CONFIG}
            dotLottieRefCallback={handlePlayer}
          />
        </div>
      )}
    </div>
  );
}
