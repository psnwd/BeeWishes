import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import { Link } from '../lib/router';
import { useI18n } from '../lib/i18n';
import { useSound } from '../lib/sound';
import { localizedPath } from '../lib/routes';
import { VolumeIcon, VolumeOffIcon } from './Icons';
import type { Locale } from '../types';

const LANG_LABELS: Record<Locale, string> = { en: 'EN', es: 'ES', pt: 'PT', fr: 'FR', de: 'DE' };

export function TopBar({ onHelp, onHome }: { onHelp?: () => void; onHome?: () => void }) {
  const { t, locale, setLocale } = useI18n();
  const { enabled, toggle, volume, setVolume } = useSound();
  const pct = Math.round(volume * 100);
  const audible = enabled && pct > 0;

  // On desktop the slider pops out on hover / keyboard focus. Touch screens have
  // no hover, so tapping the speaker opens the popover to fine-tune the volume.
  const [volOpen, setVolOpen] = useState(false);
  const ctlRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!volOpen) return;
    const close = (e: PointerEvent) => {
      if (ctlRef.current && !ctlRef.current.contains(e.target as Node)) setVolOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setVolOpen(false);
    };
    window.addEventListener('pointerdown', close, true);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', close, true);
      window.removeEventListener('keydown', onKey);
    };
  }, [volOpen]);

  const onSpeakerClick = (e: MouseEvent<HTMLButtonElement>) => {
    toggle();
    const touchTap = e.nativeEvent instanceof PointerEvent && e.nativeEvent.pointerType === 'touch';
    const noHover = typeof window !== 'undefined' && window.matchMedia?.('(hover: none)').matches;
    if (touchTap || noHover) setVolOpen(true);
  };

  return (
    <header className="topbar">
      <Link to={localizedPath(locale, 'home')} className="wordmark" aria-label={t.topbar.home} onClick={onHome}>
        BeeWishes
      </Link>
      <nav className="topbar__end" aria-label={t.topbar.help}>
        {onHelp && (
          <button type="button" className="topbar__link" onClick={onHelp}>
            {t.topbar.help}
          </button>
        )}
        <label className="lang-toggle">
          <span className="sr-only">{t.topbar.language}</span>
          <select aria-label={t.topbar.language} value={locale} onChange={(e) => setLocale(e.target.value as Locale)}>
            <option value="en" lang="en">
              {LANG_LABELS.en}
            </option>
            <option value="es" lang="es">
              {LANG_LABELS.es}
            </option>
            <option value="pt" lang="pt-BR">
              {LANG_LABELS.pt}
            </option>
            <option value="fr" lang="fr">
              {LANG_LABELS.fr}
            </option>
            <option value="de" lang="de">
              {LANG_LABELS.de}
            </option>
          </select>
        </label>
        <div className={`sound-ctl ${volOpen ? 'is-open' : ''}`} ref={ctlRef}>
          <div className="sound-ctl__pop">
            <input
              type="range"
              className="sound-ctl__range"
              min={0}
              max={100}
              step={5}
              value={pct}
              onChange={(e) => setVolume(Number(e.target.value) / 100)}
              aria-label={t.topbar.volume}
              aria-valuetext={`${pct}%`}
              title={`${t.topbar.volume}: ${pct}%`}
              style={{ '--vol': `${pct}%` } as CSSProperties}
            />
          </div>
          <button
            type="button"
            className="topbar__icon"
            aria-pressed={audible}
            aria-label={audible ? t.topbar.soundOff : t.topbar.soundOn}
            onClick={onSpeakerClick}
          >
            {audible ? <VolumeIcon size={18} /> : <VolumeOffIcon size={18} />}
          </button>
        </div>
      </nav>
    </header>
  );
}
