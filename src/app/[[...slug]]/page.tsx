import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache, type ReactNode } from "react";

import {
  LOCALE_PATHS,
  alternatesFor,
  fillTemplate,
  jsonForScript,
  jsonLdCode,
  jsonLdGuide,
  jsonLdHome,
  jsonLdTree,
  parseRoute,
} from "../../../shared/seo.mjs";
import type { SeoLocale } from "../../../shared/seo.mjs";
import { getTreeForSeo } from "~/server/data";
import { SEO_DATA, getSiteUrl } from "~/server/seo-data";
import { siteUrl } from "~/server/app-logic";
import { ClientRoot } from "../client-root";
import { CodeFallback, GuideFallback, HomeFallback, NotFoundFallback, TreeFallback } from "../seo-fallback";

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const getTreeCached = cache(async (id: string) => getTreeForSeo(id));

const ROBOTS_INDEX: Metadata["robots"] = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

const ROBOTS_NOINDEX_FOLLOW: Metadata["robots"] = {
  index: false,
  follow: true,
};

function pathFromSlug(slug?: string[]): string {
  if (!slug || slug.length === 0) return "/";
  return "/" + slug.join("/");
}

function languagesFor(base: string, page: "home" | "guide") {
  return Object.fromEntries(alternatesFor(base, page).map((a: any) => [a.hreflang, a.href]));
}

function ogImage(base: string, locale: string) {
  return {
    url: `${base}${SEO_DATA.site.ogImage[locale] || SEO_DATA.site.ogImage.en}`,
    width: 1200,
    height: 630,
    alt: SEO_DATA.site.ogImageAlt[locale] || SEO_DATA.site.ogImageAlt.en,
  };
}

function localeFor(value: unknown): SeoLocale {
  const locale = typeof value === "string" ? value : "en";
  return (SEO_DATA.locales[locale] ? locale : "en") as SeoLocale;
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const query = await searchParams;
  const pathname = pathFromSlug(slug);
  const route = parseRoute(pathname) as any;
  const base = siteUrl();

  if (route.type === "home" || route.type === "pattern") {
    const locale = route.type === "home" ? localeFor(route.locale) : "en";
    const L = SEO_DATA.locales[locale];
    const canonical = `${base}${LOCALE_PATHS[locale].home}`;
    const isPattern = route.type === "pattern";
    return {
      title: L.home.title,
      description: L.home.description,
      alternates: isPattern ? undefined : { canonical, languages: languagesFor(base, "home") },
      robots: isPattern ? { index: false, follow: true } : ROBOTS_INDEX,
      openGraph: {
        type: "website",
        siteName: SEO_DATA.site.name,
        locale: L.ogLocale,
        url: canonical,
        title: L.home.title,
        description: L.home.description,
        images: [ogImage(base, locale)],
      },
      twitter: {
        card: "summary_large_image",
        title: L.home.title,
        description: L.home.description,
        images: [ogImage(base, locale).url],
      },
    };
  }

  if (route.type === "code") {
    const locale = localeFor(route.locale);
    const L = SEO_DATA.locales[locale];
    const canonical = `${base}${LOCALE_PATHS[locale].code}`;
    return {
      title: L.code.title,
      description: L.code.description,
      alternates: { canonical },
      robots: ROBOTS_NOINDEX_FOLLOW,
      openGraph: {
        type: "website",
        siteName: SEO_DATA.site.name,
        locale: L.ogLocale,
        url: canonical,
        title: L.code.title,
        description: L.code.description,
        images: [ogImage(base, locale)],
      },
      twitter: {
        card: "summary_large_image",
        title: L.code.title,
        description: L.code.description,
        images: [ogImage(base, locale).url],
      },
    };
  }

  if (route.type === "guide") {
    const locale = localeFor(route.locale);
    const L = SEO_DATA.locales[locale];
    const g = L.guide;
    const canonical = `${base}${LOCALE_PATHS[locale].guide}`;
    return {
      title: g.title,
      description: g.description,
      authors: [{ name: SEO_DATA.site.author }],
      alternates: {
        canonical,
        languages: languagesFor(base, "guide"),
        types: { "text/markdown": `${canonical}.md` },
      },
      robots: ROBOTS_INDEX,
      openGraph: {
        type: "article",
        siteName: SEO_DATA.site.name,
        locale: L.ogLocale,
        url: canonical,
        title: g.title,
        description: g.description,
        publishedTime: g.updatedISO,
        modifiedTime: g.updatedISO,
        authors: [SEO_DATA.site.author],
        section: "Guide",
        tags: ["Christmas", "gift exchange", "virtual Christmas tree"],
        images: [ogImage(base, locale)],
      },
      twitter: {
        card: "summary_large_image",
        title: g.title,
        description: g.description,
        images: [ogImage(base, locale).url],
      },
    };
  }

  if (route.type === "tree") {
    const id = String(route.id || "").toLowerCase();
    const tree = await getTreeCached(id);
    if (!tree) {
      const L = SEO_DATA.locales.en;
      return {
        title: L.notFound.treeMetaTitle,
        description: L.notFound.treeBody,
        robots: { index: false, follow: true },
      };
    }
    const locale = localeFor(tree.lang);
    const L = SEO_DATA.locales[locale];
    const vars = { name: tree.ownerName };
    const title = fillTemplate(L.tree.title, vars);
    const description = fillTemplate(L.tree.description, vars);
    const canonical = `${base}/a/${encodeURIComponent(id)}`;
    const noindex = typeof query.k === "string" && query.k.length > 0;
    return {
      title,
      description,
      alternates: noindex ? undefined : { canonical },
      robots: noindex ? { index: false, follow: false } : ROBOTS_INDEX,
      openGraph: {
        type: "website",
        siteName: SEO_DATA.site.name,
        locale: L.ogLocale,
        url: canonical,
        title,
        description,
        images: [{ url: `${base}/og/${encodeURIComponent(id)}.png`, width: 1200, height: 630, alt: title }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [`${base}/og/${encodeURIComponent(id)}.png`],
      },
    };
  }

  const L = SEO_DATA.locales.en;
  return {
    title: L.notFound.title,
    description: L.notFound.body,
    robots: { index: false, follow: true },
  };
}

export default async function CatchAllPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const query = await searchParams;
  const pathname = pathFromSlug(slug);
  const route = parseRoute(pathname) as any;
  const base = getSiteUrl();

  let jsonLd: unknown = null;
  let fallback: ReactNode = null;

  if (route.type === "home" || route.type === "pattern") {
    const locale = route.type === "home" ? localeFor(route.locale) : "en";
    jsonLd = jsonLdHome({ siteUrl: base, locale, data: SEO_DATA });
    fallback = <HomeFallback locale={locale} />;
  } else if (route.type === "code") {
    const locale = localeFor(route.locale);
    jsonLd = jsonLdCode({ siteUrl: base, locale, data: SEO_DATA });
    fallback = <CodeFallback locale={locale} />;
  } else if (route.type === "guide") {
    const locale = localeFor(route.locale);
    jsonLd = jsonLdGuide({ siteUrl: base, locale, data: SEO_DATA });
    fallback = <GuideFallback locale={locale} guide={SEO_DATA.locales[locale].guide} />;
  } else if (route.type === "tree") {
    const id = String(route.id || "").toLowerCase();
    const tree = await getTreeCached(id);
    if (!tree) notFound();
    const locale = localeFor(tree.lang);
    const noindex = typeof query.k === "string" && query.k.length > 0;
    if (!noindex) {
      let lastmod = tree.createdAt;
      for (const g of tree.gifts || []) {
        if (g.createdAt && Date.parse(g.createdAt) > Date.parse(lastmod)) lastmod = g.createdAt;
      }
      jsonLd = jsonLdTree({
        siteUrl: base,
        locale,
        data: SEO_DATA,
        tree: { id: tree.id, ownerName: tree.ownerName, createdAt: tree.createdAt, unlockAt: tree.unlockAt },
        lastmod,
      });
    }
    fallback = <TreeFallback locale={locale} tree={tree} />;
  } else {
    notFound();
  }

  return (
    <>
      {jsonLd ? (
        <script
          id="page-jsonld"
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonForScript(jsonLd) }}
        />
      ) : null}
      <ClientRoot fallback={fallback} />
    </>
  );
}
