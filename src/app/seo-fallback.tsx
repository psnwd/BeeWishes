import { LOCALE_PATHS, fillTemplate } from "../../shared/seo.mjs";
import { ContentLinks } from "~/components/ContentLinks";
import { SEO_DATA } from "~/server/seo-data";

function pathsFor(locale: string) {
  return (LOCALE_PATHS as any)[locale] || (LOCALE_PATHS as any).en;
}

function localeContent(locale: string) {
  return SEO_DATA.locales[locale] || SEO_DATA.locales.en;
}

function SeoTop({ locale }: { locale: string }) {
  const L = localeContent(locale);
  const paths = pathsFor(locale);
  return (
    <header className="topbar">
      <a className="wordmark" href={paths.home} aria-label={L.topbar.home}>
        BeeWishes
      </a>
      <nav className="topbar__end" aria-label={L.topbar.nav}>
        <a className="topbar__link" href={paths.guide}>
          {L.topbar.guide}
        </a>
        <a className="topbar__link" href={paths.code}>
          {L.topbar.code}
        </a>
      </nav>
    </header>
  );
}

export function HomeFallback({ locale }: { locale: string }) {
  const L = localeContent(locale);
  const h = L.home;
  const paths = pathsFor(locale);
  return (
    <main className="home">
      <div className="scene-layer scene-layer--fallback" aria-hidden />
      <SeoTop locale={locale} />
      <div className="hero-col">
        <section className="hero">
          <h1 className="hero-title">
            {h.h1a}
            <br />
            {h.h1b}
          </h1>
          <p className="hero-lede">{h.lede}</p>
          <dl className="hero-facts">
            {(h.facts || []).map((f: any) => (
              <div key={f.label} className="hero-fact">
                <dt>{f.value}</dt>
                <dd>{f.label}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="home-actions">
          <div className="home-actions__primary">
            <a className="btn btn--primary" href={paths.home}>
              {h.make}
            </a>
            <a className="btn btn--secondary" href={paths.code}>
              {h.enterCode}
            </a>
          </div>
          <div className="home-actions__foot">
            <a className="support-link" href={paths.guide}>
              <strong>{h.howItWorks}</strong>
            </a>
          </div>
          <p className="noscript-note">{h.noscript}</p>
        </section>
      </div>
    </main>
  );
}

export function GuideFallback({ locale, guide }: { locale: string; guide: any }) {
  const g = guide;
  const L = localeContent(locale);
  const paths = pathsFor(locale);
  return (
    <main className="guide-page">
      <SeoTop locale={locale} />
      <article className="guide-article">
        <header className="guide-hero">
          <h1 className="guide-title">{g.h1}</h1>
          <p className="guide-lede">{g.lede}</p>
          <p className="guide-meta">
            <span>{g.byline}</span>
            <time dateTime={g.updatedISO}>{g.updatedLabel}</time>
          </p>
        </header>
        <p className="guide-answer">{g.intro}</p>
        <nav className="guide-toc" aria-label={g.tocTitle}>
          <p className="guide-toc__title">{g.tocTitle}</p>
          <ol>
            {(g.sections || []).map((s: any) => (
              <li key={s.id}>
                <a href={`#${s.id}`}>{s.heading}</a>
              </li>
            ))}
            <li>
              <a href="#faq">{g.faqHeading}</a>
            </li>
            <li>
              <a href="#start">{g.cta.heading}</a>
            </li>
          </ol>
        </nav>
        <div className="guide-sections">
          {(g.sections || []).map((section: any) => (
            <section className="guide-section" id={section.id} key={section.id}>
              <h2>{section.heading}</h2>
              {(section.paragraphs || []).map((p: string, i: number) => (
                <p key={i}>{p}</p>
              ))}
              {section.steps && (
                <ol className="guide-steps">
                  {section.steps.map((step: any, i: number) => (
                    <li key={i}>
                      <strong>{step.title}</strong> {step.text}
                    </li>
                  ))}
                </ol>
              )}
              {section.list && (
                <ul className="guide-list">
                  {section.list.map((item: string, i: number) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              )}
              {section.table && (
                <div className="guide-table-wrap">
                  <table className="guide-table">
                    <thead>
                      <tr>
                        {section.table.headers.map((h: string, i: number) => (
                          <th scope="col" key={i}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {section.table.rows.map((row: string[], r: number) => (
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
            <h2 id="faq-heading">{g.faqHeading}</h2>
            <div className="guide-faq__list">
              {(g.faqs || []).map((faq: any, i: number) => (
                <div className="guide-faq__item" key={i}>
                  <h3>{faq.q}</h3>
                  <p>{faq.a}</p>
                </div>
              ))}
            </div>
          </section>
          <aside className="guide-cta" id="start" aria-labelledby="cta-heading">
            <h2 id="cta-heading">{g.cta.heading}</h2>
            <p>{g.cta.body}</p>
            <div className="guide-cta__actions">
              <a className="btn btn--primary" href={paths.home}>
                {g.cta.primary}
              </a>
              <a className="btn btn--ghost" href={paths.code}>
                {g.cta.secondary}
              </a>
            </div>
          </aside>
        </div>
        <footer className="page-footer guide-footer">
          <a className="text-link" href={paths.home}>
            {g.footer.home}
          </a>
          <a className="text-link" href={paths.code}>
            {g.footer.code}
          </a>
          <span className="guide-footer__note">{g.footer.note}</span>
        </footer>
        <ContentLinks className="guide-footer__content" />
      </article>
    </main>
  );
}

export function CodeFallback({ locale }: { locale: string }) {
  const L = localeContent(locale);
  const c = L.code;
  const paths = pathsFor(locale);
  return (
    <main className="code-page">
      <div className="code-page__bg" aria-hidden />
      <SeoTop locale={locale} />
      <div className="code-wrap">
        <header className="code-hero">
          <h1 className="hero-title">{c.h1}</h1>
          <p>{c.lede}</p>
        </header>
        <section className="code-section">
          <div className="section-caption">
            <span>{c.caption}</span>
            <span className="section-caption__line" />
          </div>
          <div className="info-grid">
            {(c.cards || []).map((card: any) => (
              <article className="info-card glass" key={card.h}>
                <h2>{card.h}</h2>
                <p>{card.p}</p>
              </article>
            ))}
          </div>
          <div className="code-lookup glass">
            <div>
              <h2>{c.lookup.h}</h2>
              <p>{c.lookup.p}</p>
            </div>
            <a className="btn btn--primary" href={paths.home}>
              {c.lookup.cta}
            </a>
          </div>
        </section>
        <section className="code-section code-section--info">
          <article className="info-card glass">
            <h2>{c.howTitle}</h2>
            <p>{c.howBody}</p>
            <a className="text-link" href={paths.guide}>
              {c.footer.guide}
            </a>
          </article>
        </section>
        <footer className="page-footer">
          <a className="text-link" href={paths.home}>
            {c.footer.home}
          </a>
          <a className="text-link" href={paths.guide}>
            {c.footer.guide}
          </a>
        </footer>
      </div>
    </main>
  );
}

export function TreeFallback({
  locale,
  tree,
}: {
  locale: string;
  tree: { id: string; ownerName: string; createdAt: string; unlockAt: string; gifts?: { createdAt: string }[] };
}) {
  const L = localeContent(locale);
  const t = L.tree;
  const paths = pathsFor(locale);
  const vars = { name: tree.ownerName };
  const giftCount = tree.gifts?.length || 0;
  const unlocked = Date.now() >= Date.parse(tree.unlockAt);
  const madeOn = fillTemplate(t.madeOn, { date: String(tree.createdAt).slice(0, 10) });
  return (
    <main className="guide-page">
      <SeoTop locale={locale} />
      <article className="guide-article">
        <header className="guide-hero">
          <p className="guide-meta">
            <span>{t.badgeGuest}</span>
            <span>{madeOn}</span>
          </p>
          <h1 className="guide-title">{fillTemplate(t.h1, vars)}</h1>
          <p className="guide-lede">{fillTemplate(t.description, vars)}</p>
        </header>
        <p className="guide-answer">
          {giftCount === 1 ? t.giftsOne : fillTemplate(t.giftsMany, { n: giftCount })}.{" "}
          {unlocked ? t.openedNote : t.waitNote}
        </p>
        <div className="guide-cta__actions">
          <a className="btn btn--primary" href={`${paths.guide}#leave-a-gift`}>
            {fillTemplate(t.leaveGift, vars)}
          </a>
          <a className="btn btn--ghost" href={paths.home}>
            {t.makeOwn}
          </a>
        </div>
        <p className="guide-footer__note">{t.noscript}</p>
      </article>
    </main>
  );
}

export function NotFoundFallback({ locale, isTree }: { locale: string; isTree: boolean }) {
  const L = localeContent(locale);
  const nf = L.notFound;
  const paths = pathsFor(locale);
  return (
    <main className="guide-page">
      <SeoTop locale={locale} />
      <article className="guide-article">
        <header className="guide-hero">
          <h1 className="guide-title">{isTree ? nf.treeTitle : nf.title}</h1>
          <p className="guide-lede">{isTree ? nf.treeBody : nf.body}</p>
        </header>
        <div className="guide-cta__actions">
          <a className="btn btn--primary" href={paths.home}>
            {isTree ? nf.treeCta : nf.cta}
          </a>
          <a className="btn btn--ghost" href={paths.guide}>
            {nf.guideCta}
          </a>
        </div>
      </article>
    </main>
  );
}
