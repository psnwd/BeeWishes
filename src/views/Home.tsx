import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from '../lib/router';
import { applyHomeSeo } from '../lib/seo';
import { localizedPath } from '../lib/routes';
import { makeHomeGifts } from '../lib/giftLayout';
import { TopBar } from '../components/TopBar';
import { KofiButton } from '../components/KofiButton';
import { SceneSkeleton } from '../components/SceneSkeleton';
import { MusicDock } from '../components/MusicDock';
import { PlayIcon } from '../components/Icons';
import { useI18n } from '../lib/i18n';
import { useIsDesktop } from '../lib/hooks';
import { useMusicLibrary } from '../lib/music';
import { useSound } from '../lib/sound';
import { useSceneStore } from '../store/scene';
import { DEFAULT_LOOK, type TreeLook } from '../types';
import { getTree } from '../lib/api';
import { decodePattern } from '../lib/patternCode';
import { forgetTree, listMyTrees, saveOwnedTree } from '../lib/storage';
import { afterFirstPaint, scheduleIdle } from '../lib/idle';

// The 3D bundle is requested only when the home page mounts, so guide and code
// pages never download Three.js.
const loadScene = () => import('../three/Scene');
const Scene = lazy(loadScene);
const CreatePanel = lazy(() => import('../components/CreatePanel').then((m) => ({ default: m.CreatePanel })));
const EnterTreeModal = lazy(() => import('../components/EnterTreeModal').then((m) => ({ default: m.EnterTreeModal })));
const HelpModal = lazy(() => import('../components/HelpModal').then((m) => ({ default: m.HelpModal })));

/**
 * The hero tree on the home page: always the Fat silhouette, dressed to be
 * eye-catching — colourful chasing lights, pearl garland, glass baubles,
 * star topper, falling snow, a slow spin and a fox companion by the plinth.
 */
const HOME_SHOWCASE_LOOK: TreeLook = {
  ...DEFAULT_LOOK,
  treeType: 'gordo',
  pet: 'zorro',
  topper: 'estrella',
  topperSize: 'medium',
  lights: 'colores',
  lightAnim: 'chase',
  ornaments: 'cristal',
  garland: 'perlas',
  snow: true,
  spin: true,
  blink: false,
};

interface SavedEntry {
  id: string;
  key: string;
  name: string;
  at: string;
  n: number | null;
}

export function Home({ patternToken }: { patternToken?: string }) {
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const location = useLocation();
  const onPatternPath = location.pathname.startsWith('/p/');
  const isDesktop = useIsDesktop();
  const { play, music, enabled, setEnabled } = useSound();
  const setInsets = useSceneStore((s) => s.setInsets);
  const triggerBurst = useSceneStore((s) => s.triggerBurst);

  // The landing showcase uses the same music library as tree pages: when the
  // visitor turns sound on (top-bar speaker or the dock play button) a real
  // song streams through the analyser, so the sound box follows the actual
  // bass and highs instead of an invented beat.
  const { tracks: showcaseLibrary } = useMusicLibrary(true);
  const showcaseMusic = useMemo(() => showcaseLibrary.slice(0, 3), [showcaseLibrary]);
  const setPlaylist = music.setPlaylist;
  useEffect(() => {
    setPlaylist(showcaseMusic);
    return () => setPlaylist([]);
  }, [showcaseMusic, setPlaylist]);
  const decodedPattern = useMemo(() => (patternToken ? decodePattern(patternToken) : null), [patternToken]);
  const patternFrom = useMemo(() => {
    if (!patternToken) return '';
    const raw = new URLSearchParams(location.search).get('from') ?? '';
    return raw.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 22);
  }, [location.search, patternToken]);
  const [look, setLook] = useState<TreeLook>(() => decodedPattern ?? HOME_SHOWCASE_LOOK);
  const [patternActive, setPatternActive] = useState(() => Boolean(decodedPattern));
  const prevPatternToken = useRef<string | undefined>(patternToken);
  const [createOpen, setCreateOpen] = useState(false);
  const [enterOpen, setEnterOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [sceneMounted, setSceneMounted] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const [started, setStarted] = useState(false);
  const colRef = useRef<HTMLDivElement | null>(null);
  const topRef = useRef<HTMLElement | null>(null);
  const bottomRef = useRef<HTMLElement | null>(null);
  const [saved, setSaved] = useState<SavedEntry[]>([]);
  const [savedChecked, setSavedChecked] = useState(false);

  const gifts = useMemo(() => makeHomeGifts(), []);

  // Any click that turns sound on counts as the first tap: the invitation
  // never comes back after the visitor has muted again.
  useEffect(() => {
    if (enabled) setStarted(true);
  }, [enabled]);

  const wakeTree = useCallback(() => {
    if (started) return;
    setStarted(true);
    setEnabled(true);
    play('sparkle');
    const bursts: { position: [number, number, number]; color: string }[] = [
      { position: [-0.7, 1.9, 0.55], color: '#ffd690' },
      { position: [0.85, 1.35, 0.55], color: '#ff9d7a' },
      { position: [0.1, 3.1, 0.3], color: '#bfe3c2' },
    ];
    bursts.forEach(({ position, color }, i) => {
      window.setTimeout(() => triggerBurst(position, color), 140 + i * 210);
    });
  }, [started, setEnabled, play, triggerBurst]);

  // The home hero always shows the Fat tree. Shared looks (/p/<token>) render
  // exactly as shared, and the create panel previews whatever tree type the
  // visitor picks while customizing.
  const sceneLook = useMemo<TreeLook>(
    () => ({
      ...look,
      treeType: patternActive || createOpen ? look.treeType : 'gordo',
      // The idle landing showcase spins at half speed; when the editor is open
      // (or a shared look is shown) the preview follows the chosen speed.
      spinSpeed: patternActive || createOpen ? (look.spinSpeed ?? 1) : 0.5,
    }),
    [look, patternActive, createOpen],
  );

  // Pattern links (/p/<token>) share the home page's canonical head, so only
  // update metadata when we are actually on a localized home URL.
  useEffect(() => {
    if (!onPatternPath) applyHomeSeo(locale);
  }, [locale, onPatternPath]);

  useEffect(() => {
    // Start downloading the 3D bundle as soon as Home mounts so it is ready by first paint.
    void loadScene();
    return afterFirstPaint(() => setSceneMounted(true), 20, 180);
  }, []);

  useEffect(
    () =>
      afterFirstPaint(() => {
        scheduleIdle(() => {
          void import('../components/CreatePanel');
          void import('../components/EnterTreeModal');
        }, 1200);
      }, 500, 1200),
    [],
  );

  useEffect(() => {
    const state = location.state as { openCreate?: boolean } | null;
    if (state?.openCreate) {
      setCreateOpen(true);
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.state, location.pathname, navigate]);

  // /p/<token> renders the shared pattern on the live tree; leaving it resets to the default look.
  useEffect(() => {
    if (patternToken && !decodedPattern) {
      navigate('/', { replace: true });
      return;
    }
    if (decodedPattern) {
      setLook(decodedPattern);
      setPatternActive(true);
    } else if (prevPatternToken.current) {
      setLook(HOME_SHOWCASE_LOOK);
      setPatternActive(false);
    }
    prevPatternToken.current = patternToken;
  }, [patternToken, decodedPattern, navigate]);

  // Only offer "See my tree" for keys this browser can still prove it owns.
  // Stale local entries (server reset, other device, cleared data) are dropped.
  useEffect(() => {
    let alive = true;
    const mine = listMyTrees();
    if (!mine.length) {
      setSaved([]);
      setSavedChecked(true);
      return;
    }
    const entries: SavedEntry[] = mine
      .map(({ id, key, info }) => ({ id, key, name: info?.name ?? '', at: info?.at ?? '', n: null as number | null }))
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 4);

    (async () => {
      const verified = await Promise.all(
        entries.map(async (entry): Promise<SavedEntry | null> => {
          try {
            const res = await getTree(entry.id, entry.key || undefined);
            if (!res.isOwner) {
              forgetTree(entry.id);
              return null;
            }
            const next: SavedEntry = {
              ...entry,
              name: res.tree.ownerName || entry.name,
              at: res.tree.createdAt || entry.at,
              n: res.gifts.length,
            };
            saveOwnedTree(entry.id, entry.key, { name: next.name, at: next.at });
            return next;
          } catch (err) {
            const status = (err as { status?: number }).status;
            if (status === 404 || status === 410) {
              forgetTree(entry.id);
              return null;
            }
            // Offline / transient error: keep the stored key, but don't show a broken shortcut.
            return null;
          }
        }),
      );
      if (!alive) return;
      setSaved(verified.filter((e): e is SavedEntry => Boolean(e)).sort((a, b) => b.at.localeCompare(a.at)));
      setSavedChecked(true);
    })();

    return () => {
      alive = false;
    };
  }, []);

  const computeInsets = useCallback(() => {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const topbar = isDesktop ? 64 : 58;
    if (createOpen) {
      if (isDesktop) {
        setInsets({ top: topbar + 22, right: 500, bottom: 64, left: 42 });
      } else {
        const ratio = H < 700 ? 0.78 : 0.6;
        const bottom = Math.round(H * ratio) + 8;
        setInsets({ top: topbar + 10, right: 4, bottom, left: 4 });
      }
      return;
    }
    if (isDesktop) {
      const colRect = colRef.current?.getBoundingClientRect();
      const left = Math.min(Math.round(W * 0.5), Math.round((colRect?.right ?? W * 0.42) + 28));
      setInsets({ top: topbar + 24, right: Math.round(W * 0.035), bottom: 54, left });
      return;
    }
    const topRect = topRef.current?.getBoundingClientRect();
    const actionsH = bottomRef.current?.offsetHeight ?? 160;
    const top = topRect ? Math.max(topbar + 8, topRect.bottom + 10) : topbar + 210;
    const bottom = actionsH + 4 + 24;
    setInsets({ top, right: 2, bottom, left: 2 });
  }, [createOpen, isDesktop, setInsets]);

  useLayoutEffect(() => {
    computeInsets();
    const ro = new ResizeObserver(() => computeInsets());
    if (colRef.current) ro.observe(colRef.current);
    if (topRef.current) ro.observe(topRef.current);
    if (bottomRef.current) ro.observe(bottomRef.current);
    window.addEventListener('resize', computeInsets);
    const timer = window.setTimeout(computeInsets, 450);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', computeInsets);
      window.clearTimeout(timer);
    };
  }, [computeInsets, saved.length]);

  const hideChrome = createOpen;
  const showWake = sceneReady && !enabled && !started && !createOpen;
  const primary = savedChecked ? saved[0] : undefined;
  const facts = (t.home.facts ?? []) as { value: string; label: string }[];
  const sharedLines: string[] = patternFrom
    ? ((t.pattern?.sentLines as ((name: string) => string[]) | undefined)?.(patternFrom) ?? [
        `${patternFrom} styled this`,
        'for you.',
      ])
    : ((t.pattern?.generalLines as string[] | undefined) ?? ['A little tree', 'styled for you.']);
  const styleBits = [
    t.treeType?.opts?.[look.treeType ?? 'clasico'] ?? look.treeType ?? 'clasico',
    t.look?.colors?.[look.color] ?? look.color,
    t.look?.toppers?.[look.topper] ?? look.topper,
    t.look?.lightsOpts?.[look.lights] ?? look.lights,
    t.look?.ornamentsOpts?.[look.ornaments] ?? look.ornaments,
    ...(look.pet && look.pet !== 'ninguna' ? [t.pet?.opts?.[look.pet] ?? look.pet] : []),
  ];

  function openCreate() {
    play('tap');
    setCreateOpen(true);
  }

  function startBlank() {
    play('tap');
    prevPatternToken.current = undefined;
    setLook(HOME_SHOWCASE_LOOK);
    setPatternActive(false);
    navigate('/', { replace: true });
  }

  return (
    <main className={`home ${hideChrome ? 'is-customizing' : ''} ${sceneReady ? 'scene-is-ready' : ''} ${showWake ? 'is-asleep' : ''} ${sceneLook.light === 'night' ? 'is-night' : ''}`}>
      <div
        className={`scene-layer ${sceneReady ? 'is-ready' : ''}`}
        aria-hidden
        data-scene-ready={sceneReady ? 'true' : 'false'}
        onClick={showWake ? wakeTree : undefined}
      >
        <SceneSkeleton ready={sceneReady} label={t.loader?.label} />
        {sceneMounted && (
          <Suspense fallback={null}>
            <Scene
              look={sceneLook}
              gifts={gifts}
              onReady={() => setSceneReady(true)}
              showMusicBox
              musicPlaying={music.playing}
            />
          </Suspense>
        )}
      </div>

      <TopBar onHelp={() => setHelpOpen(true)} />

      {/* Showcase player: plays the music library through the analyser for the sound box. */}
      {!hideChrome && !showWake && <MusicDock className="music-dock--showcase" />}

      {showWake && (
        <button type="button" className="wake-tree" onClick={wakeTree}>
          <span className="wake-tree__disc" aria-hidden="true">
            <PlayIcon size={20} />
          </span>
          <span className="wake-tree__text">
            <strong className="wake-tree__title">{t.home.wakeTitle}</strong>
            <span className="wake-tree__hint">{t.home.wakeHint}</span>
          </span>
        </button>
      )}

      {!hideChrome && (
        <div className="hero-col" ref={colRef}>
          <section className="hero" ref={topRef as React.RefObject<HTMLElement>}>
            {patternActive ? (
              <>
                <h1 className="hero-title hero-title--shared">
                  {sharedLines[0]}
                  <br />
                  <span className="hero-shared__tail">{sharedLines[1]}</span>
                </h1>
                <p className="hero-lede">
                  {t.pattern?.sentLede ??
                    'Every colour, light and ornament was picked with care. Keep it just as it is, or make it your own.'}
                </p>
                <div className="shared-look__style">
                  <span className="shared-look__style-label">{t.pattern?.styleLabel ?? 'The look:'}</span>
                  {styleBits.map((bit) => (
                    <span key={bit} className="shared-look__bit">
                      {bit}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <>
                <h1 className="hero-title">
                  {t.home.h1a}
                  <br />
                  {t.home.h1b}
                </h1>
                <p className="hero-lede">{t.home.lede}</p>
                <dl className="hero-facts">
                  {facts.map((f) => (
                    <div key={f.label} className="hero-fact">
                      <dt>{f.value}</dt>
                      <dd>{f.label}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </section>

          <section className="home-actions" ref={bottomRef as React.RefObject<HTMLElement>}>
            <div className="home-actions__primary">
              {patternActive ? (
                <>
                  <button type="button" className="btn btn--primary" onClick={openCreate}>
                    {t.pattern?.makeMine ?? 'Make it mine'}
                  </button>
                  <button type="button" className="btn btn--secondary" onClick={startBlank}>
                    {t.pattern?.blank ?? 'Start blank'}
                  </button>
                </>
              ) : primary ? (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => navigate(`/a/${primary.id}`)}
                >
                  {primary.name
                    ? ((t.home.seeTreeNamed as ((name: string) => string) | undefined)?.(primary.name) ?? t.home.seeMine)
                    : t.home.seeMine}
                  {primary.n !== null && primary.n > 0 && <span className="btn__count">{primary.n}</span>}
                </button>
              ) : (
                <button type="button" className="btn btn--primary" onClick={openCreate}>
                  {t.home.make}
                </button>
              )}
              {!patternActive && (
                <button type="button" className="btn btn--secondary" onClick={() => setEnterOpen(true)}>
                  {t.home.enterCode}
                </button>
              )}
            </div>
            {patternActive && (
              <div className="home-actions__secondary">
                <button type="button" className="text-link" onClick={() => setEnterOpen(true)}>
                  {t.home.haveTree} {t.home.enterCode}
                </button>
              </div>
            )}
            {!patternActive && saved.length > 0 && (
              <div className="home-actions__secondary">
                <button type="button" className="text-link" onClick={openCreate}>
                  {t.home.makeAnother}
                </button>
                {saved.slice(1, 3).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="text-link"
                    onClick={() => navigate(`/a/${s.id}`)}
                  >
                    {s.name ? t.home.anotherTree(s.name) : t.home.seeMine}
                    {s.n !== null && s.n > 0 ? ` (${t.home.mineGifts(s.n)})` : ''}
                  </button>
                ))}
              </div>
            )}
            <div className="home-actions__foot">
              <Link to={localizedPath(locale, 'guide')} className="support-link">
                <strong>{t.home.howItWorks}</strong>
              </Link>
              <KofiButton />
            </div>
          </section>
        </div>
      )}

      {createOpen && (
        <Suspense fallback={null}>
          <CreatePanel
            open={createOpen}
            onClose={() => setCreateOpen(false)}
            look={look}
            onLookChange={setLook}
            onCreated={(id) => navigate(`/a/${id}`, { state: { nuevo: true } })}
          />
        </Suspense>
      )}
      {enterOpen && (
        <Suspense fallback={null}>
          <EnterTreeModal open={enterOpen} onClose={() => setEnterOpen(false)} />
        </Suspense>
      )}
      {helpOpen && (
        <Suspense fallback={null}>
          <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} onEnterCode={() => setEnterOpen(true)} />
        </Suspense>
      )}
    </main>
  );
}
