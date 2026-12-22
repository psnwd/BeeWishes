import { useMemo, useState } from 'react';
import { Overlay, PanelHeader } from './ui';
import { SearchIcon, MailIcon } from './Icons';
import { useI18n, formatDate } from '../lib/i18n';
import type { GiftData } from '../types';

export function LettersModal({
  open,
  onClose,
  letters,
  onOpenLetter,
}: {
  open: boolean;
  onClose: () => void;
  letters: GiftData[];
  onOpenLetter: (letter: GiftData) => void;
}) {
  const { t, locale } = useI18n();
  const L = t.letters;
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return letters
      .filter((g) => Boolean(g.message))
      .filter((g) => !q || (g.from || L.anonymous).toLowerCase().includes(q))
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  }, [letters, query, L.anonymous]);

  return (
    <Overlay open={open} onClose={onClose} variant="center" className="panel--letters" labelledBy="letters-title">
      <PanelHeader title={L.title} subtitle={L.subtitle(letters.length)} onClose={onClose} titleId="letters-title" />
      <div className="panel-body letters-body">
        <label className="search-row">
          <SearchIcon size={17} />
          <input
            type="search"
            placeholder={L.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label={L.search}
          />
        </label>
        {filtered.length === 0 ? (
          <div className="letters-empty">
            <MailIcon size={26} />
            <p>{letters.length === 0 ? L.empty : L.none}</p>
          </div>
        ) : (
          <ul className="letters-list">
            {filtered.map((g) => (
              <li key={g.id}>
                <button type="button" className="letters-item" onClick={() => onOpenLetter(g)}>
                  <span className="letters-item__from">{g.from || L.anonymous}</span>
                  <span className="letters-item__line">{g.message}</span>
                  <span className="letters-item__date">{formatDate(g.createdAt, locale)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Overlay>
  );
}
