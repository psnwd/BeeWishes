import { CONTENT_PAGES_META } from "../../shared/seo.mjs";

/** Internal links to the editorial Christmas guides (also used by the static SEO fallback). */
export function ContentLinks({ className = "" }: { className?: string }) {
  return (
    <nav className={`content-links ${className}`.trim()} aria-label="Christmas wish guides">
      {CONTENT_PAGES_META.map((page) => (
        <a key={page.slug} href={page.path}>
          {page.title.replace(/ \| BeeWishes$/, "").replace(/:.*$/, "")}
        </a>
      ))}
    </nav>
  );
}
