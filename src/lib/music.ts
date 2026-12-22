import { useCallback, useEffect, useState } from 'react';
import { getMusicLibrary } from './api';
import type { MusicTrack } from '../types';

/** Generous safety cap on songs a tree can loop in the background. */
export const MAX_TREE_MUSIC = 50;

const CACHE_KEY = 'beewishes:music:library:v1';
/** Cached library is trusted without a network refresh for this long. */
const CACHE_FRESH_MS = 5 * 60_000;
/** Older than this is ignored (the library changed a lot since). */
const CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60_000;
const SEARCH_CACHE_TTL_MS = 2 * 60_000;
const SEARCH_CACHE_MAX = 60;

let cached: MusicTrack[] | null = null;
let cachedAt = 0;
let hydrated = false;
let pending: Promise<MusicTrack[]> | null = null;
const listeners = new Set<() => void>();

const searchCache = new Map<string, { at: number; value: MusicSearchResult }>();

function isTrack(value: unknown): value is MusicTrack {
  if (!value || typeof value !== 'object') return false;
  const t = value as Record<string, unknown>;
  return typeof t.id === 'string' && typeof t.title === 'string' && typeof t.url === 'string';
}

/** Load the persisted library once (localStorage) so repeat visits open instantly. */
function hydrateCache() {
  if (hydrated || typeof window === 'undefined') return;
  hydrated = true;
  if (cached) return;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as { at?: unknown; tracks?: unknown };
    const at = typeof parsed.at === 'number' ? parsed.at : 0;
    if (!at || Date.now() - at > CACHE_MAX_AGE_MS) return;
    if (!Array.isArray(parsed.tracks)) return;
    const tracks = parsed.tracks.filter(isTrack);
    if (!tracks.length) return;
    cached = tracks;
    cachedAt = at;
  } catch {
    /* storage unavailable or corrupt entry: fall back to the network */
  }
}

function persistCache() {
  if (typeof window === 'undefined' || !cached) return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify({ at: cachedAt, tracks: cached }));
  } catch {
    /* storage can be unavailable in private modes */
  }
}

function notify() {
  listeners.forEach((listener) => listener());
}

/** Fetch the music library once and cache it for the session (and across visits). */
export function loadMusicLibrary(force = false): Promise<MusicTrack[]> {
  hydrateCache();
  if (cached && !force) return Promise.resolve(cached);
  if (pending) return pending;
  pending = getMusicLibrary()
    .then((res) => {
      const list = Array.isArray(res.tracks) ? res.tracks : [];
      cached = list;
      cachedAt = Date.now();
      pending = null;
      persistCache();
      notify();
      return list;
    })
    .catch((err) => {
      pending = null;
      throw err;
    });
  return pending;
}

export function getCachedMusicLibrary(): MusicTrack[] | null {
  hydrateCache();
  return cached;
}

/**
 * React hook for the library. Pass `enabled = false` on pages that don't need
 * it (guide, code) so no request is made there.
 *
 * Fast path: a cached library (memory or localStorage) renders immediately
 * with `loading = false`; if it is older than a few minutes it is refreshed
 * quietly in the background. Without a cache it fetches normally.
 */
export function useMusicLibrary(enabled = true) {
  const [tracks, setTracks] = useState<MusicTrack[]>(() => (enabled ? cached ?? [] : []));
  const [loading, setLoading] = useState(enabled && !cached);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const sync = () => {
      if (!alive || !cached) return;
      setTracks(cached);
      setLoading(false);
      setFailed(false);
    };
    listeners.add(sync);
    hydrateCache();

    if (cached) {
      sync();
      // Stale-while-revalidate: the list is already on screen; refresh silently.
      if (Date.now() - cachedAt > CACHE_FRESH_MS) {
        loadMusicLibrary(true).catch(() => {});
      }
      return () => {
        alive = false;
        listeners.delete(sync);
      };
    }

    setLoading(true);
    setFailed(false);
    loadMusicLibrary()
      .then(sync)
      .catch(() => {
        if (!alive) return;
        setLoading(false);
        setFailed(true);
      });
    return () => {
      alive = false;
      listeners.delete(sync);
    };
  }, [enabled]);

  const reload = useCallback(() => {
    setLoading(true);
    setFailed(false);
    loadMusicLibrary(true)
      .then((list) => {
        setTracks(list);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
        setFailed(true);
      });
  }, []);

  return { tracks, loading, failed, reload };
}

/* --------------------------------- Search ---------------------------------- */

export type MusicSearchResult = { tracks: MusicTrack[]; total: number; hasMore: boolean };

/** Lowercase + strip diacritics so "pesame" also matches "Pésame". */
export function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');
}

/** Search tokens: lowercase, accent-folded, unique, max 5. */
export function musicSearchTokens(q: string): string[] {
  const out: string[] = [];
  for (const token of normalizeSearchText(q).split(/[^\p{L}\p{N}]+/u)) {
    if (!token) continue;
    const clipped = token.slice(0, 40);
    if (!out.includes(clipped)) out.push(clipped);
    if (out.length >= 5) break;
  }
  return out;
}

/** Instant client-side filter over an already loaded library (same rules as the server). */
export function filterMusicTracks(tracks: MusicTrack[], q: string): MusicTrack[] {
  const tokens = musicSearchTokens(q);
  if (!tokens.length) return tracks;
  return tracks.filter((track) => {
    const haystack = normalizeSearchText(`${track.title} ${track.artist ?? ''}`);
    return tokens.every((token) => haystack.includes(token));
  });
}

/**
 * Indexed server-side search (debounced by callers, cached per query so
 * repeated keystrokes / re-opening the picker never hit the API twice).
 */
export async function searchMusicLibrary(
  q: string,
  opts: { limit?: number; offset?: number } = {},
): Promise<MusicSearchResult> {
  const query = q.trim();
  const limit = opts.limit ?? 40;
  const offset = opts.offset ?? 0;
  if (!query) {
    const list = await loadMusicLibrary();
    return { tracks: list, total: list.length, hasMore: false };
  }
  const key = `${normalizeSearchText(query)}|${limit}|${offset}`;
  const hit = searchCache.get(key);
  if (hit && Date.now() - hit.at < SEARCH_CACHE_TTL_MS) return hit.value;

  const res = await getMusicLibrary({ q: query, limit, offset });
  const list = Array.isArray(res.tracks) ? res.tracks : [];
  const value: MusicSearchResult = {
    tracks: list,
    total: typeof res.total === 'number' ? res.total : list.length,
    hasMore: Boolean(res.hasMore),
  };
  if (searchCache.size >= SEARCH_CACHE_MAX) {
    const oldest = searchCache.keys().next().value;
    if (oldest !== undefined) searchCache.delete(oldest);
  }
  searchCache.set(key, { at: Date.now(), value });
  return value;
}

/** Resolve a tree's selected ids to tracks, keeping the chosen order. */
export function resolveMusicTracks(ids: string[] | undefined, library: MusicTrack[]): MusicTrack[] {
  if (!Array.isArray(ids) || !ids.length || !library.length) return [];
  const byId = new Map(library.map((track) => [track.id, track]));
  const out: MusicTrack[] = [];
  for (const id of ids) {
    const track = byId.get(id);
    if (track && !out.some((t) => t.id === track.id)) out.push(track);
    if (out.length >= MAX_TREE_MUSIC) break;
  }
  return out;
}

/** "Under Christmas Lights" / "Artist — Title" display helpers. */
export function musicSummary(ids: string[], library: MusicTrack[]): string {
  const tracks = resolveMusicTracks(ids, library);
  return tracks.map((t) => t.title).join(' · ');
}
