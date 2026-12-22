import { markdownFor } from "~/server/seo-data";

export const dynamic = "force-dynamic";

export function GET() {
  return new Response(markdownFor("pt"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Vary": "Accept",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
