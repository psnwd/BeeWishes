import "server-only";

import { LOCALE_PATHS, fillTemplate, parseRoute } from "../../shared/seo.mjs";
import { getContentPage } from "~/lib/contentPages";
import { getTreeForSeo } from "./data";
import { SEO_DATA, getSiteUrl, markdownFor } from "./seo-data";

/**
 * Markdown representations of the public pages, used for "Markdown for Agents"
 * content negotiation (`Accept: text/markdown`). The output follows the
 * Cloudflare convention: optional YAML frontmatter (title / description /
 * image) followed by clean, formatting-free Markdown body.
 */

type MarkdownResult = { status: number; body: string; cacheSeconds: number };

function yamlValue(value: unknown): string {
  return JSON.stringify(String(value ?? ""));
}

function withFrontmatter(
  meta: { title?: string; description?: string; image?: string },
  body: string,
): string {
  const lines = ["---"];
  if (meta.title) lines.push(`title: ${yamlValue(meta.title)}`);
  if (meta.description) lines.push(`description: ${yamlValue(meta.description)}`);
  if (meta.image) lines.push(`image: ${yamlValue(meta.image)}`);
  lines.push("---", "");
  return `${lines.join("\n")}${body.replace(/^\n+/, "").trimEnd()}\n`;
}

function pathsFor(locale: string) {
  return (LOCALE_PATHS as Record<string, { home: string; code: string; guide: string }>)[locale] || LOCALE_PATHS.en;
}

function localeFor(value: unknown): string {
  return typeof value === "string" && (SEO_DATA.locales as Record<string, unknown>)[value] ? value : "en";
}

function localeContent(locale: string) {
  return (SEO_DATA.locales as Record<string, any>)[locale] || SEO_DATA.locales.en;
}

function ogImageUrl(locale: string): string {
  const base = getSiteUrl();
  const path = SEO_DATA.site.ogImage?.[locale] || SEO_DATA.site.ogImage?.en || "/og-image.png";
  return `${base}${path}`;
}

function homeDocument(locale: string): string {
  const L = localeContent(locale);
  const h = L.home;
  const base = getSiteUrl();
  const paths = pathsFor(locale);
  const out: string[] = [];
  out.push(`# ${h.h1a} ${h.h1b}`, "");
  out.push(h.lede, "");
  const facts = (h.facts || []) as { value: string; label: string }[];
  if (facts.length) {
    for (const fact of facts) out.push(`- **${fact.value}** — ${fact.label}`);
    out.push("");
  }
  out.push(`## ${h.howItWorks}`, "");
  if (h.noscript) out.push(h.noscript, "");
  out.push(`- [${h.howItWorks}](${base}${paths.guide})`);
  out.push(`- [${L.topbar?.code || h.enterCode}](${base}${paths.code})`);
  if (h.support) out.push(`- [${h.support}](${SEO_DATA.site.kofi})`);
  out.push("", `Canonical: ${base}${paths.home}`, "");
  return withFrontmatter({ title: h.title, description: h.description, image: ogImageUrl(locale) }, out.join("\n"));
}

function codeDocument(locale: string): string {
  const L = localeContent(locale);
  const c = L.code;
  const base = getSiteUrl();
  const paths = pathsFor(locale);
  const out: string[] = [];
  out.push(`# ${c.h1}`, "", c.lede, "");
  out.push(`## ${c.caption}`, "");
  for (const card of (c.cards || []) as { h: string; p: string }[]) {
    out.push(`### ${card.h}`, "", card.p, "");
  }
  out.push(`## ${c.lookup.h}`, "", c.lookup.p, "", `- [${c.lookup.cta}](${base}${paths.home})`, "");
  out.push(`## ${c.howTitle}`, "", c.howBody, "", `- [${c.footer.guide}](${base}${paths.guide})`, "");
  out.push(`Canonical: ${base}${paths.code}`, "");
  return withFrontmatter({ title: c.title, description: c.description, image: ogImageUrl(locale) }, out.join("\n"));
}

function guideDocument(locale: string): string {
  const L = localeContent(locale);
  const g = L.guide;
  return withFrontmatter(
    { title: g.title, description: g.description, image: ogImageUrl(locale) },
    markdownFor(locale),
  );
}

async function treeDocument(id: string): Promise<string | null> {
  const tree = await getTreeForSeo(id);
  if (!tree) return null;
  const locale = localeFor(tree.lang);
  const L = localeContent(locale);
  const t = L.tree;
  const base = getSiteUrl();
  const paths = pathsFor(locale);
  const vars = { name: tree.ownerName };
  const title = fillTemplate(t.title, vars);
  const description = fillTemplate(t.description, vars);
  const giftCount = tree.gifts?.length || 0;
  const unlocked = Date.now() >= Date.parse(tree.unlockAt);
  const madeOn = fillTemplate(t.madeOn, { date: String(tree.createdAt).slice(0, 10) });
  const giftLine = giftCount === 1 ? t.giftsOne : fillTemplate(t.giftsMany, { n: giftCount });
  const out = [
    `# ${fillTemplate(t.h1, vars)}`,
    "",
    description,
    "",
    `- ${madeOn}`,
    `- ${giftLine}`,
    `- ${unlocked ? t.openedNote : t.waitNote}`,
    "",
    `- [${t.makeOwn}](${base}${paths.home})`,
    `- [${t.leaveGift ? fillTemplate(t.leaveGift, vars) : t.makeOwn}](${base}/a/${encodeURIComponent(tree.id)})`,
    "",
    `Canonical: ${base}/a/${encodeURIComponent(tree.id)}`,
    "",
  ];
  return withFrontmatter(
    { title, description, image: `${base}/og/${encodeURIComponent(tree.id)}.png` },
    out.join("\n"),
  );
}

function contentPageDocument(slug: string): string | null {
  const page = getContentPage(slug);
  if (!page) return null;
  const base = getSiteUrl();
  const out: string[] = [];
  out.push(`# ${page.h1}`, "", `> ${page.lede}`, "", page.summary, "");
  for (const section of page.sections) {
    out.push(`## ${section.heading}`, "");
    for (const paragraph of section.paragraphs || []) out.push(paragraph, "");
    if (section.steps) {
      section.steps.forEach((step, i) => out.push(`${i + 1}. **${step.title}** ${step.text}`));
      out.push("");
    }
    if (section.list) {
      for (const item of section.list) out.push(`- ${item}`);
      out.push("");
    }
    if (section.table) {
      const headers = section.table.headers || [];
      out.push(`| ${headers.join(" | ")} |`);
      out.push(`| ${headers.map(() => "---").join(" | ")} |`);
      for (const row of section.table.rows || []) out.push(`| ${row.join(" | ")} |`);
      out.push("");
    }
    if (section.callout) out.push(`> **Note:** ${section.callout}`, "");
    if (section.links) {
      for (const link of section.links) out.push(`- [${link.label}](${base}${link.href})`);
      out.push("");
    }
  }
  if (page.faqs.length) {
    out.push("## Frequently asked questions", "");
    for (const faq of page.faqs) out.push(`### ${faq.q}`, "", faq.a, "");
  }
  out.push("## Ready to fill a tree?", "");
  out.push(
    "Create a free BeeWishes tree, share one link and let friends and family leave wrapped Christmas wishes that open on December 25.",
    "",
  );
  out.push(`- [Make a free tree](${base}/)`);
  out.push(`- [How BeeWishes works](${base}/how-it-works)`, "");
  out.push(`Canonical: ${base}${page.path}`, "");
  return withFrontmatter(
    { title: page.title, description: page.description, image: ogImageUrl("en") },
    out.join("\n"),
  );
}

function notFoundDocument(kind: "page" | "tree"): MarkdownResult {
  const L = SEO_DATA.locales.en;
  const nf = L.notFound;
  const base = getSiteUrl();
  const paths = pathsFor("en");
  const title = kind === "tree" ? nf.treeMetaTitle || nf.treeTitle : nf.title;
  const text = kind === "tree" ? nf.treeBody : nf.body;
  const cta = kind === "tree" ? nf.treeCta : nf.cta;
  const body = [
    `# ${kind === "tree" ? nf.treeTitle : nf.title}`,
    "",
    text,
    "",
    `- [${cta}](${base}${paths.home})`,
    `- [${nf.guideCta}](${base}${paths.guide})`,
    "",
  ].join("\n");
  return {
    status: 404,
    cacheSeconds: 0,
    body: withFrontmatter({ title, description: text }, body),
  };
}

/** Build the Markdown response for a public page path (same URL as the HTML page). */
export async function markdownForPath(pathname: string): Promise<MarkdownResult> {
  const route = parseRoute(pathname) as any;
  if (route.type === "home") {
    return { status: 200, cacheSeconds: 300, body: homeDocument(localeFor(route.locale)) };
  }
  if (route.type === "pattern") {
    return { status: 200, cacheSeconds: 300, body: homeDocument("en") };
  }
  if (route.type === "guide") {
    return { status: 200, cacheSeconds: 600, body: guideDocument(localeFor(route.locale)) };
  }
  if (route.type === "code") {
    return { status: 200, cacheSeconds: 300, body: codeDocument(localeFor(route.locale)) };
  }
  if (route.type === "tree") {
    const id = String(route.id || "").toLowerCase();
    const body = await treeDocument(id);
    if (!body) return notFoundDocument("tree");
    return { status: 200, cacheSeconds: 60, body };
  }
  if (route.type === "article") {
    const body = contentPageDocument(String(route.slug || ""));
    if (!body) return notFoundDocument("page");
    return { status: 200, cacheSeconds: 600, body };
  }
  return notFoundDocument("page");
}
