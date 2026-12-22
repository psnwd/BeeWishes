/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */
import "./src/env.js";

// React/Next use eval() in development for enhanced stack traces and debugging;
// production must never include 'unsafe-eval'.
const isDev = process.env.NODE_ENV === "development";

// Cloudflare Web Analytics is auto-injected by the edge proxy when the site is
// served through Cloudflare, so the beacon script and its reporting endpoint
// have to be allow-listed alongside Turnstile.
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} 'wasm-unsafe-eval' https://challenges.cloudflare.com https://static.cloudflareinsights.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://storage.ko-fi.com",
  "font-src 'self'",
  "connect-src 'self' blob: data: https://challenges.cloudflare.com https://cloudflareinsights.com https://utfs.io https://*.ufs.sh",
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "media-src 'self' blob: https://utfs.io https://*.ufs.sh https://*.ingest.uploadthing.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

// RFC 8288 / RFC 9727 agent discovery links. One comma-separated Link header
// avoids relying on duplicate-header merging by proxies.
const LINK_HEADER = [
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</openapi.json>; rel="service-desc"; type="application/openapi+json"',
  '</how-it-works.md>; rel="service-doc"; type="text/markdown"',
  '</llms.txt>; rel="describedby"; type="text/plain"',
].join(", ");

const HOME_PATHS = [
  "/",
  "/es",
  "/pt",
  "/fr",
  "/de",
  "/it",
  "/ja",
  "/zh",
  "/ko",
  "/hi",
  "/ru",
  "/tr",
  "/vi",
  "/id",
];

/** @type {import("next").NextConfig} */
const config = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  // Hide the dev-tools badge so it never sits on top of the wordmark on phones.
  devIndicators: false,
  serverExternalPackages: ["@resvg/resvg-js", "postgres"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
          { key: "Content-Security-Policy", value: CSP },
        ],
      },
      ...HOME_PATHS.map((source) => ({
        source,
        headers: [{ key: "Link", value: LINK_HEADER }],
      })),
      {
        // Local fallback copies of the loader archive/WASM and the tree model.
        // In production the WASM + GLB are served from UploadThing's CDN (see
        // src/lib/cdnAssets.json); these long-lived headers still apply if an
        // asset is requested from the origin directly.
        source: "/lottie/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
        ],
      },
      {
        source: "/models/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
        ],
      },
    ];
  },
  async redirects() {
    return [
      { source: "/index.html", destination: "/", permanent: true },
      { source: "/security.txt", destination: "/.well-known/security.txt", permanent: true },
      { source: "/guide", destination: "/how-it-works", permanent: true },
      { source: "/codigo", destination: "/es/codigo", permanent: true },
      { source: "/es/code", destination: "/es/codigo", permanent: true },
      { source: "/pt/code", destination: "/pt/codigo", permanent: true },
      { source: "/es/how-it-works", destination: "/es/como-funciona", permanent: true },
      { source: "/pt/how-it-works", destination: "/pt/como-funciona", permanent: true },
      { source: "/fr/guide", destination: "/fr/comment-ca-marche", permanent: true },
      { source: "/fr/how-it-works", destination: "/fr/comment-ca-marche", permanent: true },
      { source: "/de/guide", destination: "/de/so-funktioniert-es", permanent: true },
      { source: "/de/how-it-works", destination: "/de/so-funktioniert-es", permanent: true },
    ];
  },
};

export default config;
