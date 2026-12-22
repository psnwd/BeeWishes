/**
 * Guide content + head management for the long-form guide page.
 *
 * Imported only by the lazy GuidePage chunk, so the guide copy in three
 * languages never ships in the main bundle used by the home page.
 */
import guideEn from '../../shared/guides/en.json';
import guideEs from '../../shared/guides/es.json';
import guidePt from '../../shared/guides/pt.json';
import guideFr from '../../shared/guides/fr.json';
import guideDe from '../../shared/guides/de.json';
import { LOCALE_PATHS, alternatesFor, jsonLdGuide } from '../../shared/seo.mjs';
import { applySeoHead, getSiteUrl, INDEX, SEO_DATA, type SeoLocale } from './seo';

export interface GuideStep {
  title: string;
  text: string;
}
export interface GuideTable {
  headers: string[];
  rows: string[][];
}
export interface GuideSection {
  id: string;
  heading: string;
  paragraphs?: string[];
  steps?: GuideStep[];
  list?: string[];
  table?: GuideTable;
  callout?: string;
}
export interface GuideFaq {
  q: string;
  a: string;
}
export interface GuideContent {
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  lede: string;
  byline: string;
  updatedLabel: string;
  updatedISO: string;
  tocTitle: string;
  intro: string;
  sections: GuideSection[];
  faqHeading: string;
  faqs: GuideFaq[];
  cta: { heading: string; body: string; primary: string; secondary: string };
  footer: { home: string; code: string; note: string };
}

export const GUIDES: Record<SeoLocale, GuideContent> = {
  en: guideEn as unknown as GuideContent,
  es: guideEs as unknown as GuideContent,
  pt: guidePt as unknown as GuideContent,
  fr: guideFr as unknown as GuideContent,
  de: guideDe as unknown as GuideContent,
};

export function applyGuideSeo(locale: SeoLocale, guide: GuideContent) {
  const siteUrl = getSiteUrl();
  const canonical = `${siteUrl}${LOCALE_PATHS[locale].guide}`;
  const dataWithGuide = {
    ...SEO_DATA,
    locales: {
      ...SEO_DATA.locales,
      [locale]: { ...SEO_DATA.locales[locale], guide },
    },
  };
  applySeoHead({
    title: guide.title,
    description: guide.description,
    robots: INDEX,
    canonical,
    alternates: alternatesFor(siteUrl, 'guide'),
    markdownHref: `${LOCALE_PATHS[locale].guide}.md`,
    ogType: 'article',
    ogUrl: canonical,
    locale,
    jsonLd: jsonLdGuide({ siteUrl, locale, data: dataWithGuide }),
  });
}
