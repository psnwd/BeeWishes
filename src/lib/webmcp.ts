import { getTree, getMusicLibrary, type MusicListParams } from "./api";
import { isValidTreeId, normalizeTreeId } from "./codes";
import { LOCALE_PATHS, localizedPath, localeFromPath, parseRoute } from "./routes";
import { detectLocale, getStoredLocale, listMyTrees } from "./storage";
import type { Locale } from "../types";

/* ---------------------------------- Types ---------------------------------- */

type JsonSchema = Record<string, unknown>;
type ToolInput = Record<string, unknown> | undefined;
type ToolResult = Record<string, unknown>;
type ToolExecuteOptions = { signal?: AbortSignal };
type ToolExecute = (input?: ToolInput, options?: ToolExecuteOptions) => Promise<ToolResult>;

interface ToolAnnotations {
  readOnlyHint: boolean;
  untrustedContentHint: boolean;
  consequentialHint: boolean;
}

interface WebMcpTool {
  name: string;
  title: string;
  description: string;
  inputSchema: JsonSchema;
  outputSchema: JsonSchema;
  annotations: ToolAnnotations;
  execute: ToolExecute;
}

type RegisterTool = (tool: unknown, options?: { signal?: AbortSignal }) => unknown;

interface ToolManagerLike {
  registerTool?: RegisterTool;
}

interface ModelContextLike {
  registerTool?: RegisterTool;
}

/* --------------------------------- Helpers --------------------------------- */

const READ_ONLY: ToolAnnotations = {
  readOnlyHint: true,
  untrustedContentHint: false,
  consequentialHint: false,
};

const INTERACTIVE: ToolAnnotations = {
  readOnlyHint: false,
  untrustedContentHint: false,
  consequentialHint: false,
};

const OUTPUT_SCHEMA: JsonSchema = {
  type: "object",
  properties: {
    ok: { type: "boolean" },
  },
  required: ["ok"],
  additionalProperties: true,
};

function currentLocale(): Locale {
  const fromPath = localeFromPath(window.location.pathname) as Locale | null;
  if (fromPath) return fromPath;
  return getStoredLocale() ?? detectLocale();
}

function absoluteUrl(path: string): string {
  return new URL(path, window.location.origin).href;
}

function readLimit(value: unknown, fallback: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(1, Math.round(value)));
}

/* ------------------------------ Guide search ------------------------------- */

const guideCache = new Map<string, string>();

function cleanMarkdown(value: string): string {
  return value
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`>#|]/g, " ")
    .replace(/^\s*-{3,}\s*$/gm, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function splitGuideSections(markdown: string): { heading: string; body: string }[] {
  const sections: { heading: string; body: string }[] = [];
  let heading = "Overview";
  let buffer: string[] = [];

  for (const line of markdown.split(/\r?\n/)) {
    const match = /^##\s+(.+?)\s*$/.exec(line);
    if (match) {
      if (buffer.join("").trim()) sections.push({ heading, body: buffer.join("\n") });
      heading = match[1];
      buffer = [];
    } else {
      buffer.push(line);
    }
  }
  if (buffer.join("").trim()) sections.push({ heading, body: buffer.join("\n") });

  return sections.map((section) => ({
    heading: cleanMarkdown(section.heading),
    body: cleanMarkdown(section.body),
  }));
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let index = haystack.indexOf(needle);
  while (index !== -1 && count < 8) {
    count += 1;
    index = haystack.indexOf(needle, index + needle.length);
  }
  return count;
}

function makeSnippet(body: string, query: string, tokens: string[]): string {
  const lower = body.toLowerCase();
  const phrase = query.toLowerCase();
  let index = lower.indexOf(phrase);
  if (index < 0) {
    for (const token of tokens) {
      index = lower.indexOf(token);
      if (index >= 0) break;
    }
  }
  if (index < 0) index = 0;
  const start = Math.max(0, index - 110);
  const end = Math.min(body.length, index + 230);
  return `${start > 0 ? "…" : ""}${body.slice(start, end).trim()}${end < body.length ? "…" : ""}`;
}

function searchGuideSections(
  markdown: string,
  query: string,
  limit: number,
): { heading: string; snippet: string; score: number }[] {
  const phrase = query.toLowerCase().replace(/\s+/g, " ").trim();
  const tokens = [...new Set(phrase.split(/\s+/).filter(Boolean))].slice(0, 10);
  if (!tokens.length) return [];

  const scored = splitGuideSections(markdown).map((section) => {
    const heading = section.heading.toLowerCase();
    const body = section.body.toLowerCase();
    let score = 0;

    if (heading.includes(phrase)) score += 12;
    else if (body.includes(phrase)) score += 7;

    for (const token of tokens) {
      if (heading.includes(token)) score += 3;
      score += Math.min(4, countOccurrences(body, token));
    }

    return {
      heading: section.heading,
      snippet: score > 0 ? makeSnippet(section.body, phrase, tokens) : "",
      score,
    };
  });

  return scored
    .filter((section) => section.score > 0 && section.snippet)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

async function loadGuideMarkdown(locale: Locale, signal?: AbortSignal): Promise<string> {
  const table = LOCALE_PATHS as Record<string, { home: string; code: string; guide: string }>;
  const path = `${table[locale]?.guide ?? "/how-it-works"}.md`;
  const cached = guideCache.get(path);
  if (cached) return cached;

  const response = await fetch(path, {
    headers: { Accept: "text/markdown, text/plain;q=0.9" },
    signal,
  });
  if (!response.ok) throw new Error(`Guide request failed with status ${response.status}`);
  const text = await response.text();
  guideCache.set(path, text);
  return text;
}

/* ---------------------------------- Tools ---------------------------------- */

const TOOLS: WebMcpTool[] = [
  {
    name: "navigate_site",
    title: "Navigate BeeWishes",
    description:
      "Go to a BeeWishes page in the current browser tab. Choose home, how_it_works, code, privacy, terms, or tree with a six-character treeId.",
    inputSchema: {
      type: "object",
      properties: {
        page: {
          type: "string",
          enum: ["home", "how_it_works", "code", "privacy", "terms", "tree"],
          description: "The BeeWishes page to open.",
        },
        treeId: {
          type: "string",
          pattern: "^[A-Za-z0-9]{6}$",
          description: "Six-character tree code. Required when page is tree.",
        },
      },
      required: ["page"],
      additionalProperties: false,
    },
    outputSchema: OUTPUT_SCHEMA,
    annotations: INTERACTIVE,
    async execute(input) {
      const page = typeof input?.page === "string" ? input.page.trim().toLowerCase() : "";
      const locale = currentLocale();
      let target = "";

      switch (page) {
        case "home":
          target = localizedPath(locale, "home");
          break;
        case "how_it_works":
          target = localizedPath(locale, "guide");
          break;
        case "code":
          target = localizedPath(locale, "code");
          break;
        case "privacy":
          target = "/privacy";
          break;
        case "terms":
          target = "/terms";
          break;
        case "tree": {
          const id = typeof input?.treeId === "string" ? normalizeTreeId(input.treeId) : "";
          if (!isValidTreeId(id)) {
            return { ok: false, error: "Pass a valid six-character treeId when page is tree." };
          }
          target = `/a/${id}`;
          break;
        }
        default:
          return { ok: false, error: "Unsupported page. Use home, how_it_works, code, privacy, terms or tree." };
      }

      window.history.pushState(null, "", target);
      window.dispatchEvent(new PopStateEvent("popstate"));
      return { ok: true, page, path: target, url: absoluteUrl(target) };
    },
  },
  {
    name: "search_help",
    title: "Search BeeWishes help",
    description:
      "Search the BeeWishes how-it-works guide for answers about creating a tree, sharing links, leaving gifts, access codes, and opening gifts on December 25.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          minLength: 1,
          maxLength: 200,
          description: "Words or a question to look up in the BeeWishes guide.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 10,
          default: 5,
          description: "Maximum number of sections to return.",
        },
      },
      required: ["query"],
      additionalProperties: false,
    },
    outputSchema: OUTPUT_SCHEMA,
    annotations: READ_ONLY,
    async execute(input, options) {
      const query = typeof input?.query === "string" ? input.query.trim().slice(0, 200) : "";
      if (!query) return { ok: false, error: "Provide a query to search the BeeWishes guide." };

      const limit = readLimit(input?.limit, 5, 10);
      const locale = currentLocale();
      const signal = options?.signal;

      try {
        let usedLocale = locale;
        let matches = searchGuideSections(await loadGuideMarkdown(locale, signal), query, limit);

        if (!matches.length && locale !== "en") {
          usedLocale = "en";
          matches = searchGuideSections(await loadGuideMarkdown("en", signal), query, limit);
        }

        return {
          ok: true,
          query,
          locale: usedLocale,
          count: matches.length,
          results: matches.map(({ heading, snippet }) => ({ heading, snippet })),
          guideUrl: absoluteUrl(localizedPath(usedLocale, "guide")),
        };
      } catch (error) {
        if (signal?.aborted) throw error;
        return { ok: false, error: "Could not load the BeeWishes guide right now." };
      }
    },
  },
  {
    name: "get_site_info",
    title: "Get BeeWishes site info",
    description:
      "Get an overview of BeeWishes, the current page, the active language, and links to the guide, code recovery page, privacy policy, and terms.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    outputSchema: OUTPUT_SCHEMA,
    annotations: READ_ONLY,
    async execute() {
      const locale = currentLocale();
      const route = parseRoute(window.location.pathname);
      return {
        ok: true,
        site: "BeeWishes",
        description:
          "BeeWishes is a free shared 3D Christmas tree. Create a tree, share one link, and let friends leave wrapped gifts and letters that open on December 25.",
        locale,
        currentPage: {
          path: `${window.location.pathname}${window.location.search}`,
          type: route.type,
          title: document.title,
        },
        links: {
          home: absoluteUrl(localizedPath(locale, "home")),
          howItWorks: absoluteUrl(localizedPath(locale, "guide")),
          findTreeCode: absoluteUrl(localizedPath(locale, "code")),
          privacy: absoluteUrl("/privacy"),
          terms: absoluteUrl("/terms"),
          llmsTxt: absoluteUrl("/llms.txt"),
          openApi: absoluteUrl("/openapi.json"),
          agentCard: absoluteUrl("/.well-known/agent-card.json"),
        },
      };
    },
  },
  {
    name: "get_tree_summary",
    title: "Get a BeeWishes tree summary",
    description:
      "Get a public summary of a BeeWishes tree by its six-character tree code, including the owner's name, unlock date, gift count, and whether it is unlocked. On a tree page the current tree is used when no treeId is given.",
    inputSchema: {
      type: "object",
      properties: {
        treeId: {
          type: "string",
          pattern: "^[A-Za-z0-9]{6}$",
          description: "Six-character tree code. Optional while viewing a tree page.",
        },
      },
      additionalProperties: false,
    },
    outputSchema: OUTPUT_SCHEMA,
    annotations: READ_ONLY,
    async execute(input) {
      let id = typeof input?.treeId === "string" ? normalizeTreeId(input.treeId) : "";
      if (!id) {
        const match = window.location.pathname.match(/^\/a\/([^/]+)/);
        if (match) {
          try {
            id = normalizeTreeId(decodeURIComponent(match[1]));
          } catch {
            id = normalizeTreeId(match[1]);
          }
        }
      }
      if (!id) return { ok: false, error: "Open a tree page or pass a six-character treeId." };
      if (!isValidTreeId(id)) return { ok: false, error: "That does not look like a valid six-character tree code." };

      try {
        const response = await getTree(id);
        const gifts = Array.isArray(response.gifts) ? response.gifts : [];
        return {
          ok: true,
          treeId: response.tree.id,
          ownerName: response.tree.ownerName,
          occasion: response.tree.occasion ?? "navidad",
          createdAt: response.tree.createdAt,
          unlockAt: response.tree.unlockAt,
          unlocked: response.unlocked,
          giftCount: gifts.length,
          openedCount: gifts.filter((gift) => Boolean(gift.opened)).length,
          pageUrl: absoluteUrl(`/a/${response.tree.id}`),
        };
      } catch (error) {
        const code = (error as { code?: string }).code ?? "";
        if (code === "not_found") return { ok: false, error: "No tree was found with that code." };
        return { ok: false, error: "Could not load that tree right now." };
      }
    },
  },
  {
    name: "list_saved_trees",
    title: "List saved BeeWishes trees",
    description:
      "List the BeeWishes trees saved in this browser. Returns tree codes, owner names, and whether an access code is saved locally, without revealing the access code.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
    outputSchema: OUTPUT_SCHEMA,
    annotations: READ_ONLY,
    async execute() {
      const trees = listMyTrees();
      return {
        ok: true,
        count: trees.length,
        trees: trees.map((tree) => ({
          treeId: tree.id,
          ownerName: tree.info?.name ?? null,
          savedAt: tree.info?.at ?? null,
          hasSavedAccessCode: Boolean(tree.key),
          pageUrl: absoluteUrl(`/a/${tree.id}`),
        })),
      };
    },
  },
  {
    name: "search_music",
    title: "Search BeeWishes music",
    description:
      "Search the BeeWishes background-music library by song title or artist. Returns matching tracks with their titles and artists.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          maxLength: 120,
          description: "Song title or artist to search for. Leave empty to list popular tracks.",
        },
        limit: {
          type: "integer",
          minimum: 1,
          maximum: 20,
          default: 10,
          description: "Maximum number of tracks to return.",
        },
      },
      additionalProperties: false,
    },
    outputSchema: OUTPUT_SCHEMA,
    annotations: READ_ONLY,
    async execute(input) {
      const query = typeof input?.query === "string" ? input.query.trim().slice(0, 120) : "";
      const limit = readLimit(input?.limit, 10, 20);
      const params: MusicListParams = { limit, offset: 0 };
      if (query) params.q = query;

      try {
        const response = await getMusicLibrary(params);
        return {
          ok: true,
          query,
          total: response.total,
          count: response.tracks.length,
          hasMore: response.hasMore,
          tracks: response.tracks.map((track) => ({
            id: track.id,
            title: track.title,
            artist: track.artist ?? null,
            durationSeconds: track.durationSeconds ?? null,
          })),
        };
      } catch {
        return { ok: false, error: "Could not load the music library right now." };
      }
    },
  },
];

/* ------------------------------- Registration ------------------------------- */

function tryRegister(register: RegisterTool, tool: unknown, signal: AbortSignal): boolean {
  try {
    const result = register(tool, { signal });
    if (result && typeof (result as PromiseLike<unknown>).then === "function") {
      Promise.resolve(result).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Register the BeeWishes WebMCP tools using whichever API the browser exposes:
 * 1. window.toolManager.registerTool (current A2A/WebMCP draft)
 * 2. document.modelContext.registerTool (current Chrome preview)
 * 3. navigator.modelContext.registerTool (early preview)
 *
 * Returns a cleanup function that aborts the AbortController and unregisters
 * every tool.
 */
export function registerWebMcpTools(): (() => void) | null {
  if (typeof window === "undefined" || typeof document === "undefined" || typeof navigator === "undefined") return null;

  const win = window as unknown as { toolManager?: ToolManagerLike };
  const doc = document as unknown as { modelContext?: ModelContextLike };
  const nav = navigator as unknown as { modelContext?: ModelContextLike };

  const manager = win.toolManager && typeof win.toolManager.registerTool === "function" ? win.toolManager : null;
  const docContext = doc.modelContext && typeof doc.modelContext.registerTool === "function" ? doc.modelContext : null;
  const navContext = nav.modelContext && typeof nav.modelContext.registerTool === "function" ? nav.modelContext : null;

  if (!manager && !docContext && !navContext) return null;

  const controller = new AbortController();
  const { signal } = controller;

  const registerFlat = (context: ModelContextLike): boolean => {
    const register = context.registerTool!.bind(context);
    let registered = false;
    for (const tool of TOOLS) {
      const flat = {
        name: tool.name,
        title: tool.title,
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: tool.annotations,
        execute: tool.execute,
      };
      registered = tryRegister(register, flat, signal) || registered;
    }
    return registered;
  };

  let registered = false;
  if (manager) {
    const register = manager.registerTool!.bind(manager);
    for (const tool of TOOLS) {
      const specTool = {
        name: tool.name,
        naturalLanguageProperties: {
          title: tool.title,
          description: tool.description,
          inputSchema: tool.inputSchema,
          outputSchema: tool.outputSchema,
          annotations: tool.annotations,
        },
        execute: tool.execute,
      };
      registered = tryRegister(register, specTool, signal) || registered;
    }
  } else if (docContext) {
    registered = registerFlat(docContext);
  } else if (navContext) {
    registered = registerFlat(navContext);
  }

  if (!registered) {
    // The preferred API rejected synchronously. Try the next available one.
    if (manager && docContext) registered = registerFlat(docContext);
    else if (manager && navContext) registered = registerFlat(navContext);
  }

  if (!registered) {
    controller.abort();
    return null;
  }
  return () => controller.abort();
}
