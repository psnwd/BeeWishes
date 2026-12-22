import { markdownFor } from "~/server/seo-data";

export const dynamic = "force-static";

export function GET() {
  return new Response(markdownFor("fr"), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
