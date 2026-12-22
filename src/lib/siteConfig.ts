import { useEffect, useState } from 'react';
import { getSiteConfig } from './api';
import type { SiteConfig } from '../types';

const FALLBACK: SiteConfig = {
  turnstileEnabled: false,
  turnstileSiteKey: '',
  moderation: 'local',
  maxMessageLength: 400,
};

let cached: SiteConfig | null = null;
let pending: Promise<SiteConfig> | null = null;

export function warmSiteConfig(): void {
  if (cached || pending) return;
  const request = getSiteConfig().then((cfg) => {
    cached = cfg;
    return cfg;
  });
  pending = request;
  void request.catch(() => {
    if (pending === request) pending = null;
  });
}

export function useSiteConfig(): SiteConfig {
  const [config, setConfig] = useState<SiteConfig>(cached ?? FALLBACK);
  useEffect(() => {
    if (cached) {
      setConfig(cached);
      return;
    }
    warmSiteConfig();
    let alive = true;
    const request = pending;
    if (request) {
      void request.then((cfg) => {
        if (alive) setConfig(cfg);
      });
    }
    return () => {
      alive = false;
    };
  }, []);
  return config;
}
