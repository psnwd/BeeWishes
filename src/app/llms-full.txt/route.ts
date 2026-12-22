import { llmsFullText } from "~/server/seo-data";

export const dynamic = "force-dynamic";

export function GET() {
  return new Response(llmsFullText(), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Vary": "Accept",
      "Cache-Control": "public, max-age=1800",
    },
  });
}
