import { NextResponse, type NextRequest } from "next/server";

import { parseRoute } from "../shared/seo.mjs";

/** Quality value of a media type in an Accept header (0 when absent). */
function acceptQuality(accept: string, type: string): number {
  let best = 0;
  for (const part of accept.split(",")) {
    const [media, ...params] = part.trim().toLowerCase().split(";");
    if (!media) continue;
    const matches = media === type || (media.endsWith("/*") && type.startsWith(media.slice(0, -1)));
    if (!matches) continue;
    let q = 1;
    for (const param of params) {
      const [key, value] = param.trim().split("=");
      if (key === "q") q = Number.parseFloat(value);
    }
    if (Number.isFinite(q) && q > best) best = q;
  }
  return best;
}

/** True when the client asks for Markdown at least as strongly as HTML. */
function prefersMarkdown(accept: string): boolean {
  if (!accept) return false;
  const markdown = acceptQuality(accept, "text/markdown");
  if (markdown <= 0) return false;
  const html = Math.max(acceptQuality(accept, "text/html"), acceptQuality(accept, "application/xhtml+xml"));
  return markdown >= html;
}

/** Public page routes that have a Markdown representation via content negotiation. */
function isNegotiable(pathname: string): boolean {
  const route = parseRoute(pathname) as { type?: string };
  return (
    route.type === "home" ||
    route.type === "code" ||
    route.type === "guide" ||
    route.type === "tree" ||
    route.type === "pattern" ||
    route.type === "article"
  );
}

/**
 * Adds the request pathname as a header (used by the root layout for <html lang>
 * and by not-found), permanently redirects legacy /t/<id> tree links, and does
 * Markdown for Agents content negotiation:
 *
 * - `Accept: text/markdown` (preferred over HTML) on a public page → Markdown;
 * - browsers and clients without the header → normal HTML (default);
 * - `Vary: Accept` on every response that has both representations.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/t/")) {
    const url = request.nextUrl.clone();
    url.pathname = `/a/${pathname.slice(3)}`;
    return NextResponse.redirect(url, 301);
  }

  const negotiable =
    (request.method === "GET" || request.method === "HEAD") && isNegotiable(pathname);

  if (negotiable && prefersMarkdown(request.headers.get("accept") || "")) {
    const target = pathname === "/" ? "/api/markdown" : `/api/markdown${pathname}`;
    const response = NextResponse.rewrite(new URL(target, request.url));
    response.headers.set("Vary", "Accept");
    return response;
  }

  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  const response = NextResponse.next({ request: { headers } });
  if (negotiable) {
    const existing = response.headers.get("Vary");
    response.headers.set("Vary", existing ? `${existing}, Accept` : "Accept");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon|robots\\.txt|sitemap\\.xml|llms|og/|.*\\..*).*)"],
};
