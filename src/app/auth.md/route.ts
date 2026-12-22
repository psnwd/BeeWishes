import { getSiteUrl } from "~/server/seo-data";

export const dynamic = "force-dynamic";

/**
 * Auth.md discovery for agents. BeeWishes has no user accounts, OAuth server,
 * agent registration or agent credential endpoints. This document states that
 * plainly and lists only endpoints that actually exist.
 */
export function GET() {
  const base = getSiteUrl().replace(/\/+$/, "");
  const body = `# BeeWishes auth.md

BeeWishes is a free public web app for sharing a 3D Christmas tree and opening wrapped gifts on December 25. This file tells agents what authentication, registration and credentials the service supports.

Last updated: 2026-12-22

## Audience

Agents acting for people who want to discover BeeWishes, read its public guides and machine-readable resources, or help a person create and share a tree. There is no separate partner, privileged or write API for agents.

## Authentication and registration

BeeWishes does **not** provide OAuth, OpenID Connect, API keys, bearer tokens, agent registration, identity assertions or credential claiming. No OAuth authorization-server or protected-resource metadata is published, and there are no token, revocation, identity or event endpoints.

- User accounts: not offered.
- Agent registration or anonymous identity: not offered.
- API keys, bearer tokens and OAuth scopes: not offered.
- Verified email, ID-JAG (identity_assertion) and service_auth: not offered.

Public pages and the machine-readable endpoints below require no registration, credentials, cookies or tokens.

## Public machine-readable endpoints

- API catalog: ${base}/.well-known/api-catalog
- Service description (OpenAPI 3.1): ${base}/openapi.json
- Plain-text guide for agents: ${base}/llms.txt
- Full guide collection: ${base}/llms-full.txt
- Guide in Markdown: ${base}/how-it-works.md
- Health check: ${base}/api/health
- Sitemap: ${base}/sitemap.xml
- Crawler policy: ${base}/robots.txt
- Vulnerability disclosure policy: ${base}/.well-known/security.txt

## Supported access methods

- \`anonymous\` — public read-only access to the homepage, guides, sitemap, \`llms.txt\`, \`openapi.json\` and \`/auth.md\`.
- \`human-in-the-loop\` (browser session) — creating a tree or leaving a gift is done in the website UI and may require a Cloudflare Turnstile human-verification token. Agents should ask the person to complete those steps or use a browser where the person is present.

## Credential use

- No bearer token, API key, cookie or OAuth scope is required for public pages and the machine-readable endpoints above.
- A tree's owner access code and the \`?k=\` owner-link parameter are user-held secrets, not registered credentials. Use them only in the owner link the person gives you, never log or publish them, and never crawl links containing \`?k=\`.
- The gift deletion token returned when a gift is created is a capability for that single gift; keep it private and use it only during the gift's 24-hour deletion window.
- Cloudflare Turnstile tokens are single-use and short-lived. They are for human verification on tree creation and gift sending only; do not reuse or attempt to bypass them.

## Related documents

- API catalog (RFC 9727): ${base}/.well-known/api-catalog
- OpenAPI 3.1 description: ${base}/openapi.json
- Agent guide: ${base}/llms.txt
- Vulnerability disclosure policy (RFC 9116): ${base}/.well-known/security.txt
- Security policy: https://github.com/psnwd/BeeWishes/blob/main/SECURITY.md
`;

  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
