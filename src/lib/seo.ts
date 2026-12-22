/**
 * Client-side SEO head management.
 *
 * The server renders the full <head> for every URL. When the app navigates
 * client-side (History API), these helpers update the same tags so the
 * document head always matches the URL being shown. Values come from
 * shared/seo.json and shared/seo.mjs — identical to the server output.
 */
import seoJson from '../../shared/seo.json';
import {
  HTML_LANG,
  OG_LOCALE,
  LOCALE_PATHS,
  LOCALES,
  alternatesFor,
  fillTemplate,
  jsonLdHome,
  jsonLdCode,
  jsonLdTree,
} from '../../shared/seo.mjs';
import type { SeoData, SeoLocale } from '../../shared/seo.mjs';

export const SEO_DATA = seoJson as unknown as SeoData & {
  locales: Record<SeoLocale, any>;
};
export type { SeoLocale };

export const INDEX = 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1';
const NOINDEX_FOLLOW = 'noindex, follow';
const NOINDEX_NOFOLLOW = 'noindex, nofollow';

export function getSiteUrl(): string {
  if (typeof document !== 'undefined') {
    const url = document.documentElement.dataset.siteUrl;
    if (url) return url.replace(/\/+$/, '');
  }
  return SEO_DATA.site.defaultUrl.replace(/\/+$/, '');
}

export function getLocaleContent(locale: SeoLocale) {
  return SEO_DATA.locales[locale] || SEO_DATA.locales.en;
}

export function getSite() {
  return SEO_DATA.site;
}

/* ------------------------------ Head utilities ------------------------------ */

function upsertMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function setAlternates(alternates: { hreflang: string; href: string }[]) {
  // Replace server-rendered hreflang links too, so client-side navigation never
  // leaves stale translations from the previous page in the document head.
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((node) => node.remove());
  for (const alt of alternates) {
    const link = document.createElement('link');
    link.setAttribute('rel', 'alternate');
    link.setAttribute('hreflang', alt.hreflang);
    link.setAttribute('href', alt.href);
    link.setAttribute('data-seo-alt', '');
    document.head.appendChild(link);
  }
}

function setMarkdownAlternate(href: string | null) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="alternate"][type="text/markdown"]');
  if (!href) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'alternate');
    el.setAttribute('type', 'text/markdown');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function setJsonLd(data: unknown | null) {
  const existing = document.getElementById('page-jsonld');
  if (!data) {
    existing?.remove();
    return;
  }
  let el = existing as HTMLScriptElement | null;
  if (!el) {
    el = document.createElement('script');
    el.id = 'page-jsonld';
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(data);
}

export interface ApplyOptions {
  title: string;
  description: string;
  robots: string;
  canonical: string | null;
  alternates?: { hreflang: string; href: string }[];
  markdownHref?: string | null;
  ogType?: string;
  ogUrl: string;
  locale: SeoLocale;
  image?: string;
  imageAlt?: string;
  jsonLd?: unknown | null;
}

export function applySeoHead(o: ApplyOptions) {
  const siteUrl = getSiteUrl();
  document.title = o.title;
  document.documentElement.lang = HTML_LANG[o.locale] || o.locale;

  upsertMeta('name', 'description', o.description);
  upsertMeta('name', 'robots', o.robots);
  upsertCanonical(o.canonical);
  setAlternates(o.alternates || []);
  setMarkdownAlternate(o.markdownHref ?? null);

  const image = o.image || `${siteUrl}${SEO_DATA.site.ogImage[o.locale] || SEO_DATA.site.ogImage.en}`;
  const imageAlt = o.imageAlt || SEO_DATA.site.ogImageAlt[o.locale] || SEO_DATA.site.ogImageAlt.en;

  upsertMeta('property', 'og:type', o.ogType || 'website');
  upsertMeta('property', 'og:title', o.title);
  upsertMeta('property', 'og:description', o.description);
  upsertMeta('property', 'og:url', o.ogUrl);
  upsertMeta('property', 'og:image', image);
  upsertMeta('property', 'og:image:alt', imageAlt);
  upsertMeta('property', 'og:locale', OG_LOCALE[o.locale] || OG_LOCALE.en);
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', o.title);
  upsertMeta('name', 'twitter:description', o.description);
  upsertMeta('name', 'twitter:image', image);
  upsertMeta('name', 'twitter:image:alt', imageAlt);

  setJsonLd(o.jsonLd ?? null);
}

/* ------------------------------ Page metadata ------------------------------- */

export function applyHomeSeo(locale: SeoLocale) {
  const siteUrl = getSiteUrl();
  const h = getLocaleContent(locale).home;
  const canonical = `${siteUrl}${LOCALE_PATHS[locale].home}`;
  applySeoHead({
    title: h.title,
    description: h.description,
    robots: INDEX,
    canonical,
    alternates: alternatesFor(siteUrl, 'home'),
    ogUrl: canonical,
    locale,
    jsonLd: jsonLdHome({ siteUrl, locale, data: SEO_DATA }),
  });
}

export function applyCodeSeo(locale: SeoLocale) {
  const siteUrl = getSiteUrl();
  const c = getLocaleContent(locale).code;
  const canonical = `${siteUrl}${LOCALE_PATHS[locale].code}`;
  applySeoHead({
    title: c.title,
    description: c.description,
    robots: NOINDEX_FOLLOW,
    canonical,
    alternates: [],
    ogUrl: canonical,
    locale,
    jsonLd: jsonLdCode({ siteUrl, locale, data: SEO_DATA }),
  });
}

export interface TreeSeoInput {
  id: string;
  ownerName: string;
  createdAt: string;
  unlockAt: string;
  lang?: string;
  lastmod?: string;
  noindex: boolean;
}

export function applyTreeSeo(input: TreeSeoInput) {
  const siteUrl = getSiteUrl();
  const locale = ((LOCALES as string[]).includes(input.lang || '') ? input.lang : 'en') as SeoLocale;
  const t = getLocaleContent(locale).tree;
  const vars = { name: input.ownerName };
  const title = fillTemplate(t.title, vars);
  const description = fillTemplate(t.description, vars);
  const canonical = `${siteUrl}/a/${encodeURIComponent(input.id)}`;
  applySeoHead({
    title,
    description,
    robots: input.noindex ? NOINDEX_NOFOLLOW : INDEX,
    canonical,
    alternates: [],
    ogUrl: canonical,
    image: input.noindex ? undefined : `${siteUrl}/og/${encodeURIComponent(input.id)}.png`,
    imageAlt: title,
    locale,
    jsonLd: input.noindex
      ? null
      : jsonLdTree({
          siteUrl,
          locale,
          data: SEO_DATA,
          tree: {
            id: input.id,
            ownerName: input.ownerName,
            createdAt: input.createdAt,
            unlockAt: input.unlockAt,
          },
          lastmod: input.lastmod,
        }),
  });
}

export function applyNotFoundSeo(locale: SeoLocale, isTree: boolean) {
  const siteUrl = getSiteUrl();
  const nf = getLocaleContent(locale).notFound;
  const title = isTree ? nf.treeMetaTitle : `${nf.title} | ${SEO_DATA.site.name}`;
  const description = isTree ? nf.treeBody : nf.body;
  applySeoHead({
    title,
    description,
    robots: NOINDEX_FOLLOW,
    canonical: null,
    alternates: [],
    ogUrl: `${siteUrl}/`,
    locale,
    jsonLd: null,
  });
}
