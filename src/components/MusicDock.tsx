import { MusicIcon, NextIcon, PauseIcon, PlayIcon } from './Icons';
import { useI18n } from '../lib/i18n';
import { useSound } from '../lib/sound';

/**
 * Compact player shown on a tree page when the tree has background music.
 * Play/pause turns the tree's sound on and controls the looping playlist.
 */
export function MusicDock({ className = '' }: { className?: string }) {
  const { t } = useI18n();
  const { music } = useSound();
  const { playlist, index, current, playing, toggle, next } = music;
  if (!current || !playlist.length) return null;
  const multiple = playlist.length > 1;
  const sub = current.artist || t.music?.nowPlaying || 'Now playing';

  return (
    <div className={`music-dock ${className}`.trim()} role="group" aria-label={t.music?.label ?? 'Background music'}>
      <button
        type="button"
        className="music-dock__btn music-dock__btn--main"
        onClick={toggle}
        aria-label={playing ? (t.music?.pause ?? 'Pause music') : (t.music?.play ?? 'Play music')}
        aria-pressed={playing}
      >
        {playing ? <PauseIcon size={15} /> : <PlayIcon size={15} />}
      </button>
      <span className="music-dock__note" aria-hidden>
        <MusicIcon size={14} />
      </span>
      <div className="music-dock__meta">
        <span className="music-dock__title">{current.title}</span>
        <span className="music-dock__sub">
          {sub}
          {multiple ? ` · ${index + 1}/${playlist.length}` : ''}
        </span>
      </div>
      {multiple && (
        <button
          type="button"
          className="music-dock__btn"
          onClick={next}
          aria-label={t.music?.next ?? 'Next song'}
        >
          <NextIcon size={15} />
        </button>
      )}
    </div>
  );
}
