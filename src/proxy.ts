import { NextResponse, type NextRequest } from "next/server";

const GUIDE_MARKDOWN: Record<string, string> = {
  "/how-it-works": "/how-it-works.md",
  "/es/como-funciona": "/es/como-funciona.md",
  "/pt/como-funciona": "/pt/como-funciona.md",
  "/fr/comment-ca-marche": "/fr/comment-ca-marche.md",
  "/de/so-funktioniert-es": "/de/so-funktioniert-es.md",
  "/it/how-it-works": "/it/how-it-works.md",
  "/ja/how-it-works": "/ja/how-it-works.md",
  "/zh/how-it-works": "/zh/how-it-works.md",
  "/ko/how-it-works": "/ko/how-it-works.md",
  "/hi/how-it-works": "/hi/how-it-works.md",
  "/ru/how-it-works": "/ru/how-it-works.md",
  "/tr/how-it-works": "/tr/how-it-works.md",
  "/vi/how-it-works": "/vi/how-it-works.md",
  "/id/how-it-works": "/id/how-it-works.md",
};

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

/**
 * Adds the request pathname as a header (used by the root layout for <html lang>
 * and by not-found), permanently redirects legacy /t/<id> tree links, and
 * negotiates Markdown for guide pages when a client asks for text/markdown.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/t/")) {
    const url = request.nextUrl.clone();
    url.pathname = `/a/${pathname.slice(3)}`;
    return NextResponse.redirect(url, 301);
  }

  const markdownPath = GUIDE_MARKDOWN[pathname];
  let markdownQ = 0;
  let htmlQ = 0;
  if (markdownPath) {
    const accept = request.headers.get("accept") || "";
    markdownQ = acceptQuality(accept, "text/markdown");
    htmlQ = acceptQuality(accept, "text/html");
    if (markdownQ > 0 && markdownQ >= htmlQ) {
      const url = request.nextUrl.clone();
      url.pathname = markdownPath;
      return NextResponse.rewrite(url);
    }
  }

  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  const response = NextResponse.next({ request: { headers } });
  if (markdownPath) response.headers.set("Vary", "Accept");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon|robots\\.txt|sitemap\\.xml|llms|og/|.*\\..*).*)"],
};
