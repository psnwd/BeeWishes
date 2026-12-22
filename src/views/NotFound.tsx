import { useEffect } from 'react';
import { Link } from '../lib/router';
import { TopBar } from '../components/TopBar';
import { useI18n } from '../lib/i18n';
import { applyNotFoundSeo, getLocaleContent } from '../lib/seo';
import { localizedPath } from '../lib/routes';

/** Client-side fallback for unknown paths (the server answers those with a real 404). */
export function NotFound() {
  const { locale } = useI18n();
  const nf = getLocaleContent(locale).notFound;

  useEffect(() => {
    applyNotFoundSeo(locale, false);
  }, [locale]);

  return (
    <main className="tree-page tree-page--state">
      <div className="scene-layer scene-layer--fallback" aria-hidden />
      <TopBar />
      <div className="state-card state-card--notfound">
        <h1>{nf.title}</h1>
        <p>{nf.body}</p>
        <div className="state-card__actions">
          <Link className="btn btn--primary" to={localizedPath(locale, 'home')}>
            {nf.cta}
          </Link>
          <Link className="btn btn--ghost" to={localizedPath(locale, 'guide')}>
            {nf.guideCta}
          </Link>
        </div>
      </div>
    </main>
  );
}
