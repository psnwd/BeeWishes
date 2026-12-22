import { LegalLinks } from "./LegalLinks";
import type { ContentPageData } from "~/lib/contentPages";
import { getContentPage } from "~/lib/contentPages";

export function ContentPage({ page }: { page: ContentPageData }) {
  const related = page.related
    .map((slug) => getContentPage(slug))
    .filter((item): item is ContentPageData => Boolean(item));

  return (
    <main className="guide-page legal-page content-page">
      <header className="topbar">
        <a className="wordmark" href="/">
          BeeWishes
        </a>
        <nav className="topbar__end" aria-label="Site">
          <a className="topbar__link" href="/how-it-works">
            How it works
          </a>
          <a className="topbar__link" href="/code">
            Codes
          </a>
          <a className="topbar__link" href="/privacy">
            Privacy
          </a>
        </nav>
      </header>

      <article className="guide-article legal-article">
        <header className="guide-hero">
          <p className="guide-meta">
            <span>BeeWishes guide</span>
            <span>Christmas social gifting</span>
          </p>
          <h1 className="guide-title">{page.h1}</h1>
          <p className="guide-lede">{page.lede}</p>
          <p className="guide-meta">
            <span>By BlackCAT</span>
            <time dateTime={page.updatedISO}>{page.updatedLabel}</time>
          </p>
        </header>

        <p className="guide-answer">{page.summary}</p>

        <div className="guide-sections">
          {page.sections.map((section) => (
            <section className="guide-section" key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs?.map((paragraph, i) => (
                <p key={i}>{paragraph}</p>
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
                        {section.table.headers.map((header, i) => (
                          <th scope="col" key={i}>
                            {header}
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
              {section.links && (
                <ul className="guide-list">
                  {section.links.map((link) => (
                    <li key={link.href}>
                      <a href={link.href}>{link.label}</a>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {page.faqs.length > 0 && (
            <section className="guide-section guide-faq" id="faq" aria-labelledby="faq-heading">
              <h2 id="faq-heading">Frequently asked questions</h2>
              <div className="guide-faq__list">
                {page.faqs.map((faq, i) => (
                  <div className="guide-faq__item" key={i}>
                    <h3>{faq.q}</h3>
                    <p>{faq.a}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          <aside className="guide-cta">
            <h2>Ready to fill a tree?</h2>
            <p>
              Create a free BeeWishes tree, share one link and let friends and family leave wrapped
              Christmas wishes that open on December 25.
            </p>
            <div className="guide-cta__actions">
              <a className="btn btn--primary" href="/">
                Make a free tree
              </a>
              <a className="btn btn--ghost" href="/how-it-works">
                How BeeWishes works
              </a>
            </div>
          </aside>

          {related.length > 0 && (
            <section className="guide-section">
              <h2>More Christmas wish ideas</h2>
              <ul className="guide-list">
                {related.map((item) => (
                  <li key={item.slug}>
                    <a href={item.path}>{item.h1}</a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        <footer className="page-footer guide-footer">
          <a className="text-link" href="/">
            Home
          </a>
          <a className="text-link" href="/how-it-works">
            How BeeWishes works
          </a>
          <a className="text-link" href="/code">
            Open with a code
          </a>
          <LegalLinks />
          <span className="guide-footer__note">Made with care by BlackCAT.</span>
        </footer>
      </article>
    </main>
  );
}
