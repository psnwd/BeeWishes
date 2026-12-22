import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Overlay, PanelHeader } from './ui';
import { CheckIcon, PauseIcon, PlayIcon, SearchIcon, XIcon } from './Icons';
import { useI18n } from '../lib/i18n';
import { useSound } from '../lib/sound';
import {
  MAX_TREE_MUSIC,
  filterMusicTracks,
  searchMusicLibrary,
  useMusicLibrary,
  type MusicSearchResult,
} from '../lib/music';
import type { MusicTrack } from '../types';

/** Debounce for the indexed server search while typing. */
const SEARCH_DEBOUNCE_MS = 170;
/** Queries shorter than this filter the loaded library locally only. */
const SERVER_SEARCH_MIN = 2;

/**
 * Centered popup that lets the tree maker choose background songs.
 * Includes an instant search box (local filter immediately, indexed server
 * search as you type) and a per-row preview button.
 */
export function MusicPicker({
  open,
  onClose,
  selected,
  onSave,
  max = MAX_TREE_MUSIC,
}: {
  open: boolean;
  onClose: () => void;
  selected: string[];
  onSave: (ids: string[]) => void;
  max?: number;
}) {
  const { t } = useI18n();
  const { music } = useSound();
  const { pause: pauseBackground, resume: resumeBackground } = music;
  const musicPlayingRef = useRef(music.playing);
  musicPlayingRef.current = music.playing;
  const pausedForPickerRef = useRef(false);
  const { tracks, loading, failed, reload } = useMusicLibrary(open);
  const [draft, setDraft] = useState<string[]>(selected);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const previewRef = useRef<HTMLAudioElement | null>(null);

  // Search state: query string + latest server result (with the query it belongs to).
  const [query, setQuery] = useState('');
  const [remote, setRemote] = useState<(MusicSearchResult & { q: string }) | null>(null);

  useEffect(() => {
    if (open) {
      setDraft(selected.slice(0, max));
      setQuery('');
      setRemote(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const stopPreview = useCallback(() => {
    const audio = previewRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setPreviewId(null);
  }, []);

  // Pause the page's background playlist while the picker is open so a song
  // preview never overlaps it. (If music starts while the picker is open, for
  // example through the top-bar speaker, pause it again on the next render.)
  useEffect(() => {
    if (!open || !music.playing) return;
    pausedForPickerRef.current = true;
    pauseBackground();
  }, [open, music.playing, pauseBackground]);

  // Stop any preview when the popup closes or unmounts, and hand playback back
  // to the page playlist once the picker has closed.
  useEffect(() => {
    if (open) return;
    stopPreview();
    if (!pausedForPickerRef.current) return;
    pausedForPickerRef.current = false;
    resumeBackground();
  }, [open, stopPreview, resumeBackground]);
  useEffect(() => () => stopPreview(), [stopPreview]);

  const trimmedQuery = query.trim();

  // Indexed server search (debounced) once the query is long enough; results
  // are cached per query in `searchMusicLibrary`, so re-typing is free.
  useEffect(() => {
    if (!open) return;
    if (trimmedQuery.length < SERVER_SEARCH_MIN) {
      setRemote(null);
      return;
    }
    let alive = true;
    const timer = window.setTimeout(() => {
      searchMusicLibrary(trimmedQuery, { limit: 40 })
        .then((res) => {
          if (alive) setRemote({ ...res, q: trimmedQuery });
        })
        .catch(() => {
          /* Network hiccup: the local filter still shows matches. */
        });
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [trimmedQuery, open]);

  const localMatches = useMemo(() => filterMusicTracks(tracks, trimmedQuery), [tracks, trimmedQuery]);
  const remoteReady = trimmedQuery.length >= SERVER_SEARCH_MIN && remote?.q === trimmedQuery;
  const searchPending = trimmedQuery.length >= SERVER_SEARCH_MIN && !remoteReady;
  const visibleTracks = trimmedQuery.length === 0 ? tracks : remoteReady ? remote.tracks : localMatches;
  const resultTotal = remoteReady ? remote.total : visibleTracks.length;

  function changeQuery(next: string) {
    if (previewId) stopPreview();
    setQuery(next);
  }

  function clearQuery() {
    changeQuery('');
  }

  function togglePreview(track: MusicTrack) {
    if (previewId === track.id) {
      stopPreview();
      return;
    }
    // Pause the page playlist first; only one song plays at a time.
    if (musicPlayingRef.current) {
      pausedForPickerRef.current = true;
      pauseBackground();
    }
    let audio = previewRef.current;
    if (!audio) {
      audio = new Audio();
      audio.preload = 'none';
      audio.volume = 0.62;
      previewRef.current = audio;
    }
    audio.pause();
    audio.onended = () => setPreviewId(null);
    audio.onerror = () => setPreviewId(null);
    audio.src = track.url;
    setPreviewId(track.id);
    void audio.play().catch(() => setPreviewId(null));
  }

  function togglePick(id: string) {
    setDraft((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= max) return prev;
      return [...prev, id];
    });
  }

  function close() {
    stopPreview();
    onClose();
  }

  function save() {
    stopPreview();
    onSave(draft.slice(0, max));
    onClose();
  }

  const showSearch = tracks.length > 0 || trimmedQuery.length > 0;
  const showEmpty = !loading && !failed && tracks.length === 0 && trimmedQuery.length === 0;
  const showNoResults = !loading && !failed && trimmedQuery.length > 0 && visibleTracks.length === 0 && !searchPending;

  return (
    <Overlay open={open} onClose={close} variant="center" className="panel--music-picker" labelledBy="music-picker-title">
      <PanelHeader title={t.music?.pickerTitle ?? 'Music for your tree'} onClose={close} titleId="music-picker-title" />
      <div className="panel-body music-picker-body">
        <p className="music-picker-hint">{t.music?.pickerHint}</p>

        {showSearch && (
          <div className="music-search" role="search">
            <SearchIcon size={16} className="music-search__icon" />
            <input
              type="search"
              className="input music-search__input"
              value={query}
              onChange={(e) => changeQuery(e.target.value)}
              placeholder={t.music?.searchPlaceholder ?? 'Search songs by title'}
              aria-label={t.music?.searchLabel ?? 'Search songs'}
              autoComplete="off"
              autoCorrect="off"
              spellCheck={false}
              enterKeyHint="search"
            />
            {query && (
              <button
                type="button"
                className="music-search__clear"
                aria-label={t.music?.clearSearch ?? 'Clear search'}
                onClick={clearQuery}
              >
                <XIcon size={14} />
              </button>
            )}
          </div>
        )}

        <div className="music-picker-meta">
          <span className="music-picker-count" aria-live="polite">
            {t.music?.count ? t.music.count(draft.length) : `${draft.length} selected`}
          </span>
          <span className="music-picker-limit" aria-live="polite">
            {t.music?.results ? t.music.results(trimmedQuery ? resultTotal : tracks.length) : `${trimmedQuery ? resultTotal : tracks.length} songs`}
          </span>
        </div>

        {loading && <p className="music-picker-state">{t.common?.loading ?? 'Loading'}.</p>}

        {!loading && failed && (
          <div className="music-picker-state">
            <p>{t.music?.loadFailed ?? 'Could not load the songs.'}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={reload}>
              {t.music?.retry ?? 'Try again'}
            </button>
          </div>
        )}

        {showEmpty && <p className="music-picker-state">{t.music?.empty ?? 'No songs have been added yet.'}</p>}

        {showNoResults && (
          <div className="music-picker-state music-picker-state--no-results">
            <p>{t.music?.noResults ?? 'No songs match your search.'}</p>
            <button type="button" className="btn btn--ghost btn--sm" onClick={clearQuery}>
              {t.music?.clearSearch ?? 'Clear search'}
            </button>
          </div>
        )}

        {!loading && !failed && trimmedQuery.length > 0 && visibleTracks.length === 0 && searchPending && (
          <p className="music-picker-state">{t.common?.loading ?? 'Loading'}.</p>
        )}

        {visibleTracks.length > 0 && (
          <ul className="music-list" aria-busy={searchPending}>
            {visibleTracks.map((track) => {
              const checked = draft.includes(track.id);
              const full = !checked && draft.length >= max;
              const previewing = previewId === track.id;
              return (
                <li key={track.id} className={`music-row ${checked ? 'is-selected' : ''} ${full ? 'is-disabled' : ''}`}>
                  <button
                    type="button"
                    className="music-row__pick"
                    aria-pressed={checked}
                    disabled={full}
                    onClick={() => togglePick(track.id)}
                  >
                    <span className="check-box" aria-hidden>
                      {checked && <CheckIcon size={13} />}
                    </span>
                    <span className="music-row__text">
                      <span className="music-row__title">{track.title}</span>
                      {track.artist && <span className="music-row__artist">{track.artist}</span>}
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`music-row__play ${previewing ? 'is-playing' : ''}`}
                    aria-label={`${previewing ? (t.music?.pause ?? 'Pause') : (t.music?.preview ?? 'Preview')}: ${track.title}`}
                    aria-pressed={previewing}
                    onClick={() => togglePreview(track)}
                  >
                    {previewing ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="panel-foot">
        <div className="panel-actions">
          <button type="button" className="btn btn--ghost" onClick={close}>
            {t.common?.cancel ?? 'Cancel'}
          </button>
          <button type="button" className="btn btn--primary" onClick={save}>
            {t.music?.done ?? 'Done'}
          </button>
        </div>
      </div>
    </Overlay>
  );
}
