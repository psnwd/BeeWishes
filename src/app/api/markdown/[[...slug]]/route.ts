import { markdownForPath } from "~/server/markdown";

export const dynamic = "force-dynamic";

/** Content Signals header matching robots.txt (AI training opt-out via ROBOTS_AI_TRAIN=no). */
function contentSignal(): string {
  const aiTrain = String(process.env.ROBOTS_AI_TRAIN || "yes").toLowerCase() !== "no";
  return `search=yes, ai-input=yes, ai-train=${aiTrain ? "yes" : "no"}`;
}

type Context = { params: Promise<{ slug?: string[] }> };

async function markdownResponse(context: Context): Promise<Response> {
  const { slug } = await context.params;
  const segments = (slug || []).map((part) => {
    try {
      return decodeURIComponent(part);
    } catch {
      return part;
    }
  });
  const pathname = segments.length ? `/${segments.join("/")}` : "/";
  const result = await markdownForPath(pathname);
  const ok = result.status === 200;
  return new Response(result.body, {
    status: result.status,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Vary: "Accept",
      "Cache-Control": ok
        ? `public, max-age=${result.cacheSeconds || 300}, stale-while-revalidate=3600`
        : "no-store",
      "Content-Signal": contentSignal(),
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export function GET(_request: Request, context: Context) {
  return markdownResponse(context);
}

export function HEAD(_request: Request, context: Context) {
  return markdownResponse(context).then(
    (res) => new Response(null, { status: res.status, headers: res.headers }),
  );
}
