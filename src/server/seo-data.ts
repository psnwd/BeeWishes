import "server-only";

import seoJson from "../../shared/seo.json";
import guideEn from "../../shared/guides/en.json";
import guideEs from "../../shared/guides/es.json";
import guidePt from "../../shared/guides/pt.json";
import guideFr from "../../shared/guides/fr.json";
import guideDe from "../../shared/guides/de.json";
import guideIt from "../../shared/guides/it.json";
import guideJa from "../../shared/guides/ja.json";
import guideZh from "../../shared/guides/zh.json";
import guideKo from "../../shared/guides/ko.json";
import guideHi from "../../shared/guides/hi.json";
import guideRu from "../../shared/guides/ru.json";
import guideTr from "../../shared/guides/tr.json";
import guideVi from "../../shared/guides/vi.json";
import guideId from "../../shared/guides/id.json";
import { LOCALES, guideMarkdown, llmsTxt, robotsTxt, securityTxt, sitemapXml } from "../../shared/seo.mjs";
import type { SeoLocale } from "../../shared/seo.mjs";

const GUIDES: Record<string, unknown> = {
  en: guideEn,
  es: guideEs,
  pt: guidePt,
  fr: guideFr,
  de: guideDe,
  it: guideIt,
  ja: guideJa,
  zh: guideZh,
  ko: guideKo,
  hi: guideHi,
  ru: guideRu,
  tr: guideTr,
  vi: guideVi,
  id: guideId,
};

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

export function securityText(): string {
  return securityTxt({ siteUrl: getSiteUrl() });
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
