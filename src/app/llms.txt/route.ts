import { llmsText } from "~/server/seo-data";

export const dynamic = "force-dynamic";

export function GET() {
  return new Response(llmsText(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
    },
  });
}
