/**
 * Markdown for Agents: every public page answers both HTML (default) and
 * Markdown (`Accept: text/markdown`) on the same URL. Next.js writes its own
 * `Vary` header for App Router pages when it starts streaming, which would drop
 * the `Accept` dimension; patch `ServerResponse.setHeader` once at startup so
 * `Vary` on negotiable page routes always includes `Accept` (HTML and Markdown,
 * so shared caches keep the two representations apart).
 *
 * The Node-only implementation lives in `instrumentation-node.ts` and is loaded
 * lazily so Edge bundles never import `node:http`.
 */

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { registerNode } = await import("./instrumentation-node");
  registerNode();
}
