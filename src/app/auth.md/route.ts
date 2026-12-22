import { getSiteUrl } from "~/server/seo-data";

export const dynamic = "force-dynamic";

/**
 * Auth.md discovery for agents. BeeWishes has no accounts, OAuth server or
 * agent registration, so this document is self-contained: it identifies the
 * audience, lists the public endpoints, and explains that no credentials are
 * issued or required.
 */
export function GET() {
  const base = getSiteUrl().replace(/\/+$/, "");
  const body = `# BeeWishes auth.md

BeeWishes is a free public web app for sharing a 3D Christmas tree and opening wrapped gifts on December 25. This file tells agents what authentication, registration and credentials the service supports.

Last updated: 2026-12-22

## Audience

Agents acting for people who want to discover BeeWishes, read its public guides and machine-readable resources, or help a person create and share a tree. There is no separate partner, privileged or write API for agents.

## Registration and provisioning endpoints

- Registration endpoint: **none**. BeeWishes does not create agent accounts, does not issue API keys, and has no agent registration flow.
- Agent identity endpoint: **none**. \`POST /agent/identity\` is not implemented and must not be called.
- OAuth Protected Resource Metadata: **not published**. This resource server exposes no OAuth-protected APIs.
- OAuth Authorization Server metadata: **not published**. BeeWishes is not an OAuth authorization server.
- Provisioning or claim endpoints: **none**. There are no anonymous registrations to claim.

Public machine-readable endpoints (no registration or credentials required):

- API catalog: ${base}/.well-known/api-catalog
- Service description (OpenAPI 3.1): ${base}/openapi.json
- Plain-text guide for agents: ${base}/llms.txt
- Guide in Markdown: ${base}/how-it-works.md
- Health check: ${base}/api/health
- Sitemap: ${base}/sitemap.xml

## Supported methods

- \`anonymous\` — public read-only access. No registration, account, API key, OAuth token or cookie is needed for the homepage, guides, sitemap, \`llms.txt\`, \`openapi.json\` or \`/auth.md\`.
- \`human-in-the-loop\` (browser session) — creating a tree or leaving a gift is done in the website UI and requires a Cloudflare Turnstile human-verification token. Agents should ask the person to complete those steps or use a browser where the person is present.
- Not supported: \`identity_assertion\` (ID-JAG), \`service_auth\` (verified email login), OAuth 2.0 / OpenID Connect, API keys, mutual TLS and agent account registration.

## Credential use

- No bearer token, API key, cookie or OAuth scope is issued by BeeWishes. Do not send invented credentials to any endpoint.
- A tree's owner access code and the \`?k=\` owner-link parameter are user-held secrets, not registered credentials. Use them only in the owner link the person gives you, never log or publish them, and never crawl links containing \`?k=\`.
- The gift deletion token returned when a gift is created is a capability for that single gift; keep it private and use it only during the gift's 24-hour deletion window.
- Cloudflare Turnstile tokens are single-use and short-lived. They are for human verification on tree creation and gift sending only; do not reuse or attempt to bypass them.

## Related documents

- API catalog (RFC 9727): ${base}/.well-known/api-catalog
- OpenAPI 3.1 description: ${base}/openapi.json
- Agent guide: ${base}/llms.txt
- Security policy: https://github.com/psnwd/BeeWishes/blob/main/SECURITY.md
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
