import { robotsText } from "~/server/seo-data";

export const dynamic = "force-static";

export function GET() {
  return new Response(robotsText(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=1800",
    },
  });
}
