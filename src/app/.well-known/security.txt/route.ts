import { securityText } from "~/server/seo-data";

export const dynamic = "force-dynamic";

/**
 * Vulnerability disclosure policy (RFC 9116).
 * Served at /.well-known/security.txt; /security.txt redirects here.
 */
export function GET() {
  return new Response(securityText(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
