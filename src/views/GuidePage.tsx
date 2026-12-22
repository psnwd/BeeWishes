import { lazy, Suspense, useEffect, useState } from 'react';
import { TopBar } from '../components/TopBar';
import { ContactButton, GitHubButton } from '../components/KofiButton';
import { LegalLinks } from '../components/LegalLinks';
import { ContentLinks } from '../components/ContentLinks';
import { Link } from '../lib/router';
import { useI18n } from '../lib/i18n';
import { getSite } from '../lib/seo';
import { GUIDES, applyGuideSeo } from '../lib/guideSeo';
import { localizedPath } from '../lib/routes';

const HelpModal = lazy(() => import('../components/HelpModal').then((m) => ({ default: m.HelpModal })));

/**
 * Long-form, answer-first guide rendered from shared/seo.json.
 * The server prerenders the exact same markup for crawlers without JavaScript.
 */
export function GuidePage() {
  const { locale, t } = useI18n();
  const [helpOpen, setHelpOpen] = useState(false);
  const guide = GUIDES[locale];
  const site = getSite();
  const paths = {
    home: localizedPath(locale, 'home'),
    code: localizedPath(locale, 'code'),
    guide: localizedPath(locale, 'guide'),
  };

  useEffect(() => {
    applyGuideSeo(locale, guide);
  }, [locale, guide]);

  return (
    <main className="guide-page">
      <TopBar onHelp={() => setHelpOpen(true)} />

      <article className="guide-article">
        <header className="guide-hero">
          <h1 className="guide-title">{guide.h1}</h1>
          <p className="guide-lede">{guide.lede}</p>
          <p className="guide-meta">
            <span>{guide.byline}</span>
            <time dateTime={guide.updatedISO}>{guide.updatedLabel}</time>
          </p>
        </header>

        <p className="guide-answer">{guide.intro}</p>

        <nav className="guide-toc" aria-label={guide.tocTitle}>
          <p className="guide-toc__title">{guide.tocTitle}</p>
          <ol>
            {guide.sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`}>{section.heading}</a>
              </li>
            ))}
            <li>
              <a href="#faq">{guide.faqHeading}</a>
            </li>
            <li>
              <a href="#start">{guide.cta.heading}</a>
            </li>
          </ol>
        </nav>

        <div className="guide-sections">
          {guide.sections.map((section) => (
            <section className="guide-section" id={section.id} key={section.id}>
              <h2>{section.heading}</h2>
              {section.paragraphs?.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
              {section.steps && (
                <ol className="guide-steps">
                  {section.steps.map((step, i) => (
                    <li key={i}>
                      <strong>{step.title}</strong> {step.text}
                    </li>
                  ))}
                </ol>
              )}
              {section.list && (
                <ul className="guide-list">
                  {section.list.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              )}
              {section.table && (
                <div className="guide-table-wrap">
                  <table className="guide-table">
                    <thead>
                      <tr>
                        {section.table.headers.map((h, i) => (
                          <th scope="col" key={i}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row, r) => (
                        <tr key={r}>
                          {row.map((cell, c) =>
                            c === 0 ? (
                              <th scope="row" key={c}>
                                {cell}
                              </th>
                            ) : (
                              <td key={c}>{cell}</td>
                            ),
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              {section.callout && <p className="guide-callout">{section.callout}</p>}
            </section>
          ))}

          <section className="guide-section guide-faq" id="faq" aria-labelledby="faq-heading">
            <h2 id="faq-heading">{guide.faqHeading}</h2>
            <div className="guide-faq__list">
              {guide.faqs.map((faq, i) => (
                <div className="guide-faq__item" key={i}>
                  <h3>{faq.q}</h3>
                  <p>{faq.a}</p>
                </div>
              ))}
            </div>
          </section>

          <aside className="guide-cta" id="start" aria-labelledby="cta-heading">
            <h2 id="cta-heading">{guide.cta.heading}</h2>
            <p>{guide.cta.body}</p>
            <div className="guide-cta__actions">
              <Link className="btn btn--primary" to={paths.home}>
                {guide.cta.primary}
              </Link>
              <Link className="btn btn--ghost" to={paths.code}>
                {guide.cta.secondary}
              </Link>
            </div>
          </aside>
        </div>

        <footer className="page-footer guide-footer">
          <Link className="text-link" to={paths.home}>
            {guide.footer.home}
          </Link>
          <Link className="text-link" to={paths.code}>
            {guide.footer.code}
          </Link>
          <a className="support-link" href={site.kofi} rel="noopener noreferrer">
            {t.home.support}
          </a>
          <GitHubButton />
          <ContactButton />
          <LegalLinks />
          <span className="guide-footer__note">{guide.footer.note}</span>
        </footer>
        <ContentLinks className="guide-footer__content" />
      </article>

      <Suspense fallback={null}>
        <HelpModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      </Suspense>
    </main>
  );
}
