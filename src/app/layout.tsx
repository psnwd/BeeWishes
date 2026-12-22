import "../styles.css";
import "@fontsource-variable/red-hat-display/index.css";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/400-italic.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource-variable/edu-vic-wa-nt-hand/wght.css";

import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import type { ReactNode } from "react";

import { HTML_LANG, localeFromPath } from "../../shared/seo.mjs";
import seoJson from "../../shared/seo.json";

const SITE_URL = (process.env.SITE_URL || seoJson.site.defaultUrl || "https://beewishes.app").trim().replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: seoJson.locales.en.home.title,
    template: "%s",
  },
  description: seoJson.locales.en.home.description,
  applicationName: seoJson.site.name,
  authors: [{ name: seoJson.site.author, url: seoJson.site.github }],
  creator: seoJson.site.author,
  publisher: seoJson.site.name,
  category: "Lifestyle",
  keywords: seoJson.site.keywords,
  manifest: "/manifest.webmanifest",
  referrer: "strict-origin-when-cross-origin",
  formatDetection: { telephone: false, email: false, address: false },
  appleWebApp: { capable: true, title: seoJson.site.name, statusBarStyle: "default" },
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
  icons: [
    { rel: "icon", url: "/favicon.ico", sizes: "any" },
    { rel: "icon", url: "/favicon.svg", type: "image/svg+xml" },
    { rel: "icon", url: "/favicon-32.png", sizes: "32x32", type: "image/png" },
    { rel: "icon", url: "/favicon-48.png", sizes: "48x48", type: "image/png" },
    { rel: "apple-touch-icon", url: "/apple-touch-icon.png" },
  ],
};

export const viewport: Viewport = {
  themeColor: "#f5f1e8",
  colorScheme: "light",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  let lang = "en";
  try {
    const h = await headers();
    const pathname = h.get("x-pathname") || "/";
    const locale = localeFromPath(pathname);
    if (locale && HTML_LANG[locale]) lang = HTML_LANG[locale];
  } catch {
    /* default English */
  }
  return (
    <html lang={lang} data-site-url={SITE_URL} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
