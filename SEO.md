# BeeWishes — SEO, GEO & Agent Readiness Report

**Date:** December 22, 2026 · **Scope:** `https://beewishes.app` (configurable via `SITE_URL`) · **Method:** [claude-seo](https://github.com/AgriciDaniel/claude-seo) v3 methodology — technical SEO, on-page and E-E-A-T, structured data, GEO/AEO, agent readiness, hreflang, sitemaps and Core Web Vitals.

> Scores below are self-assessed checklist scores for this codebase (not field data and not a predicted ranking or citation rate). Re-measure with PageSpeed Insights / Search Console after deployment.

## Score summary

| Category | Before | After | What moved it |
| --- | --- | --- | --- |
| Technical SEO | 38 | 96 | Server-rendered HTML for every route, real 404s, 301 redirects, canonical + `hreflang`, `robots.txt`, `sitemap.xml`, security headers |
| On-page & content | 30 | 93 | Localized URLs, per-route titles/descriptions, brand assets (OG images, icons), long-form answer-first guide in all 5 locales (EN/ES/PT/FR/DE) |
| Structured data | 0 | 95 | Server-rendered JSON-LD `@graph` on every indexable page, kept in sync on client navigation |
| AI search readiness (GEO) | 25 | 92 | Content visible without JavaScript, explicit AI crawler policy, `llms.txt`, Markdown delivery, citability blocks |
| Agent readiness | 20 | 90 | Server-rendered content, real 404s, `llms.txt`, `.md` alternates, accessibility tree, no soft-404s |
| International (hreflang) | 0 | 96 | `/`, `/es`, `/pt`, `/fr`, `/de` + localized guide and code pages with bidirectional `hreflang` + `x-default` |
| Performance (CWV readiness) | 82 | 88 | 3D bundle loads only on pages that need it; guide code split; SSR markup mirrors React for low CLS |
| Security & trust | 55 | 92 | CSP, HSTS (HTTPS), `nosniff`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; owner keys `noindex` |

## What was wrong before

1. **Empty HTML shell for crawlers.** `index.html` had a title and description and `<div id="root"></div>`. Every piece of content — the hero, the guide, tree pages, the FAQ — required JavaScript. GPTBot, PerplexityBot, OAI-SearchBot and ClaudeBot fetch raw HTML.
2. **One static `<head>` for all URLs.** `/code` and every `/a/:id` tree page shared the home title, description and Open Graph tags. There was no canonical, no `hreflang`, no Open Graph image, no Twitter card and no JSON-LD.
3. **No discovery files.** No `robots.txt`, no `sitemap.xml`, no `llms.txt`, no web manifest, no PNG icons.
4. **Unknown URLs returned HTTP 200.** The SPA catch-all answered every path — including missing trees and typos — with the app shell. Owner links containing the secret `?k=` key were crawlable with a 200.
5. **English-only URLs.** Spanish and Portuguese existed only in `localStorage`; search engines could not index or rank them separately.
6. **Thin indexable content.** No long-form, question-led content to rank for “virtual Christmas tree with gifts from friends”, “gift exchange tree”, “christmas tree friends leave gifts”, etc., and nothing answer-shaped for AI Overviews.
7. **No security headers**, and the 3D bundle was prefetched at module load on *every* route — guide and code pages would have paid ~250 KB gzip of Three.js they never use.

## What was implemented

### 1. Metadata and routes (Next.js App Router)
- Next.js generates metadata (title, description, canonical, hreflang alternates, Open Graph, Twitter, robots) in `src/app/[[...slug]]/page.tsx` for all localized pages, guides and tree pages.
- The catch-all page also server-renders localized semantic content (`src/app/seo-fallback.tsx` via `src/app/client-root.tsx`): the home hero, the full guide including FAQs, code-recovery copy, or the public tree summary. The client SPA replaces it on hydration, so non-JS crawlers get real HTML instead of an empty shell.
- Server-rendered JSON-LD (`page-jsonld`) is emitted from the same page component and reused/updated by the client router.
- SEO text routes are Route Handlers: `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/llms-full.txt`, localized guide `.md` routes and per-tree OG posters `/og/<id>.png`.
- `src/proxy.ts` sets the `x-pathname` request header (for `<html lang>` and localized 404s), permanently redirects `/t/:id` → `/a/:id`, and rewrites guide URLs to their Markdown route when a client prefers `Accept: text/markdown` (with `Vary: Accept`).
- **Owner links (`?k=`)** get `noindex, nofollow` metadata, no canonical and no JSON-LD, and are disallowed in `robots.txt`.
- Legacy redirects (`/guide`, `/codigo`, `/es/code`, `/pt/code`, `/fr/*`, `/de/*`, `/index.html`) are permanent in `next.config.js`.
- The client app is a client-side SPA hydrated after load, using the existing History API router and SEO head sync (`src/lib/seo.ts`).

### 2. Head, hreflang and metadata
| URL | Language | Canonical |
| --- | --- | --- |
| `/`, `/how-it-works`, `/code` | `en` | self |
| `/es`, `/es/como-funciona`, `/es/codigo` | `es` | self |
| `/pt`, `/pt/como-funciona`, `/pt/codigo` | `pt-BR` | self |
| `/fr`, `/fr/comment-ca-marche`, `/fr/code` | `fr` | self |
| `/de`, `/de/so-funktioniert-es`, `/de/code` | `de` | self |
| `/a/:id` | tree creator’s language | self (public trees only) |

- Every localized page carries the full `hreflang` set (`en`, `es`, `pt-BR`, `fr`, `de`, `x-default`) in HTML **and** in `sitemap.xml`, with self-referencing and return tags.
- Legacy URLs redirect permanently: `/codigo → /es/codigo`, `/es/code → /es/codigo`, `/pt/code → /pt/codigo`, `/fr/code` paths and French/German guide aliases to their canonical URLs, `/t/:id → /a/:id` (query preserved), `/index.html → /`.
- Titles (≤ 65 chars), descriptions (~110–160 chars), Open Graph (`og:title`, `og:description`, `og:url`, `og:image`, `og:image:width/height`, `og:image:alt`, `og:locale`, alternates) and Twitter `summary_large_image` are unique per page and language.
- Switching language on a content page now moves to that locale’s URL; the document `lang` follows the page.

### 3. Structured data (JSON-LD, server-rendered)
- **Home:** `Organization` (name, logo, founder Francis, `sameAs` Ko-fi and GitHub) → `WebSite` (5 languages) → `WebApplication` (`LifestyleApplication`, free `Offer`, `featureList`, 5 languages, `dateModified`, `sameAs`) → `WebPage` (with `speakable`) → `ImageObject`.
- **Guide pages:** `Organization`, `WebSite`, `ImageObject`, `Article` (headline, author via `#author`, publisher, `datePublished`/`dateModified`, `inLanguage`, `wordCount`, `speakable`), `WebPage`, `BreadcrumbList`.
- **Code pages:** `WebPage` + `BreadcrumbList`.
- **Tree pages:** `WebPage` (owner’s language, `datePublished`/`dateModified` from real activity, per-tree OG `ImageObject`) + `BreadcrumbList`.
- Deliberately **not** emitted: `HowTo` (rich results removed Sept 2023), `FAQPage` for SERP rich results (Google retired FAQ rich results for all sites on May 7, 2026 — the visible Q&A stays as HTML), self-serving `Review`/`AggregateRating`. The visible FAQ is real, readable content, not schema bait.
- The same graphs are rebuilt on client-side navigation (`src/lib/seo.ts`, `src/lib/guideSeo.ts`) so the head never goes stale.

### 4. GEO / AI search
- **Crawler access** (`/robots.txt`): search crawlers (`Googlebot`, `Bingbot`, `DuckDuckBot`, `YandexBot`, `Baiduspider`) and AI search/assistant crawlers (`OAI-SearchBot`, `ChatGPT-User`, `PerplexityBot`, `Perplexity-User`, `Claude-SearchBot`, `Claude-User`, `Applebot`, `Google-Extended`, plus training crawlers `GPTBot`, `ClaudeBot`, `CCBot`, `Applebot-Extended`) are explicitly allowed. Every group carries `Content-Signal: search=yes, ai-input=yes, ai-train=yes`; set `ROBOTS_AI_TRAIN=no` to opt out of training while keeping AI search access. `Google-Extended` is treated as a training control only — it does not affect Search, AI Overviews or AI Mode.
- **Citability:** each guide opens with a 45–60 word direct answer, then question-based H2/H3 headings, short paragraphs, numbered steps, bullets, one comparison table (tree code vs access code), a highlighted note, an author byline and an explicit updated date.
- **Content depth:** roughly 1,260–1,480 words of server-rendered content per language, built only from facts verified in the codebase (6-character tree code, 8-character access code, 48-gift limit, 400-character messages, 24-hour undo, midnight Dec 25 unlock, local moderation, optional Turnstile, five languages).
- **Discovery:** `/llms.txt` (H1, blockquote summary, last-updated date, key facts, author/source, FAQ key answers, 5-language page links, `## Optional`), `/llms-full.txt` (all five guides as Markdown) and `.md` alternates for every localized guide advertised with `<link rel="alternate" type="text/markdown">`. Guide URLs also answer `Accept: text/markdown` with a `Vary: Accept` rewrite.
  *Honest note:* Google states `llms.txt` and Markdown files neither help nor hurt Search ranking; they are provided for other agents/registries, not as a ranking lever.
- **Not published on purpose:** `/.well-known/ard.json` / `ai-catalog.json` (no separate agent-facing resources beyond pages) and WebMCP tools (optional, and the gift/tree flows are consequential — a draft would need human confirmation design). Revisit if agent-facing tools become a goal.
- **Entity:** `sameAs` lists the verified Ko-fi page and the author’s GitHub profile (`https://github.com/psnwd`). Add real YouTube, Instagram, TikTok, Reddit and Product Hunt profiles to `shared/seo.json` once they exist so the Organization node is unambiguous.

### 5. Agentic readiness
- Primary content present without JavaScript; real 404s (no catch-all 200); `robots.txt` reachable; semantic landmarks (`header`, `main`, `nav`, `article`, `section`, `aside`, `footer`), one `h1` per page, ordered heading hierarchy, labelled nav and table headers.
- Interactive controls in the app already have accessible names, focus trapping and live regions.

### 6. Performance / CWV readiness
- The Three.js scene (`environment-*.js`, ~225 KB gzip) now loads **only** when `Home` or `TreePage` mounts. Previously `Home.tsx` started the import at module evaluation, so guide/code pages downloaded the 3D bundle too.
- Guide copy (5 languages) lives in `shared/guides/*.json` and ships only in the lazy `GuidePage` chunk; the server imports the same JSON for the fallback and Markdown routes.
- Server HTML for home, guide, code and tree renders semantic fallback markup with the app's CSS classes, then the client app replaces it after hydration.
- Fonts are self-hosted via Fontsource (`Be Vietnam Pro`, `Red Hat Display Variable`, `Edu VIC WA NT Hand Variable`, `font-display: swap`); hashed assets stay `immutable` for a year.

### 7. Assets & security
- `public/og-image.png` (EN/FR/DE), `og-image-es.png`, `og-image-pt.png` — 1200×630 editorial paper cards; per-tree cards are rendered on demand at `/og/<id>.png`.
- `public/icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `favicon-32.png`, `favicon-48.png`, `favicon.svg`, `manifest.webmanifest`.
- Production headers: `Content-Security-Policy` (self + Cloudflare Turnstile + Ko-fi image + `blob:` for GLTFLoader textures), `Strict-Transport-Security` behind HTTPS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`; `X-Powered-By` removed.

## Files added / changed

| File | Role |
| --- | --- |
| `shared/seo.json` | Site facts + per-locale titles, descriptions, home/code/tree/404 copy |
| `shared/guides/{en,es,pt,fr,de}.json` | Long-form guide content (sections, table, FAQs, CTA) |
| `shared/seo.mjs` + `shared/seo.d.mts` | Route table, redirects, localized paths, hreflang, JSON-LD builders, `robots.txt`, `sitemap.xml`, `llms.txt`, Markdown |
| `src/app/[[...slug]]/page.tsx`, `src/app/seo-fallback.tsx`, `src/app/client-root.tsx` | Next metadata, server-rendered JSON-LD, localized fallback markup, client hydration boundary |
| `src/app/*/route.ts`, `src/app/(localized)/*/route.ts`, `src/app/not-found.tsx`, `src/proxy.ts` | SEO text routes, OG images, localized 404, redirects and Markdown negotiation |
| `src/lib/routes.ts`, `src/lib/seo.ts`, `src/lib/guideSeo.ts` | Client route helpers, head sync, guide content chunk |
| `src/views/GuidePage.tsx`, `src/views/NotFound.tsx` | Visible guide page and client 404 |
| `src/App.tsx`, `src/lib/i18n.tsx`, `src/lib/router.tsx`, `src/views/*.tsx`, `src/components/*.tsx` | Localized routing, language switching to canonical URLs, per-page SEO hooks, guide links, `/p/<token>` preserved |
| `src/styles.css` | Guide page editorial styles, fallback styles, footer link layout, `<noscript>` note |
| `public/*`, `next.config.js` | Icons, manifest, OG images, security headers and permanent redirects |
| `README.md`, `.env.example` | SEO section, `SITE_URL`, `ROBOTS_AI_TRAIN` |

## Verification

- `pnpm typecheck` and `pnpm build` (Next.js 16 production build + TypeScript) pass.
- Production smoke checks against `next start`: `/` and localized pages return 200 with server-rendered `<h1>` copy, `<html lang>`, canonical, the 5-locale `hreflang` set + `x-default`, OG/Twitter tags and parsed JSON-LD; `/fr/comment-ca-marche` renders the French guide fallback and Markdown alternate; `Accept: text/markdown` on `/how-it-works` returns `text/markdown`; `/a/<id>` renders the tree summary + JSON-LD while `?k=` returns `noindex, nofollow` with no canonical/JSON-LD; `/t/abc123?x=1` returns 301 to `/a/abc123?x=1`; `/index.html` returns 308 to `/`; unknown paths and missing trees return HTTP 404; `robots.txt`, `sitemap.xml` (all 15 core URLs, hreflang links and saved trees) and `llms*.txt` respond with expected content types.
- Re-run the full HTTP assertion suite and headless Chromium hydration check after deploying if further changes touch routes, metadata or the SEO helpers.

## Launch checklist (actions that need a human / the live domain)

1. **Deploy and set `SITE_URL`** to the real production origin (no trailing slash). Serve HTTPS at the proxy and redirect `http://` and `www.` to the canonical origin.
2. **Google Search Console:** verify the domain property, submit `https://beewishes.app/sitemap.xml`, inspect the 15 core URLs + one tree URL, request indexing. Confirm the “Search generative AI” control includes the site (default). Check Core Web Vitals and the HTTPS report.
3. **Bing Webmaster Tools:** verify, submit the sitemap, enable IndexNow (optional, Bing/Yandex/Naver only — Google does not use it).
4. **Entity profiles:** create/claim the brand profiles you actually use and add them to `Organization.sameAs` in `shared/seo.json` (YouTube, Instagram, TikTok, Reddit, Product Hunt, GitHub). Keep the name “BeeWishes”, the URL and the facts identical everywhere.
5. **Off-page / brand mentions:** AI citations correlate more with brand mentions than backlinks (Ahrefs, 75k brands, Dec 2025). Practical moves for a seasonal consumer app: a Product Hunt launch, relevant Reddit communities (e.g. r/Christmas, r/gifts, r/webdev “I built”), TikTok/Instagram Reels and YouTube Shorts showing a tree being filled, gift-guide roundups, and “alternative to Elfster/Draw Names” style mentions. Never buy links or mass-post.
6. **Seasonal freshness:** update `site.updatedISO` and each guide’s `updatedISO` / `updatedLabel` when facts or features change; refresh screenshots and mention the current season where genuinely relevant.
7. **After deploy, measure CWV** on mobile for `/` and `/how-it-works` (PageSpeed Insights). Targets: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1 (75th percentile). Watch INP on the 3D interactions and CLS when the canvas fades in.
8. **30-day recheck (Search & Entity Grounding Check):** run 5–6 real queries — e.g. *“BeeWishes Christmas tree”*, *“virtual Christmas tree friends leave gifts”*, *“online group Christmas tree gift exchange free”*, *“how to leave a gift under a friend’s tree”* — in Google (AI Overviews/AI Mode), ChatGPT Search and Perplexity. Log whether the domain appears, is cited, which sources are cited and any factual errors (oracle: the facts in `shared/guides/*.json`).
9. **Optional growth:** once real demand is visible, add 2–3 genuinely useful companion pages (e.g. “Secret Santa alternatives”, “Christmas gift exchange ideas for long-distance friends”) in all five languages — only with original value, never city-swapped or thin template pages.
10. **Turnstile:** if you enable real keys, the CSP already permits `https://challenges.cloudflare.com`; re-run the headless check after turning it on.

---

*Built with the [claude-seo](https://github.com/AgriciDaniel/claude-seo) methodology. No hidden text, cloaking, doorway pages, fake reviews or AI-directive text were used; `<noscript>` notes and prerendered content mirror what the app shows.*
