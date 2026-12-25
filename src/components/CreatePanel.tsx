import { useEffect, useRef, useState } from 'react';
import { Overlay, PanelHeader } from './ui';
import { LookEditor } from './LookEditor';
import { MusicPicker } from './MusicPicker';
import { MusicIcon } from './Icons';
import { TurnstileWidget, type TurnstileHandle, type TurnstileStatus } from './Turnstile';
import { formatDate, useI18n } from '../lib/i18n';
import { OCCASIONS, getFeatureCopy, unlockAtForOccasion } from '../lib/features';
import type { Occasion } from '../types';
import { useIsDesktop } from '../lib/hooks';
import { useSound } from '../lib/sound';
import { useSiteConfig } from '../lib/siteConfig';
import { musicSummary, useMusicLibrary } from '../lib/music';
import type { TreeLook } from '../types';
import { createTree } from '../lib/api';
import { defaultUnlockAt } from '../lib/codes';
import { saveOwnedTree } from '../lib/storage';

export function CreatePanel({
  open,
  onClose,
  look,
  onLookChange,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  look: TreeLook;
  onLookChange: (look: TreeLook) => void;
  onCreated: (id: string, ownerKey: string) => void;
}) {
  const { t, locale } = useI18n();
  const isDesktop = useIsDesktop();
  const { play } = useSound();
  const config = useSiteConfig();
  const [name, setName] = useState('');
  const [occasion, setOccasion] = useState<Occasion>('navidad');
  const [busy, setBusy] = useState(false);
  const fc = getFeatureCopy(locale);
  const nextUnlockAt = () => (occasion === 'navidad' ? defaultUnlockAt() : unlockAtForOccasion(occasion));
  const opensNow = Date.parse(nextUnlockAt()) <= Date.now();
  const comingSoon = (
    {
      en: 'Coming soon',
      es: 'Próximamente',
      pt: 'Em breve',
      fr: 'Bientôt',
      de: 'Bald verfügbar',
      it: 'Prossimamente',
      ja: '近日公開',
      zh: '即将推出',
      ko: '곧 제공 예정',
      hi: 'जल्द आ रहा है',
      ru: 'Скоро',
      tr: 'Çok yakında',
      vi: 'Sắp ra mắt',
      id: 'Segera hadir',
    } as Record<string, string>
  )[locale] ?? 'Coming soon';
  const [error, setError] = useState('');
  const [namePopupOpen, setNamePopupOpen] = useState(false);
  const [popupName, setPopupName] = useState('');
  const [popupError, setPopupError] = useState('');
  const popupInputRef = useRef<HTMLInputElement | null>(null);
  const [musicIds, setMusicIds] = useState<string[]>([]);
  const [musicOpen, setMusicOpen] = useState(false);
  const { tracks: musicTracks } = useMusicLibrary(open);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] = useState<TurnstileStatus>('loading');
  // Turnstile is only mounted after the visitor actually submits "Make my tree".
  const [captchaRequested, setCaptchaRequested] = useState(false);
  const turnstileRef = useRef<TurnstileHandle | null>(null);
  const pendingNameRef = useRef<string | null>(null);
  const captchaRetryRef = useRef(0);
  const captchaActive = Boolean(config.turnstileEnabled && config.turnstileSiteKey);

  useEffect(() => {
    if (open) {
      setName('');
      setError('');
      setBusy(false);
      setCaptchaToken(null);
      setCaptchaStatus('loading');
      setCaptchaRequested(false);
      pendingNameRef.current = null;
      captchaRetryRef.current = 0;
      setMusicIds([]);
      setMusicOpen(false);
      setOccasion('navidad');
    } else {
      setNamePopupOpen(false);
      setPopupError('');
      setMusicOpen(false);
      setCaptchaRequested(false);
      pendingNameRef.current = null;
    }
  }, [open]);

  function openNamePopup() {
    setPopupName(name);
    setPopupError('');
    setNamePopupOpen(true);
  }

  function closeNamePopup() {
    if (busy) return;
    setNamePopupOpen(false);
    setPopupError('');
    // Keep the reminder visible in the panel if the name is still missing.
    if (!name.trim()) setError(t.create.needName);
  }

  function handleCaptchaToken(token: string | null) {
    setCaptchaToken(token);
    if (token && pendingNameRef.current) {
      const ownerName = pendingNameRef.current;
      pendingNameRef.current = null;
      void createWithName(ownerName, token);
    }
  }

  async function createWithName(ownerName: string, token: string | null = captchaToken) {
    if (captchaActive && !token) {
      // Show the human-verification challenge only now, when the visitor submits.
      pendingNameRef.current = ownerName;
      setError('');
      setCaptchaRequested(true);
      // Clicking again after an expired / failed check gives the widget another try.
      if (captchaRequested) turnstileRef.current?.reset();
      return;
    }
    pendingNameRef.current = null;
    setError('');
    setBusy(true);
    try {
      const res = await createTree({
        ownerName,
        unlockAt: nextUnlockAt(),
        lang: locale,
        occasion,
        look,
        music: musicIds,
        captcha: token,
      });
      saveOwnedTree(res.id, res.ownerKey, { name: ownerName, at: new Date().toISOString() });
      play('success');
      setBusy(false);
      captchaRetryRef.current = 0;
      setCaptchaRequested(false);
      setCaptchaToken(null);
      setName('');
      setMusicIds([]);
      onCreated(res.id, res.ownerKey);
    } catch (err) {
      setBusy(false);
      const code = (err as { code?: string }).code ?? '';
      if (code === 'need_name') {
        // Server says the name is missing: ask for it in the popup.
        openNamePopup();
      } else if (code === 'too_many_requests') setError(t.errors?.tooFast ?? t.create.failed);
      else if (code === 'captcha_unavailable') setError(t.captcha.unavailable);
      else if (code === 'captcha_required' || code === 'captcha_failed') setError(t.captcha.failed);
      else setError(t.create.failed);
      // Turnstile tokens are single-use; always refresh the widget before a retry.
      if (captchaActive) {
        const wrongCaptcha = code === 'captcha_required' || code === 'captcha_failed';
        // Retry automatically once after a refreshed check; if it keeps failing, let the visitor retry manually.
        if (wrongCaptcha && captchaRetryRef.current < 1) {
          captchaRetryRef.current += 1;
          pendingNameRef.current = ownerName;
        }
        turnstileRef.current?.reset();
        setCaptchaToken(null);
      }
      play('error');
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const ownerName = name.trim();
    if (!ownerName) {
      // No name yet: open a popup that has the message and the input box together.
      play('tap');
      openNamePopup();
      return;
    }
    // A fresh click from the visitor restarts the verification retry budget.
    captchaRetryRef.current = 0;
    void createWithName(ownerName);
  }

  function submitNamePopup(e: React.FormEvent) {
    e.preventDefault();
    const value = popupName.trim();
    if (!value) {
      setPopupError(t.create.needName);
      popupInputRef.current?.focus();
      play('error');
      return;
    }
    setName(value);
    setNamePopupOpen(false);
    setPopupError('');
    play('tap');
    // Continue straight to creating the tree — the user does not have to submit twice.
    captchaRetryRef.current = 0;
    void createWithName(value);
  }

  return (
    <>
      <Overlay
        open={open}
        onClose={onClose}
        variant={isDesktop ? 'right' : 'bottom'}
        className="panel--create"
        overlayClassName="overlay--live"
        labelledBy="create-title"
      >
        <PanelHeader
          title={t.create.title}
          subtitle={t.create.subtitle}
          onClose={onClose}
          titleId="create-title"
        />
        <form className="panel-form" onSubmit={submit} noValidate>
          <div className="panel-body create-body">
            <div className="field">
              <label className="field-label" htmlFor="owner-name">
                {t.create.nameLabel}
              </label>
              <input
                id="owner-name"
                data-autofocus="true"
                className="input"
                placeholder={t.create.namePlaceholder}
                autoComplete="given-name"
                maxLength={40}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                aria-invalid={Boolean(error)}
              />
            </div>
            <fieldset className="look-group occasion-field">
              <legend className="group-label">
                {fc.occasions.label} <span className="group-value">{fc.occasions.opts[occasion].label}</span>
              </legend>
              <div className="occasion-opts">
                {OCCASIONS.map((id) => {
                  const locked = id !== 'navidad';
                  return (
                    <label
                      key={id}
                      className={`opt opt--text ${occasion === id ? 'is-selected' : ''} ${locked ? 'is-disabled is-locked' : ''}`}
                      title={locked ? comingSoon : undefined}
                    >
                      <input
                        type="radio"
                        name="occasion"
                        checked={occasion === id}
                        disabled={locked}
                        onChange={() => {
                          if (locked) return;
                          setOccasion(id);
                          play('tap');
                        }}
                      />
                      <span>
                        {fc.occasions.opts[id].label}
                        {locked && <em className="occasion-soon">{comingSoon}</em>}
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="hint occasion-hint">
                {opensNow
                  ? fc.occasions.openNow
                  : fc.occasions.opensLabel(formatDate(nextUnlockAt(), locale))}
              </p>
            </fieldset>
            <div className="music-pick">
              <div className="music-pick__text">
                <span className="music-pick__label">{t.music?.label ?? 'Background music'}</span>
                <span className="music-pick__value">
                  {musicIds.length ? musicSummary(musicIds, musicTracks) : (t.music?.none ?? 'No music')}
                </span>
              </div>
              <button type="button" className="btn btn--ghost btn--sm music-pick__btn" onClick={() => setMusicOpen(true)}>
                <MusicIcon size={15} />
                {musicIds.length ? (t.music?.change ?? 'Change songs') : (t.music?.choose ?? 'Choose songs')}
              </button>
            </div>
            <div className="look-editor-wrap">
              <div className="section-caption">
                <span>{t.create.previewHint}</span>
                <span className="section-caption__line" />
              </div>
              <LookEditor look={look} onChange={onLookChange} idPrefix="create" ownerName={name} showPattern={false} />
            </div>
          </div>
          <div className="panel-foot">
            {captchaActive && captchaRequested && (
              <div className="captcha-block">
                <TurnstileWidget
                  ref={turnstileRef}
                  siteKey={config.turnstileSiteKey}
                  action="tree"
                  onToken={handleCaptchaToken}
                  onStatus={setCaptchaStatus}
                />
                {captchaStatus === 'loading' && (
                  <p className="hint captcha-hint captcha-hint--muted">{t.captcha.loading}</p>
                )}
                {captchaStatus === 'error' && <p className="hint captcha-hint">{t.captcha.error}</p>}
                {captchaStatus === 'expired' && <p className="hint captcha-hint">{t.captcha.expired}</p>}
              </div>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
              {busy ? t.create.creating : t.create.submit}
            </button>
            <p className="fine">{t.create.fine}</p>
          </div>
        </form>
      </Overlay>

      <Overlay
        open={namePopupOpen}
        onClose={closeNamePopup}
        variant="center"
        className="panel--name-popup"
        labelledBy="name-popup-title"
      >
        <PanelHeader
          title={t.create.namePopupTitle ?? 'Add your name'}
          onClose={closeNamePopup}
          titleId="name-popup-title"
        />
        <form className="panel-form" onSubmit={submitNamePopup} noValidate>
          <div className="panel-body name-popup-body">
            <div className="field">
              <label className="field-label" htmlFor="owner-name-popup">
                {t.create.nameLabel}
              </label>
              <input
                ref={popupInputRef}
                id="owner-name-popup"
                data-autofocus="true"
                className="input"
                placeholder={t.create.namePlaceholder}
                autoComplete="given-name"
                maxLength={40}
                value={popupName}
                onChange={(e) => {
                  setPopupName(e.target.value);
                  if (popupError) setPopupError('');
                }}
                aria-invalid={Boolean(popupError)}
                aria-describedby="name-popup-msg"
              />
            </div>
            <p
              id="name-popup-msg"
              className={`name-popup-msg ${popupError ? 'is-error' : ''}`}
              role={popupError ? 'alert' : undefined}
            >
              {popupError || t.create.needName}
            </p>
          </div>
          <div className="panel-foot">
            <button className="btn btn--primary btn--block" type="submit" disabled={busy}>
              {busy ? t.create.creating : t.create.submit}
            </button>
            <button className="btn btn--ghost btn--block" type="button" onClick={closeNamePopup} disabled={busy}>
              {t.common?.cancel ?? 'Cancel'}
            </button>
          </div>
        </form>
      </Overlay>

      <MusicPicker
        open={musicOpen}
        onClose={() => setMusicOpen(false)}
        selected={musicIds}
        onSave={setMusicIds}
      />
    </>
  );
}
