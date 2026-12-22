import { getSiteUrl } from "~/server/seo-data";

export const dynamic = "force-dynamic";

/**
 * Machine-readable service description (OpenAPI 3.1) advertised by the
 * homepage Link header with rel="service-desc" and listed in the API catalog.
 */
export function GET() {
  const base = getSiteUrl().replace(/\/+$/, "");
  const doc = {
    openapi: "3.1.0",
    info: {
      title: "BeeWishes",
      version: "1.0.0",
      summary: "Shared 3D Christmas tree and gift exchange.",
      description:
        "BeeWishes lets people create a shared 3D Christmas tree, send one link and leave wrapped gifts with private messages that unlock on December 25. This document describes the public machine-readable endpoints of the service.",
      contact: {
        name: "BeeWishes",
        email: "contact@beewishes.app",
        url: "https://github.com/psnwd",
      },
      license: {
        name: "GNU LGPL v2.1",
        identifier: "LGPL-2.1-only",
      },
    },
    servers: [{ url: base }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service and database health",
          responses: {
            "200": {
              description: "Service and database are available.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { ok: { const: true } },
                    required: ["ok"],
                  },
                },
              },
            },
            "503": {
              description: "Service is running but the database is unavailable.",
              content: {
                "application/json": {
                  schema: {
                    type: "object",
                    properties: { ok: { const: false } },
                    required: ["ok"],
                  },
                },
              },
            },
          },
        },
      },
      "/llms.txt": {
        get: {
          operationId: "getLlmsTxt",
          summary: "Plain-text guide to BeeWishes for AI agents and crawlers",
          responses: {
            "200": {
              description: "Markdown-style plain-text overview.",
              content: {
                "text/plain": { schema: { type: "string" } },
              },
            },
          },
        },
      },
      "/how-it-works.md": {
        get: {
          operationId: "getGuideMarkdown",
          summary: "How BeeWishes works, as Markdown",
          responses: {
            "200": {
              description: "Markdown version of the English guide.",
              content: {
                "text/markdown": { schema: { type: "string" } },
              },
            },
          },
        },
      },
      "/robots.txt": {
        get: {
          operationId: "getRobotsTxt",
          summary: "Crawler policy including Content-Signal directives",
          responses: {
            "200": {
              description: "robots.txt",
              content: {
                "text/plain": { schema: { type: "string" } },
              },
            },
          },
        },
      },
      "/sitemap.xml": {
        get: {
          operationId: "getSitemap",
          summary: "XML sitemap of localized pages and shared trees",
          responses: {
            "200": {
              description: "Sitemap",
              content: {
                "application/xml": { schema: { type: "string" } },
              },
            },
          },
        },
      },
      "/.well-known/security.txt": {
        get: {
          operationId: "getSecurityTxt",
          summary: "Vulnerability disclosure policy (RFC 9116)",
          responses: {
            "200": {
              description: "security.txt",
              content: {
                "text/plain": { schema: { type: "string" } },
              },
            },
          },
        },
      },
    },
  };

  return new Response(JSON.stringify(doc), {
    headers: {
      "Content-Type": "application/openapi+json; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
