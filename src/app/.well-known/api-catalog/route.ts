import { getSiteUrl } from "~/server/seo-data";

export const dynamic = "force-dynamic";

/**
 * API catalog for agent discovery (RFC 9727, RFC 9264 linkset).
 * The homepage Link header advertises this document with rel="api-catalog".
 */
export function GET() {
  const base = getSiteUrl();
  const linkset = {
    linkset: [
      {
        anchor: `${base}/`,
        "service-desc": [
          {
            href: `${base}/openapi.json`,
            type: "application/openapi+json",
          },
        ],
        "service-doc": [
          {
            href: `${base}/how-it-works.md`,
            type: "text/markdown",
          },
        ],
        describedby: [
          {
            href: `${base}/llms.txt`,
            type: "text/plain",
          },
        ],
      },
    ],
  };

  return new Response(JSON.stringify(linkset), {
    headers: {
      "Content-Type": "application/linkset+json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
