import { useEffect, useState } from 'react';
import { useNavigate } from '../lib/router';
import { motion } from 'framer-motion';
import { TopBar } from '../components/TopBar';
import { KofiButton } from '../components/KofiButton';
import { LegalLinks } from '../components/LegalLinks';
import { EnterTreeModal } from '../components/EnterTreeModal';
import { HelpModal } from '../components/HelpModal';
import { useToast } from '../components/ui';
import { ArrowRightIcon, CheckIcon, CopyIcon, KeyIcon, LinkIcon, TrashIcon, TreeMark } from '../components/Icons';
import { useI18n, formatDate } from '../lib/i18n';
import { copyText } from '../lib/shareCard';
import { useSound } from '../lib/sound';
import { forgetTree, listMyTrees } from '../lib/storage';
import type { SavedTreeInfo } from '../types';
import { getTreeSummary } from '../lib/api';
import { formatOwnerKey } from '../lib/codes';
import { applyCodeSeo } from '../lib/seo';
import { localizedPath } from '../lib/routes';
import { EASE_OUT, fadeUp, stagger } from '../lib/motion';

interface Entry {
  id: string;
  key: string;
  info: SavedTreeInfo | null;
  n: number | null;
}

export function CodePage() {
  const { t, locale } = useI18n();
  const R = t.recover;
  const navigate = useNavigate();
  const { toast } = useToast();
  const { play } = useSound();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [enterOpen, setEnterOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    applyCodeSeo(locale);
  }, [locale]);

  useEffect(() => {
    let alive = true;
    const mine = listMyTrees();
    if (!mine.length) {
      setLoading(false);
      return;
    }
    const base: Entry[] = mine.map((m) => ({ id: m.id, key: m.key, info: m.info, n: null }));
    setEntries(base);
    Promise.all(
      base.map(async (entry) => {
        try {
          const summary = await getTreeSummary(entry.id);
          return { ...entry, n: summary.n, info: entry.info ?? { name: summary.name ?? '', at: summary.at ?? '' } };
        } catch {
          return entry;
        }
      }),
    ).then((next) => {
      if (!alive) return;
      setEntries(next);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, []);

  async function copy(kind: string, value: string, toastMsg: string) {
    const ok = await copyText(value);
    if (!ok) return;
    setCopied(kind);
    play('tap');
    toast(toastMsg, { tone: 'success' });
    window.setTimeout(() => setCopied(null), 1800);
  }

  function forget(id: string) {
    forgetTree(id);
    setEntries((prev) => prev.filter((e) => e.id !== id));
    toast(R.removed || 'Removed');
  }

  return (
    <main className="code-page">
      <div className="code-page__bg" aria-hidden />
      <TopBar onHelp={() => setHelpOpen(true)} />

      <div className="code-wrap">
        <motion.header className="code-hero" variants={stagger(0.02, 0.08)} initial="hidden" animate="show">
          <h1 className="hero-title">{R.title}</h1>
          <motion.p variants={fadeUp} transition={{ duration: 0.7, ease: EASE_OUT, delay: 0.05 }}>
            {R.subtitle}
          </motion.p>
        </motion.header>

        <section className="code-section">
          <div className="section-caption">
            <span>{loading ? R.checking : entries.length ? R.found(entries.length) : R.noSetsTitle}</span>
            <span className="section-caption__line" />
          </div>

          {!loading && entries.length === 0 && (
            <div className="code-empty glass">
              <TreeMark size={44} />
              <h2>{R.noSetsTitle}</h2>
              <p>{R.noSetsBody}</p>
              <div className="code-empty__actions">
                <button type="button" className="btn btn--primary" onClick={() => navigate(localizedPath(locale, 'home'), { state: { openCreate: true } })}>
                  {R.makeNew}
                  <ArrowRightIcon size={17} />
                </button>
                <button type="button" className="btn btn--ghost" onClick={() => setEnterOpen(true)}>
                  <KeyIcon size={16} />
                  {R.lookupTitle}
                </button>
              </div>
            </div>
          )}

          {entries.length > 0 && (
            <div className="code-list">
              {entries.map((entry, i) => {
                const name = entry.info?.name || entry.id;
                return (
                  <motion.article
                    key={entry.id}
                    className="code-card glass"
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: EASE_OUT, delay: 0.06 + i * 0.06 }}
                  >
                    <div className="code-card__top">
                      <div>
                        <div className="code-card__name">{R.treeOf(name)}</div>
                        <div className="code-card__meta">
                          {entry.info?.at && <span>{R.made(formatDate(entry.info.at, locale, false))}</span>}
                          {entry.n !== null && <span>{R.gifts(entry.n)}</span>}
                        </div>
                      </div>
                      <button type="button" className="icon-btn icon-btn--glass" onClick={() => forget(entry.id)} aria-label={R.remove} title={R.remove}>
                        <TrashIcon size={16} />
                      </button>
                    </div>

                    <div className="code-card__keys">
                      <button
                        type="button"
                        className="key-box key-box--secret"
                        onClick={() => copy(`key-${entry.id}`, formatOwnerKey(entry.key), t.code.accessCopied)}
                      >
                        <span className="key-box__label">
                          <KeyIcon size={13} /> {t.code.secretLabel}
                        </span>
                        <span className="key-box__value">{formatOwnerKey(entry.key)}</span>
                        <span className="key-box__copy">{copied === `key-${entry.id}` ? <CheckIcon size={15} /> : <CopyIcon size={15} />}</span>
                      </button>
                      <div className="key-box key-box--public">
                        <span className="key-box__label">{t.code.publicLabel}</span>
                        <span className="key-box__value key-box__value--sm">{entry.id}</span>
                      </div>
                    </div>

                    <div className="code-card__actions">
                      <button
                        type="button"
                        className="btn btn--primary btn--sm"
                        onClick={() => navigate(`/a/${entry.id}`)}
                      >
                        {R.openTree}
                        <ArrowRightIcon size={16} />
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        onClick={() => copy(`link-${entry.id}`, `${window.location.origin}/a/${entry.id}`, t.code.linkCopied)}
                      >
                        {copied === `link-${entry.id}` ? <CheckIcon size={15} /> : <LinkIcon size={15} />}
                        {R.copyLink}
                      </button>
                    </div>
                  </motion.article>
                );
              })}
            </div>
          )}
        </section>

        <section className="code-section code-section--info">
          <div className="info-grid">
            <article className="info-card glass">
              <h3>{R.elseWhere}</h3>
              <p>{R.elseWhereBody}</p>
            </article>
            <article className="info-card glass">
              <h3>{R.lostTitle}</h3>
              <p>{R.lostBody}</p>
            </article>
          </div>
          <div className="code-lookup glass">
            <div>
              <h3>{R.lookupTitle}</h3>
              <p>{R.lookupBody}</p>
            </div>
            <button type="button" className="btn btn--primary" onClick={() => setEnterOpen(true)}>
              <KeyIcon size={17} />
              {t.home.enterCode}
            </button>
          </div>
        </section>

        <footer className="page-footer">
          <button type="button" className="text-link" onClick={() => navigate(localizedPath(locale, 'home'))}>
            {R.backHome}
          </button>
          <KofiButton />
          <LegalLinks />
        </footer>
      </div>

      <EnterTreeModal open={enterOpen} onClose={() => setEnterOpen(false)} />
      <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} onEnterCode={() => setEnterOpen(true)} />
    </main>
  );
}

