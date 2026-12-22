import "server-only";

import seoJson from "../../shared/seo.json";
import guideEn from "../../shared/guides/en.json";
import guideEs from "../../shared/guides/es.json";
import guidePt from "../../shared/guides/pt.json";
import guideFr from "../../shared/guides/fr.json";
import guideDe from "../../shared/guides/de.json";
import { LOCALES, guideMarkdown, llmsTxt, robotsTxt, sitemapXml } from "../../shared/seo.mjs";
import type { SeoLocale } from "../../shared/seo.mjs";

const GUIDES: Record<string, unknown> = { en: guideEn, es: guideEs, pt: guidePt, fr: guideFr, de: guideDe };

export const SEO_DATA = structuredClone(seoJson) as any;
for (const [locale, guide] of Object.entries(GUIDES)) {
  if (SEO_DATA.locales[locale]) SEO_DATA.locales[locale].guide = guide;
}

export function getSiteUrl(): string {
  return (process.env.SITE_URL || SEO_DATA.site.defaultUrl || "https://beewishes.app").trim().replace(/\/+$/, "");
}

export function robotsText(): string {
  const aiTrain = String(process.env.ROBOTS_AI_TRAIN || "yes").toLowerCase() !== "no";
  return robotsTxt({ siteUrl: getSiteUrl(), aiTrain });
}

export function llmsText(): string {
  return llmsTxt({ siteUrl: getSiteUrl(), data: SEO_DATA });
}

export function llmsFullText(): string {
  const base = getSiteUrl();
  return LOCALES.map((locale) => guideMarkdown({ siteUrl: base, locale, data: SEO_DATA })).join("\n\n---\n\n");
}

export function markdownFor(locale: string): string {
  return guideMarkdown({ siteUrl: getSiteUrl(), locale: (LOCALES.includes(locale as SeoLocale) ? locale : "en") as SeoLocale, data: SEO_DATA });
}

export function sitemapText(trees: { id: string; lastmod?: string }[]): string {
  return sitemapXml({ siteUrl: getSiteUrl(), data: SEO_DATA, trees });
}
