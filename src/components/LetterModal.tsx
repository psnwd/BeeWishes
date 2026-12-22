import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { createPortal } from 'react-dom';
import { ArrowRightIcon, CheckIcon, DownloadIcon, HeartIcon, XIcon } from './Icons';
import { useI18n, formatDate } from '../lib/i18n';
import { getFeatureCopy } from '../lib/features';
import { EASE_OUT } from '../lib/motion';
import type { GiftData } from '../types';

type PaperStyle = 'serif' | 'type' | 'hand';

export function LetterModal({
  open,
  onClose,
  letter,
  index,
  total,
  onNext,
  nextLabel,
  story = false,
  finale = false,
  finaleNames = [],
  onFinishStory,
  canThank = false,
  onSendThanks,
  onDownloadThanks,
}: {
  open: boolean;
  onClose: () => void;
  letter: GiftData | null;
  index: number;
  total: number;
  onNext?: () => void;
  nextLabel?: string;
  story?: boolean;
  finale?: boolean;
  finaleNames?: string[];
  onFinishStory?: () => void;
  canThank?: boolean;
  onSendThanks?: (letter: GiftData, message: string) => Promise<boolean>;
  onDownloadThanks?: (letter: GiftData, message: string) => void;
}) {
  const { t, locale } = useI18n();
  const fc = getFeatureCopy(locale);
  const L = t.letter;
  const [paper, setPaper] = useState<PaperStyle>('serif');
  const [thanksDraft, setThanksDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [thanksError, setThanksError] = useState('');

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open && letter) {
      setThanksDraft('');
      setSending(false);
      setThanksError('');
    }
  }, [open, letter?.id]);

  if (typeof document === 'undefined') return null;

  async function submitThanks() {
    if (!letter || !onSendThanks) return;
    const message = thanksDraft.trim();
    if (!message || sending) return;
    setSending(true);
    setThanksError('');
    const ok = await onSendThanks(letter, message);
    setSending(false);
    if (ok) setThanksDraft('');
    else setThanksError(fc.thanks.error);
  }

  const showFinale = finale && story;

  return createPortal(
    <AnimatePresence>
      {open && (showFinale || letter) && (
        <motion.div
          key="letter-scrim"
          className="letter-scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.22 } }}
          transition={{ duration: 0.28 }}
          onMouseDown={(e) => e.target === e.currentTarget && !showFinale && onClose()}
        >
          {showFinale ? (
            <motion.article
              className="letter-paper letter-paper--finale"
              role="dialog"
              aria-modal="true"
              aria-label={fc.story.finaleTitle}
              initial={{ clipPath: 'inset(100% 0 0 0 round 26px)', y: 28, opacity: 0.7 }}
              animate={{ clipPath: 'inset(0% 0 0 0 round 26px)', y: 0, opacity: 1 }}
              exit={{ clipPath: 'inset(0 0 100% 0 round 26px)', y: 18, opacity: 0, transition: { duration: 0.26, ease: [0.4, 0, 1, 1] } }}
              transition={{ duration: 0.66, ease: EASE_OUT }}
            >
              <div className="letter-progress">
                <span>BeeWishes</span>
                <span>{L.season(String(new Date().getFullYear()))}</span>
              </div>
              <div className="letter-rule" />
              <motion.div
                className="letter-finale-mark"
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.18, duration: 0.5, ease: EASE_OUT }}
              >
                <HeartIcon size={22} filled />
              </motion.div>
              <h2 className="letter-finale-title">{fc.story.finaleTitle}</h2>
              <p className="letter-finale-lede">{fc.story.finaleLede(total)}</p>
              {finaleNames.length > 0 && (
                <div className="letter-finale-names">
                  <span className="letter-finale-label">{fc.story.finaleNames}</span>
                  <div className="letter-finale-chips">
                    {finaleNames.map((name, i) => (
                      <span key={`${name}-${i}`} className="letter-finale-chip">
                        {name}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="letter-actions">
                <button type="button" className="btn btn--primary btn--sm" onClick={onFinishStory ?? onClose}>
                  {fc.story.back}
                </button>
              </div>
            </motion.article>
          ) : letter ? (
            <motion.article
              className={`letter-paper letter-paper--${paper}`}
              role="dialog"
              aria-modal="true"
              aria-label={L.from(letter.from || L.anonymous)}
              initial={{ clipPath: 'inset(100% 0 0 0 round 26px)', y: 28, opacity: 0.7 }}
              animate={{ clipPath: 'inset(0% 0 0 0 round 26px)', y: 0, opacity: 1 }}
              exit={{ clipPath: 'inset(0 0 100% 0 round 26px)', y: 18, opacity: 0, transition: { duration: 0.26, ease: [0.4, 0, 1, 1] } }}
              transition={{ duration: 0.72, ease: EASE_OUT }}
            >
              <button type="button" className="icon-btn letter-close" onClick={onClose} aria-label={t.common.close}>
                <XIcon size={18} />
              </button>
              <div className="letter-progress">
                <span>{L.progress(index + 1, total)}</span>
                <span>{L.season(String(new Date(letter.createdAt).getFullYear()))}</span>
              </div>
              <div className="letter-rule" />
              <motion.p
                className="letter-text"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.24, duration: 0.55, ease: EASE_OUT }}
              >
                {letter.message || L.noMessage}
              </motion.p>
              <motion.div
                className="letter-meta"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.38, duration: 0.5, ease: EASE_OUT }}
              >
                <div className="letter-from">{letter.from ? L.from(letter.from) : L.anonymous}</div>
                <div className="letter-date">{L.left(formatDate(letter.createdAt, locale))}</div>
              </motion.div>

              <div className="letter-type" role="group" aria-label={fc.letterType.label}>
                {(['serif', 'type', 'hand'] as PaperStyle[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    className={`letter-type__btn letter-type__btn--${p} ${paper === p ? 'is-active' : ''}`}
                    aria-pressed={paper === p}
                    onClick={() => setPaper(p)}
                  >
                    {fc.letterType[p]}
                  </button>
                ))}
              </div>

              {canThank && onSendThanks && (
                <div className="letter-thanks">
                  {letter.thanks ? (
                    <div className="letter-thanks__saved">
                      <span className="letter-thanks__label">
                        <CheckIcon size={13} /> {fc.thanks.sent}
                      </span>
                      <p className="letter-thanks__note">{letter.thanks}</p>
                      {onDownloadThanks && (
                        <button
                          type="button"
                          className="btn btn--paper-ghost btn--sm"
                          onClick={() => onDownloadThanks(letter, letter.thanks || '')}
                        >
                          <DownloadIcon size={15} />
                          {fc.thanks.download}
                        </button>
                      )}
                    </div>
                  ) : (
                    <form
                      className="letter-thanks__form"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitThanks();
                      }}
                    >
                      <label className="letter-thanks__label" htmlFor="thanks-input">
                        <HeartIcon size={13} filled /> {fc.thanks.title}
                      </label>
                      <div className="letter-thanks__row">
                        <input
                          id="thanks-input"
                          className="input"
                          maxLength={160}
                          placeholder={fc.thanks.placeholder}
                          value={thanksDraft}
                          onChange={(e) => {
                            setThanksDraft(e.target.value);
                            if (thanksError) setThanksError('');
                          }}
                        />
                        <button type="submit" className="btn btn--primary btn--sm" disabled={!thanksDraft.trim() || sending}>
                          {sending ? fc.thanks.sending : fc.thanks.send}
                        </button>
                      </div>
                      {thanksError && (
                        <p className="error" role="alert">
                          {thanksError}
                        </p>
                      )}
                    </form>
                  )}
                </div>
              )}

              <div className="letter-actions">
                {onNext && (
                  <button type="button" className="btn btn--primary btn--sm" onClick={onNext}>
                    {nextLabel ?? L.next}
                    <ArrowRightIcon size={16} />
                  </button>
                )}
                {!story && (
                  <button type="button" className="btn btn--paper-ghost btn--sm" onClick={onClose}>
                    {L.back}
                  </button>
                )}
              </div>
            </motion.article>
          ) : null}
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
