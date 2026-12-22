import type { Metadata } from "next";

import { getContentPage } from "./contentPages";
import { SEO_DATA, getSiteUrl } from "~/server/seo-data";

export function contentMetadata(slug: string): Metadata {
  const page = getContentPage(slug);
  if (!page) {
    return { title: "Page not found | BeeWishes", robots: { index: false, follow: true } };
  }
  const base = getSiteUrl();
  const canonical = `${base}${page.path}`;
  const image = `${base}${SEO_DATA.site.ogImage.en || "/og-image.png"}`;
  return {
    title: page.title,
    description: page.description,
    authors: [{ name: SEO_DATA.site.author }],
    alternates: {
      canonical,
      types: { "text/markdown": `${canonical}` },
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
    openGraph: {
      type: "article",
      siteName: SEO_DATA.site.name,
      locale: "en_US",
      url: canonical,
      title: page.title,
      description: page.description,
      publishedTime: page.updatedISO,
      modifiedTime: page.updatedISO,
      authors: [SEO_DATA.site.author],
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: SEO_DATA.site.ogImageAlt.en || "BeeWishes: a shared 3D Christmas tree",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: page.title,
      description: page.description,
      images: [image],
    },
  };
}
