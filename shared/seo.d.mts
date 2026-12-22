/** Type declarations for shared/seo.mjs (used by the client via src/lib/seo.ts). */

export type SeoLocale = 'en' | 'es' | 'pt' | 'fr' | 'de' | 'it' | 'ja' | 'zh' | 'ko' | 'hi' | 'ru' | 'tr' | 'vi' | 'id';

export const LOCALES: SeoLocale[];
export const HTML_LANG: Record<SeoLocale, string>;
export const OG_LOCALE: Record<SeoLocale, string>;
export const LOCALE_PATHS: Record<SeoLocale, { home: string; code: string; guide: string }>;
export const PRODUCT_DESCRIPTION: string;
export const CONTENT_PAGE_PATHS: string[];
export interface ContentPageMeta {
  slug: string;
  path: string;
  title: string;
  description: string;
}
export const CONTENT_PAGES_META: ContentPageMeta[];
export function contentPageMeta(slug: string): ContentPageMeta | null;

export type ContentPage = 'home' | 'code' | 'guide';

export interface RouteRedirect {
  type: 'redirect';
  to: string;
  keepQuery?: boolean;
}
export interface RouteContent {
  type: 'home' | 'code' | 'guide' | 'markdown';
  locale: SeoLocale;
}
export interface RouteArticle {
  type: 'article';
  locale: 'en';
  slug: string;
}
export interface RouteTree {
  type: 'tree';
  locale: null;
  id: string;
}
export interface RoutePattern {
  type: 'pattern';
  locale: null;
  token: string;
}
export interface RouteNotFound {
  type: 'notfound';
  locale?: null;
}
export type AppRouteInfo = RouteRedirect | RouteContent | RouteArticle | RouteTree | RoutePattern | RouteNotFound;

export function parseRoute(pathname: string): AppRouteInfo;
export function localeFromPath(pathname: string): SeoLocale | null;
export function localizedPath(locale: SeoLocale, page: ContentPage): string;
export function fillTemplate(template: string, vars?: Record<string, string | number>): string;
export function alternatesFor(siteUrl: string, page: ContentPage): { hreflang: string; href: string }[];
export function escapeHtml(value: unknown): string;
export function escapeXml(value: unknown): string;
export function jsonForScript(value: unknown): string;

export interface JsonLdOptions {
  siteUrl: string;
  locale: SeoLocale;
  data: SeoData;
}
export interface JsonLdTreeOptions extends JsonLdOptions {
  tree: { id: string; ownerName: string; createdAt: string; unlockAt: string };
  lastmod?: string;
}

export function jsonLdHome(opts: JsonLdOptions): Record<string, unknown>;
export function jsonLdGuide(opts: JsonLdOptions): Record<string, unknown>;
export function jsonLdCode(opts: JsonLdOptions): Record<string, unknown>;
export function jsonLdTree(opts: JsonLdTreeOptions): Record<string, unknown>;
export function jsonLdContentPage(opts: {
  siteUrl: string;
  page: {
    slug: string;
    path: string;
    title: string;
    description: string;
    h1: string;
    summary: string;
    sections: unknown[];
    faqs?: { q: string; a: string }[];
    updatedISO?: string;
  };
  data: SeoData;
}): Record<string, unknown>;

export function robotsTxt(opts: { siteUrl: string; aiTrain?: boolean }): string;
export function securityTxt(opts: { siteUrl: string; now?: Date }): string;
export function sitemapXml(opts: { siteUrl: string; data: SeoData }): string;
export function llmsTxt(opts: { siteUrl: string; data: SeoData }): string;
export function guideMarkdown(opts: { siteUrl: string; locale: SeoLocale; data: SeoData }): string;

/* Loose shape of shared/seo.json — the client re-exports the JSON with its own types. */
export interface SeoData {
  site: {
    name: string;
    description?: string;
    defaultUrl: string;
    author: string;
    kofi: string;
    github?: string;
    sameAs?: string[];
    keywords?: string[];
    updatedISO: string;
    ogImage: Record<string, string>;
    ogImageAlt: Record<string, string>;
    applicationCategory: string;
    featureList: string[];
  };
  locales: Record<string, any>;
}
