import { sitemapText } from "~/server/seo-data";

export const dynamic = "force-dynamic";

export function GET() {
  return new Response(sitemapText(), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
    },
  });
}
