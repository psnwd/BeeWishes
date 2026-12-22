import type { Metadata } from "next";
import { headers } from "next/headers";

import { localeFromPath } from "../../shared/seo.mjs";
import { ClientRoot } from "./client-root";
import { NotFoundFallback } from "./seo-fallback";

export const metadata: Metadata = {
  title: "Page not found | BeeWishes",
  description: "The page you are looking for does not exist or has moved.",
  robots: { index: false, follow: true },
};

export default async function NotFound() {
  let locale = "en";
  let isTree = false;
  try {
    const h = await headers();
    const pathname = h.get("x-pathname") || "/";
    locale = localeFromPath(pathname) || "en";
    isTree = pathname.startsWith("/a/") || pathname.startsWith("/t/");
  } catch {
    /* default to English */
  }
  const fallback = <NotFoundFallback locale={locale} isTree={isTree} />;
  return <ClientRoot fallback={fallback} />;
}
