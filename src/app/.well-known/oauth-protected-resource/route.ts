import { getSiteUrl } from "~/server/seo-data";

export const dynamic = "force-dynamic";

/**
 * OAuth Protected Resource Metadata (RFC 9728) for Auth.md discovery.
 * The public site is readable without a token; the metadata describes the
 * optional anonymous agent identity published by this deployment.
 */
export function GET() {
  const base = getSiteUrl().replace(/\/+$/, "");
  const doc = {
    resource: `${base}/`,
    resource_name: "BeeWishes",
    resource_documentation: `${base}/how-it-works`,
    authorization_servers: [base],
    scopes_supported: ["public.read"],
    bearer_methods_supported: ["header"],
  };

  return Response.json(doc, {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
