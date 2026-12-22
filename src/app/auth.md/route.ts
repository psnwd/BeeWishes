import { getSiteUrl } from "~/server/seo-data";

export const dynamic = "force-dynamic";

/**
 * Auth.md discovery for agents. BeeWishes has no user accounts, OAuth server
 * or agent registration, so this document is self-contained and points to the
 * published OAuth metadata used for passive discovery.
 */
export function GET() {
  const base = getSiteUrl().replace(/\/+$/, "");
  const body = `# BeeWishes auth.md

BeeWishes is a free public web app for sharing a 3D Christmas tree and opening wrapped gifts on December 25. This file tells agents what authentication, registration and credentials the service supports.

Last updated: 2026-12-22

## Audience

Agents acting for people who want to discover BeeWishes, read its public guides and machine-readable resources, or help a person create and share a tree. There is no separate partner, privileged or write API for agents.

## OAuth discovery metadata

- Protected Resource Metadata: ${base}/.well-known/oauth-protected-resource
  - resource: ${base}/
  - authorization_servers: ${base}
  - scopes_supported: public.read
  - bearer_methods_supported: header
- Authorization Server metadata: ${base}/.well-known/oauth-authorization-server
  - issuer: ${base}
  - agent_auth.skill: ${base}/auth.md
  - identity_types_supported: anonymous
  - token_endpoint: ${base}/oauth2/token
  - revocation_endpoint: ${base}/oauth2/revoke

The advertised \`anonymous\` registration method is optional: public pages and the machine-readable endpoints below require no registration and no access token. No ID-JAG (identity_assertion), verified-email (service_auth), claim or account-linking flow is offered.

## Registration and provisioning endpoints

- Registration endpoint (anonymous only): \`POST ${base}/agent/identity\` with JSON body \`{"type":"anonymous"}\`.
- Token exchange: \`POST ${base}/oauth2/token\` (grant type \`urn:ietf:params:oauth:grant-type:jwt-bearer\`) using the returned \`identity_assertion\`.
- Revocation: \`POST ${base}/oauth2/revoke\`.
- User accounts, verified email, API-key provisioning and credential claiming are not offered.
- \`POST /agent/identity\` must not be called speculatively by passive scanners.

Public machine-readable endpoints (no registration or credentials required):

- API catalog: ${base}/.well-known/api-catalog
- Service description (OpenAPI 3.1): ${base}/openapi.json
- Plain-text guide for agents: ${base}/llms.txt
- Guide in Markdown: ${base}/how-it-works.md
- Health check: ${base}/api/health
- Sitemap: ${base}/sitemap.xml

## Supported methods

- \`anonymous\` — public read-only access; no account, API key, OAuth token or cookie is needed for the homepage, guides, sitemap, \`llms.txt\`, \`openapi.json\` or \`/auth.md\`.
- \`human-in-the-loop\` (browser session) — creating a tree or leaving a gift is done in the website UI and requires a Cloudflare Turnstile human-verification token. Agents should ask the person to complete those steps or use a browser where the person is present.
- Not supported: \`identity_assertion\` (ID-JAG), \`service_auth\` (verified email login), OAuth 2.0 / OpenID Connect, API keys, mutual TLS and agent account registration.

## Credential use

- No bearer token, API key, cookie or OAuth scope is required for public pages and the machine-readable endpoints above.
- Any access token issued through the optional anonymous flow is a short-lived \`Authorization: Bearer\` credential scoped to \`public.read\`. Send it only to this service and never log, publish or forward it.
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
