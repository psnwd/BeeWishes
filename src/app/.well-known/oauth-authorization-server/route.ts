import { getSiteUrl } from "~/server/seo-data";

export const dynamic = "force-dynamic";

/**
 * OAuth Authorization Server metadata (RFC 8414) plus the Auth.md agent_auth
 * profile block. Both current (identity_endpoint/claim_endpoint) and legacy
 * (register_uri/claim_uri/revocation_uri) field names are published so older
 * agents can discover the same optional anonymous flow.
 */
export function GET() {
  const base = getSiteUrl().replace(/\/+$/, "");
  const doc = {
    resource: `${base}/`,
    authorization_servers: [base],
    scopes_supported: ["public.read"],
    bearer_methods_supported: ["header"],
    issuer: base,
    token_endpoint: `${base}/oauth2/token`,
    revocation_endpoint: `${base}/oauth2/revoke`,
    response_types_supported: ["token"],
    grant_types_supported: [
      "urn:ietf:params:oauth:grant-type:jwt-bearer",
      "urn:workos:agent-auth:grant-type:claim",
    ],
    agent_auth: {
      skill: `${base}/auth.md`,
      identity_endpoint: `${base}/agent/identity`,
      register_uri: `${base}/agent/identity`,
      claim_endpoint: `${base}/agent/identity/claim`,
      claim_uri: `${base}/agent/identity/claim`,
      events_endpoint: `${base}/agent/events`,
      revocation_uri: `${base}/agent/events`,
      identity_types_supported: ["anonymous"],
      credential_types_supported: ["access_token"],
      anonymous: {
        credential_types_supported: ["access_token"],
        claim_uri: `${base}/agent/identity/claim`,
      },
      events_supported: [
        "https://schemas.workos.com/events/agent/auth/identity/assertion/revoked",
      ],
    },
  };

  return Response.json(doc, {
    headers: { "Cache-Control": "public, max-age=3600" },
  });
}
