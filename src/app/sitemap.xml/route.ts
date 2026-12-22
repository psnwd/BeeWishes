import { getSitemapTrees } from "~/server/data";
import { sitemapText } from "~/server/seo-data";

export const dynamic = "force-dynamic";

export async function GET() {
  const trees = await getSitemapTrees();
  return new Response(sitemapText(trees), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
    },
  });
}
