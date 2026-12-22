"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import App from "~/App";
import { LaunchLoader } from "~/components/LaunchLoader";
import { LoaderStageProvider } from "~/components/LoaderStage";
import { I18nProvider } from "~/lib/i18n";
import { SoundProvider } from "~/lib/sound";
import { ToastProvider } from "~/components/Toast";
import { printConsoleBanner } from "~/lib/consoleBanner";
import { registerWebMcpTools } from "~/lib/webmcp";
import { warmSiteConfig } from "~/lib/siteConfig";

/** Minimum time the "Lighting the tree" splash stays up so its chase is seen. */
const SPLASH_MIN_MS = 800;
/** Minimum time the animation keeps playing after the live player takes over. */
const SPLASH_LIVE_SHOW_MS = 700;
/** Safety cap: leave the splash even if the Lottie player fails to load. */
const SPLASH_MAX_MS = 2000;
/** Matches the splash fade-out transition in styles.css. */
const SPLASH_FADE_MS = 380;

/**
 * Client boundary for the BeeWishes single-page app. The server renders a semantic
 * fallback (for search engines and AI crawlers) that stays until the app mounts.
 */
export function ClientRoot({ fallback }: { fallback?: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  const [loaderLive, setLoaderLive] = useState(false);
  const [launchLeaving, setLaunchLeaving] = useState(false);
  const [launchGone, setLaunchGone] = useState(false);
  const mountedAtRef = useRef(0);
  const liveAtRef = useRef(0);

  useEffect(() => {
    warmSiteConfig();
    printConsoleBanner();
    const unregisterWebMcp = registerWebMcpTools();
    mountedAtRef.current = performance.now();
    setMounted(true);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return () => {
      unregisterWebMcp?.();
    };
  }, []);

  // Keep the splash up until the live player is lighting the tree for a moment
  // (or until the safety cap), so the animated lights are visible on first load
  // and refresh instead of a frozen poster.
  useEffect(() => {
    if (!mounted) return;
    const now = performance.now();
    const leaveAt = loaderLive
      ? Math.max(mountedAtRef.current + SPLASH_MIN_MS, liveAtRef.current + SPLASH_LIVE_SHOW_MS)
      : mountedAtRef.current + SPLASH_MAX_MS;
    let goneTimer = 0;
    const leaveTimer = window.setTimeout(() => {
      setLaunchLeaving(true);
      goneTimer = window.setTimeout(() => setLaunchGone(true), SPLASH_FADE_MS);
    }, Math.max(0, leaveAt - now));
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(goneTimer);
    };
  }, [mounted, loaderLive]);

  return (
    <>
      {!mounted && fallback}
      {mounted && (
        <LoaderStageProvider value={!launchLeaving && !launchGone}>
          <I18nProvider>
            <SoundProvider>
              <ToastProvider>
                <App />
              </ToastProvider>
            </SoundProvider>
          </I18nProvider>
        </LoaderStageProvider>
      )}
      {!launchGone && (
        <LaunchLoader
          leaving={launchLeaving}
          onLive={() => {
            if (!liveAtRef.current) liveAtRef.current = performance.now();
            setLoaderLive(true);
          }}
        />
      )}
    </>
  );
}
