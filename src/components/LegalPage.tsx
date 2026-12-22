import type { ReactNode } from "react";

export function LegalPage({
  title,
  lede,
  summary,
  updated,
  updatedLabel,
  children,
}: {
  title: string;
  lede: string;
  summary: string;
  updated: string;
  updatedLabel: string;
  children: ReactNode;
}) {
  return (
    <main className="guide-page legal-page">
      <header className="topbar">
        <a className="wordmark" href="/">
          BeeWishes
        </a>
        <nav className="topbar__end" aria-label="Site">
          <a className="topbar__link" href="/how-it-works">
            How it works
          </a>
          <a className="topbar__link" href="/privacy">
            Privacy
          </a>
          <a className="topbar__link" href="/terms">
            Terms
          </a>
        </nav>
      </header>

      <article className="guide-article legal-article">
        <header className="guide-hero">
          <h1 className="guide-title">{title}</h1>
          <p className="guide-lede">{lede}</p>
          <p className="guide-meta">
            <span>BlackCAT</span>
            <time dateTime={updated}>{updatedLabel}</time>
          </p>
        </header>

        <p className="guide-answer">{summary}</p>

        <div className="guide-sections">{children}</div>

        <footer className="page-footer guide-footer">
          <a className="text-link" href="/">
            Home
          </a>
          <a className="text-link" href="/how-it-works">
            How BeeWishes works
          </a>
          <a className="text-link" href="/privacy">
            Privacy Policy
          </a>
          <a className="text-link" href="/terms">
            Terms of Service
          </a>
          <span className="guide-footer__note">Made with care by BlackCAT.</span>
        </footer>
      </article>
    </main>
  );
}
