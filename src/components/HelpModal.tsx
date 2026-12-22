import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Overlay, PanelHeader } from './ui';
import { ChevronDownIcon } from './Icons';
import { CONTACT_EMAIL, CONTACT_URL, KofiButton } from './KofiButton';
import { useI18n } from '../lib/i18n';
import { Link } from '../lib/router';
import { localizedPath } from '../lib/routes';
import { EASE_OUT } from '../lib/motion';

function RichText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) =>
        part.startsWith('**') && part.endsWith('**') ? (
          <strong key={i}>{part.slice(2, -2)}</strong>
        ) : (
          <span key={i}>{part}</span>
        ),
      )}
    </>
  );
}

function AnswerView({ answer }: { answer: unknown }) {
  if (typeof answer === 'string') {
    return (
      <p className="help-answer">
        <RichText text={answer} />
      </p>
    );
  }
  if (!answer || typeof answer !== 'object') return null;
  const a = answer as { intro?: string; steps?: string[]; points?: string[]; note?: string };
  return (
    <div className="help-answer help-answer--rich">
      {a.intro && (
        <p>
          <RichText text={a.intro} />
        </p>
      )}
      {a.steps && (
        <ol className="help-steps">
          {a.steps.map((s, i) => (
            <li key={i}>
              <span className="help-step-num">{i + 1}</span>
              <span>
                <RichText text={s} />
              </span>
            </li>
          ))}
        </ol>
      )}
      {a.points && (
        <ul className="help-points">
          {a.points.map((s, i) => (
            <li key={i}>
              <RichText text={s} />
            </li>
          ))}
        </ul>
      )}
      {a.note && (
        <p className="help-note">
          <RichText text={a.note} />
        </p>
      )}
    </div>
  );
}

const FILTER_MAP: Record<string, string[]> = {
  all: [],
  gifts: ['leave', 'private', 'when', 'undo', 'nogift', 'limit'],
  tree: ['what', 'share', 'why', 'back', 'look'],
  access: ['code', 'lost'],
};

const ORDER = ['what', 'share', 'leave', 'private', 'when', 'code', 'back', 'undo', 'lost', 'look', 'nogift', 'limit'];

export function HelpModal({
  open,
  onClose,
  onEnterCode,
}: {
  open: boolean;
  onClose: () => void;
  onEnterCode?: () => void;
}) {
  const { t, raw, locale } = useI18n();
  const [filter, setFilter] = useState('all');
  const [openKey, setOpenKey] = useState<string | null>('what');

  const qs = t.help?.qs ?? {};
  const items = useMemo(() => {
    const allowed = FILTER_MAP[filter] ?? [];
    return ORDER.filter((k) => qs[k] && (filter === 'all' || allowed.includes(k))).map((k) => ({
      key: k,
      q: qs[k].q as string,
      a: qs[k].a as unknown,
    }));
  }, [filter, qs]);

  const filters: { id: string; label: string }[] = [
    { id: 'all', label: t.help?.filters?.all ?? 'All' },
    { id: 'gifts', label: t.help?.filters?.gifts ?? 'Gifts' },
    { id: 'tree', label: t.help?.filters?.tree ?? 'My tree' },
    { id: 'access', label: t.help?.filters?.access ?? 'My code' },
  ];

  const body = (
    <>
      <PanelHeader title={t.help?.title ?? 'How it works'} subtitle={t.help?.subtitle} onClose={onClose} titleId="help-title" />
      <div className="panel-body help-body">
        <div className="help-filters" role="tablist" aria-label={t.help?.title}>
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip ${filter === f.id ? 'is-active' : ''}`}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label}
            </button>
          ))}
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={filter}
            className="help-list"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: EASE_OUT }}
          >
            {items.map((item) => {
            const isOpen = openKey === item.key;
            return (
              <div className={`help-item ${isOpen ? 'is-open' : ''}`} key={item.key}>
                <button
                  type="button"
                  className="help-q"
                  aria-expanded={isOpen}
                  onClick={() => setOpenKey(isOpen ? null : item.key)}
                >
                  <span>{item.q}</span>
                  <motion.span className="help-chev" animate={{ rotate: isOpen ? 180 : 0 }} transition={{ duration: 0.24, ease: EASE_OUT }}>
                    <ChevronDownIcon size={17} />
                  </motion.span>
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      className="help-a-wrap"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.32, ease: EASE_OUT }}
                    >
                      <div className="help-a-inner">
                        <AnswerView answer={item.a} />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
            })}
          </motion.div>
        </AnimatePresence>
        <div className="help-footer">
          <div className="help-footer__about">
            <strong>{t.helpExtra?.aboutTitle}</strong>
            <span>{t.helpExtra?.aboutLine}</span>
          </div>
          <div className="help-footer__actions">
            <Link
              to={localizedPath(locale, 'guide')}
              className="text-link"
              style={{ textDecoration: 'underline' }}
              onClick={onClose}
            >
              {t.home?.howItWorks ?? 'How BeeWishes works'}
            </Link>
            {onEnterCode && (
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  onClose();
                  // Let the help dialog finish closing before the code dialog appears.
                  window.setTimeout(onEnterCode, 240);
                }}
              >
                {t.home?.enterCode}
              </button>
            )}
            <KofiButton />
          </div>
          <div className="help-social">
            {(raw.social?.madeBy as string) ?? 'Made by BlackCAT'}
            {' · '}
            <a href={CONTACT_URL}>{CONTACT_EMAIL}</a>
            {' · '}
            <a href="/privacy">Privacy</a>
            {' · '}
            <a href="/terms">Terms</a>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <Overlay open={open} onClose={onClose} variant="center" className="panel--help" labelledBy="help-title">
      {body}
    </Overlay>
  );
}
