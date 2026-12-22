import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT } from '../lib/motion';
import { Overlay, PanelHeader } from './ui';
import { TurnstileWidget, type TurnstileHandle, type TurnstileStatus } from './Turnstile';
import { GiftPreview } from '../three/GiftPreview';
import { ShapeIcon, ArrowLeftIcon, ArrowRightIcon, CheckIcon, GiftIcon } from './Icons';
import { useI18n } from '../lib/i18n';
import { useIsDesktop } from '../lib/hooks';
import { useSound } from '../lib/sound';
import { useSiteConfig } from '../lib/siteConfig';
import { GIFT_COLORS, GIFT_MATERIALS, GIFT_SHAPES, RIBBON_COLORS, giftColorHex, ribbonHex } from '../lib/catalog';
import type { GiftData, GiftDraft, GiftMaterial } from '../types';
import { leaveGift } from '../lib/api';
import { saveSentGift } from '../lib/storage';

const DEFAULT_DRAFT: GiftDraft = { shape: 'cubo', material: 'botanico', color: 'lacre', ribbon: 'laton' };

function materialStyle(material: GiftMaterial, color: string, ribbon: string) {
  switch (material) {
    case 'terciopelo':
      return { background: `radial-gradient(circle at 35% 30%, color-mix(in srgb, ${color} 70%, white 30%), ${color} 58%, color-mix(in srgb, ${color} 78%, black 22%))` };
    case 'ceramica':
      return {
        background: `radial-gradient(circle at 32% 26%, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.35) 16%, ${color} 44%, color-mix(in srgb, ${color} 72%, black 28%) 100%)`,
      };
    case 'laton':
      return { background: `linear-gradient(135deg, ${color} 0%, color-mix(in srgb, ${color} 40%, white 60%) 38%, ${color} 58%, color-mix(in srgb, ${color} 55%, black 45%) 100%)` };
    case 'kraft':
      return {
        background: `repeating-linear-gradient(0deg, transparent 0 3px, color-mix(in srgb, ${color} 78%, black 22%) 3px 4px), radial-gradient(circle at 30% 30%, color-mix(in srgb, ${color} 78%, #e2c08d 22%), color-mix(in srgb, ${color} 82%, #8a5f34 18%))`,
      };
    case 'madera':
      return {
        background: `repeating-linear-gradient(88deg, transparent 0 4px, color-mix(in srgb, ${color} 66%, black 34%) 4px 5px, transparent 5px 9px, color-mix(in srgb, ${color} 72%, #7a4a24 28%) 9px 12px), linear-gradient(180deg, color-mix(in srgb, ${color} 88%, #e9c9a0 12%), color-mix(in srgb, ${color} 84%, #5f3c20 16%))`,
      };
    case 'punto':
      return {
        background: `repeating-linear-gradient(45deg, transparent 0 2px, color-mix(in srgb, ${color} 62%, white 38%) 2px 3.5px, transparent 3.5px 6px), repeating-linear-gradient(-45deg, transparent 0 2px, color-mix(in srgb, ${color} 62%, white 38%) 2px 3.5px, transparent 3.5px 6px), color-mix(in srgb, ${color} 86%, black 14%)`,
      };
    case 'botanico':
      return {
        background: `radial-gradient(ellipse 3.2px 1.8px at 22% 28%, color-mix(in srgb, ${color} 30%, white 70%) 90%, transparent), radial-gradient(ellipse 3.2px 1.8px at 68% 58%, ${ribbon} 85%, transparent), radial-gradient(circle at 46% 76%, color-mix(in srgb, ${color} 35%, white 65%) 0 1.5px, transparent 2px), radial-gradient(circle at 78% 20%, ${ribbon} 0 1.4px, transparent 1.9px), ${color}`,
      };
    case 'marmol':
      return {
        background: `repeating-radial-gradient(ellipse at 30% 30%, transparent 0 4px, color-mix(in srgb, ${color} 42%, white 58%) 4px 6px, transparent 6px 11px), linear-gradient(130deg, ${color}, color-mix(in srgb, ${color} 62%, ${ribbon} 38%), ${color})`,
      };
    case 'holografico':
      return { background: `conic-gradient(from 210deg, ${color}, #9fe4ff, #ffb7e6, #ffe29a, ${color})` };
    case 'estampado':
      return { background: `radial-gradient(circle, color-mix(in srgb, ${ribbon} 35%, white 65%) 1.5px, transparent 1.8px) 0 0 / 7px 7px, ${color}` };
    case 'rayas':
      return {
        background: `repeating-linear-gradient(135deg, color-mix(in srgb, ${ribbon} 35%, white 65%) 0 3px, transparent 3px 7px), ${color}`,
      };
    case 'escoces':
      return {
        background: `repeating-linear-gradient(0deg, transparent 0 5px, color-mix(in srgb, ${ribbon} 35%, white 55%) 5px 8px, transparent 8px 15px), repeating-linear-gradient(90deg, transparent 0 5px, color-mix(in srgb, ${ribbon} 35%, white 55%) 5px 8px, transparent 8px 15px), ${color}`,
      };
    case 'copos':
      return { background: `radial-gradient(circle at 60% 40%, color-mix(in srgb, ${ribbon} 35%, white 65%) 0 1.4px, transparent 1.8px), radial-gradient(circle at 25% 72%, color-mix(in srgb, ${ribbon} 35%, white 65%) 0 1.2px, transparent 1.6px), ${color}` };
    default:
      return { background: color };
  }
}

export function GiftPanel({
  open,
  onClose,
  treeId,
  recipientName,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  treeId: string;
  recipientName: string;
  onSent?: (gift: GiftData) => void;
}) {
  const { t } = useI18n();
  const isDesktop = useIsDesktop();
  const reduceMotion = useReducedMotion();
  const { play } = useSound();
  const config = useSiteConfig();
  const g = t.giftSheet;
  const [step, setStep] = useState<1 | 2>(1);
  const [draft, setDraft] = useState<GiftDraft>(DEFAULT_DRAFT);
  const [from, setFrom] = useState('');
  const [message, setMessage] = useState('');
  const [signed, setSigned] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaStatus, setCaptchaStatus] = useState<TurnstileStatus>('loading');
  // Turnstile is only mounted after the visitor clicks "Leave a gift".
  const [captchaRequested, setCaptchaRequested] = useState(false);
  const turnstileRef = useRef<TurnstileHandle | null>(null);
  const pendingGiftRef = useRef<{ name: string; msg: string } | null>(null);
  const captchaRetryRef = useRef(0);
  const captchaActive = Boolean(config.turnstileEnabled && config.turnstileSiteKey);

  useEffect(() => {
    if (open) {
      setStep(1);
      setError('');
      setBusy(false);
      setSent(false);
      setCaptchaToken(null);
      setCaptchaStatus('loading');
      setCaptchaRequested(false);
      pendingGiftRef.current = null;
      captchaRetryRef.current = 0;
    } else {
      setCaptchaRequested(false);
      pendingGiftRef.current = null;
    }
  }, [open]);

  useEffect(() => {
    if (open && step === 2 && !sent) {
      // Wait for the first step to finish sliding out before focusing the message fields.
      const timer = window.setTimeout(() => document.getElementById('gift-from')?.focus({ preventScroll: true }), 320);
      return () => window.clearTimeout(timer);
    }
  }, [open, step, sent]);

  const colorHex = giftColorHex(draft.color);
  const ribbon = ribbonHex(draft.ribbon);
  const optionLabels = useMemo(
    () => ({
      shapes: t.gift?.shapes ?? {},
      materials: t.gift?.materials ?? {},
      colors: t.gift?.colors ?? {},
      ribbons: t.gift?.ribbons ?? {},
    }),
    [t],
  );

  function update<K extends keyof GiftDraft>(key: K, value: GiftDraft[K]) {
    setDraft((d) => ({ ...d, [key]: value }));
  }

  function handleCaptchaToken(token: string | null) {
    setCaptchaToken(token);
    if (token && pendingGiftRef.current) {
      const pending = pendingGiftRef.current;
      pendingGiftRef.current = null;
      void sendGift(pending.name, pending.msg, token);
    }
  }

  async function sendGift(name: string, msg: string, token: string | null = captchaToken) {
    pendingGiftRef.current = null;
    setError('');
    setBusy(true);
    try {
      const res = await leaveGift(treeId, { ...draft, from: name, message: msg, signed, captcha: token });
      const gift = res.gift as GiftData;
      saveSentGift(treeId, {
        giftId: gift.id,
        token: res.token,
        at: new Date().toISOString(),
        from: name,
        ...draft,
      });
      setBusy(false);
      setSent(true);
      captchaRetryRef.current = 0;
      setCaptchaRequested(false);
      setCaptchaToken(null);
      play('sparkle');
      onSent?.(gift);
    } catch (err) {
      setBusy(false);
      const code = (err as { code?: string }).code ?? '';
      if (code === 'hurtful') setError(t.errors?.hurtful ?? g.failed);
      else if (code === 'hurtfulName') setError(t.errors?.hurtfulName ?? g.failed);
      else if (code === 'captcha_required' || code === 'captcha_failed') setError(t.captcha.failed);
      else if (code === 'captcha_unavailable') setError(t.captcha.unavailable);
      else if (code === 'full') setError(g.full);
      else if (code === 'offline') setError(g.offline);
      else if (code === 'too_many_requests') setError(t.errors?.tooFast ?? g.failed);
      else if (code === 'need_name') setError(g.needName);
      else if (code === 'need_message') setError(g.needMessage(recipientName));
      else setError(g.failed);
      // Turnstile tokens are single-use; always refresh the widget before a retry.
      if (captchaActive) {
        const wrongCaptcha = code === 'captcha_required' || code === 'captcha_failed';
        // Retry automatically once after a refreshed check; if it keeps failing, let the visitor retry manually.
        if (wrongCaptcha && captchaRetryRef.current < 1) {
          captchaRetryRef.current += 1;
          pendingGiftRef.current = { name, msg };
        }
        turnstileRef.current?.reset();
        setCaptchaToken(null);
      }
      play('error');
    }
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (step === 1) {
      setError('');
      setStep(2);
      play('tap');
      return;
    }
    const name = from.trim();
    const msg = message.trim();
    if (!name) {
      setError(g.needName);
      return;
    }
    if (!msg) {
      setError(g.needMessage(recipientName));
      return;
    }
    // A fresh click from the visitor restarts the verification retry budget.
    captchaRetryRef.current = 0;
    if (captchaActive && !captchaToken) {
      // Show the human-verification challenge only now, when the visitor submits.
      pendingGiftRef.current = { name, msg };
      setError('');
      setCaptchaRequested(true);
      // Clicking again after an expired / failed check gives the widget another try.
      if (captchaRequested) turnstileRef.current?.reset();
      return;
    }
    void sendGift(name, msg);
  }

  function resetForAnother() {
    setSent(false);
    setStep(1);
    setFrom('');
    setMessage('');
    setSigned(true);
    setError('');
    setBusy(false);
    setCaptchaToken(null);
    setCaptchaStatus('loading');
    setCaptchaRequested(false);
    pendingGiftRef.current = null;
    captchaRetryRef.current = 0;
  }

  return (
    <Overlay
      open={open}
      onClose={onClose}
      variant={isDesktop ? 'right' : 'bottom'}
      className="panel--gift"
      labelledBy="gift-title"
    >
      {sent ? (
        <>
          <PanelHeader
            title={g.sentTitle}
            subtitle={g.sentBody(recipientName)}
            onClose={onClose}
            titleId="gift-title"
          />
          <div className="panel-body gift-sent">
            <motion.div
              className="gift-sent__preview"
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 230, damping: 24 }}
            >
              <GiftPreview gift={draft} compact />
              <motion.div
                className="gift-sent__check"
                initial={{ scale: 0, rotate: -25 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 20, delay: 0.15 }}
              >
                <CheckIcon size={20} />
              </motion.div>
            </motion.div>
            <p className="gift-sent__line">
              <GiftIcon size={17} /> {g.sentBody(recipientName)}
            </p>
          </div>
          <div className="panel-foot panel-foot--stack">
            <button type="button" className="btn btn--primary btn--block" onClick={onClose}>
              {g.backToTree}
            </button>
            <button type="button" className="btn btn--ghost btn--block" onClick={resetForAnother}>
              {g.leaveAnother}
            </button>
          </div>
        </>
      ) : (
        <>
          <PanelHeader
            title={g.title(recipientName)}
            subtitle={g.subtitle}
            onClose={onClose}
            titleId="gift-title"
          />
          <form className="panel-form" onSubmit={submit} noValidate>
            <div className="panel-body gift-body">
              <div className="gift-steps" aria-hidden>
                <span className={step === 1 ? 'is-active' : ''}>1</span>
                <span className="gift-steps__line" />
                <span className={step === 2 ? 'is-active' : ''}>2</span>
                <span className="gift-steps__label">{g.step(step)}</span>
              </div>
              <div className={`gift-preview ${step === 2 ? 'gift-preview--compact' : ''}`}>
                <span className="gift-preview__tag">{g.preview}</span>
                <GiftPreview gift={draft} compact={step === 2} />
              </div>

              <AnimatePresence mode="wait" initial={false}>
              {step === 1 ? (
                <motion.div
                  key="box-step"
                  className="gift-step"
                  initial={reduceMotion ? false : { opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: reduceMotion ? 0 : 0.24, ease: EASE_OUT }}
                >
                  <fieldset className="look-group">
                    <legend className="group-label">
                      {g.shape} <span className="group-value">{optionLabels.shapes[draft.shape] ?? draft.shape}</span>
                    </legend>
                    <div className="opt-grid opt-grid--3">
                      {GIFT_SHAPES.map((o) => (
                        <label key={o.id} className={`opt opt--icon opt--shape ${draft.shape === o.id ? 'is-selected' : ''}`}>
                          <input
                            type="radio"
                            name="gift-shape"
                            checked={draft.shape === o.id}
                            onChange={() => update('shape', o.id)}
                          />
                          <ShapeIcon type={o.id} />
                          <span>{optionLabels.shapes[o.id] ?? o.name}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="look-group">
                    <legend className="group-label">
                      {g.material} <span className="group-value">{optionLabels.materials[draft.material] ?? draft.material}</span>
                    </legend>
                    <div className="opt-grid opt-grid--4">
                      {GIFT_MATERIALS.map((o) => (
                        <label key={o.id} className={`opt opt--material ${draft.material === o.id ? 'is-selected' : ''}`}>
                          <input
                            type="radio"
                            name="gift-material"
                            checked={draft.material === o.id}
                            onChange={() => update('material', o.id)}
                          />
                          <span className="material-dot" style={materialStyle(o.id, colorHex, ribbon)} aria-hidden />
                          <span className="opt__label">{optionLabels.materials[o.id] ?? o.name}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="look-group">
                    <legend className="group-label">
                      {g.color} <span className="group-value">{optionLabels.colors[draft.color] ?? draft.color}</span>
                    </legend>
                    <div className="swatches swatches--gift" role="radiogroup" aria-label={g.color}>
                      {GIFT_COLORS.map((c) => (
                        <label
                          key={c.id}
                          className={`swatch swatch--sm ${draft.color === c.id ? 'is-selected' : ''}`}
                          style={{ ['--swatch' as string]: c.hex }}
                          title={optionLabels.colors[c.id] ?? c.name}
                        >
                          <input
                            type="radio"
                            name="gift-color"
                            checked={draft.color === c.id}
                            onChange={() => update('color', c.id)}
                            aria-label={optionLabels.colors[c.id] ?? c.name}
                          />
                          <span className="swatch__dot" aria-hidden />
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="look-group">
                    <legend className="group-label">
                      {g.ribbon} <span className="group-value">{optionLabels.ribbons[draft.ribbon] ?? draft.ribbon}</span>
                    </legend>
                    <div className="swatches swatches--gift" role="radiogroup" aria-label={g.ribbon}>
                      {RIBBON_COLORS.map((c) => (
                        <label
                          key={c.id}
                          className={`swatch swatch--sm swatch--ribbon ${draft.ribbon === c.id ? 'is-selected' : ''}`}
                          style={{ ['--swatch' as string]: c.hex }}
                          title={optionLabels.ribbons[c.id] ?? c.name}
                        >
                          <input
                            type="radio"
                            name="gift-ribbon"
                            checked={draft.ribbon === c.id}
                            onChange={() => update('ribbon', c.id)}
                            aria-label={optionLabels.ribbons[c.id] ?? c.name}
                          />
                          <span className="swatch__dot" aria-hidden />
                        </label>
                      ))}
                    </div>
                  </fieldset>
                </motion.div>
              ) : (
                <motion.div
                  key="message-step"
                  className="gift-step"
                  initial={reduceMotion ? false : { opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 14 }}
                  transition={{ duration: reduceMotion ? 0 : 0.24, ease: EASE_OUT }}
                >
                  <div className="field">
                    <label className="field-label" htmlFor="gift-from">
                      {g.from}
                    </label>
                    <input
                      id="gift-from"
                      data-autofocus="true"
                      className="input"
                      placeholder={g.fromPlaceholder}
                      autoComplete="given-name"
                      maxLength={40}
                      value={from}
                      onChange={(e) => {
                        setFrom(e.target.value);
                        if (error) setError('');
                      }}
                    />
                  </div>
                  <label className="check-row">
                    <input type="checkbox" checked={signed} onChange={(e) => setSigned(e.target.checked)} />
                    <span className="check-box" aria-hidden>
                      <CheckIcon size={13} />
                    </span>
                    <span>{g.sign}</span>
                  </label>
                  <div className="field">
                    <label className="field-label" htmlFor="gift-message">
                      {g.message}
                      <span className="field-optional">{message.length}/400</span>
                    </label>
                    <textarea
                      id="gift-message"
                      className="input textarea"
                      placeholder={g.messagePlaceholder(recipientName)}
                      maxLength={400}
                      rows={6}
                      value={message}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        if (error) setError('');
                      }}
                    />
                    <p className="hint">{g.messageHint(recipientName)}</p>
                    <p className="hint hint--moderation">{g.moderationNote}</p>
                  </div>
                </motion.div>
              )}
              </AnimatePresence>
            </div>

            <div className="panel-foot">
              {captchaActive && step === 2 && captchaRequested && (
                <div className="captcha-block">
                  <TurnstileWidget
                    ref={turnstileRef}
                    siteKey={config.turnstileSiteKey}
                    action="gift"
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
              {step === 1 ? (
                <button className="btn btn--primary btn--block" type="submit">
                  {g.next}
                  <ArrowRightIcon size={18} />
                </button>
              ) : (
                <div className="panel-actions">
                  <button
                    type="button"
                    className="btn btn--ghost"
                    onClick={() => {
                      setError('');
                      setCaptchaToken(null);
                      setCaptchaRequested(false);
                      pendingGiftRef.current = null;
                      setStep(1);
                    }}
                  >
                    <ArrowLeftIcon size={17} />
                    {g.back}
                  </button>
                  <button className="btn btn--primary" type="submit" disabled={busy}>
                    {busy ? g.leaving : g.leave}
                  </button>
                </div>
              )}
            </div>
          </form>
        </>
      )}
    </Overlay>
  );
}
