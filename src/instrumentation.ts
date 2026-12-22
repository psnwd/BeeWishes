import { parseRoute } from "../shared/seo.mjs";

/**
 * Markdown for Agents: every public page answers both HTML (default) and
 * Markdown (`Accept: text/markdown`) on the same URL. Next.js writes its own
 * `Vary` header for App Router pages when it starts streaming, which would drop
 * the `Accept` dimension; patch `ServerResponse.setHeader` once at startup so
 * `Vary` on negotiable page routes always includes `Accept` (HTML and Markdown,
 * so shared caches keep the two representations apart).
 */

const NEGOTIABLE_ROUTES = new Set(["home", "code", "guide", "tree", "pattern"]);

function isNegotiablePath(url: string | undefined): boolean {
  if (!url) return false;
  const pathname = url.split("?")[0] || "/";
  const route = parseRoute(pathname) as { type?: string };
  return Boolean(route.type && NEGOTIABLE_ROUTES.has(route.type));
}

function mergeVary(current: unknown): string {
  const parts: string[] = [];
  const add = (value: unknown) => {
    if (Array.isArray(value)) {
      value.forEach(add);
      return;
    }
    if (typeof value !== "string") return;
    for (const piece of value.split(",")) {
      const token = piece.trim();
      if (token && !parts.some((p) => p.toLowerCase() === token.toLowerCase())) parts.push(token);
    }
  };
  add(current);
  if (!parts.some((p) => p.toLowerCase() === "accept")) parts.unshift("Accept");
  return parts.join(", ");
}

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const g = globalThis as typeof globalThis & { __beewishesVaryPatched?: boolean };
  if (g.__beewishesVaryPatched) return;
  g.__beewishesVaryPatched = true;

  const http = await import("node:http");
  const proto = http.ServerResponse.prototype as unknown as {
    setHeader: (name: string, value: unknown) => unknown;
  };
  const originalSetHeader = proto.setHeader;
  proto.setHeader = function patchedSetHeader(this: { req?: { url?: string } }, name: string, value: unknown) {
    if (typeof name === "string" && name.toLowerCase() === "vary" && isNegotiablePath(this.req?.url)) {
      return originalSetHeader.call(this, name, mergeVary(value));
    }
    return originalSetHeader.call(this, name, value);
  };
}
