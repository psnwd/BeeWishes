/**
 * Shared SEO logic for BeeWishes — imported by the Express server (server/seo.mjs)
 * and by the React client (src/lib/seo.ts). Pure functions only: no Node or DOM
 * globals, so both runtimes can use the exact same routes, copy and JSON-LD.
 */

export const LOCALES = ['en', 'es', 'pt', 'fr', 'de', 'it', 'ja', 'zh', 'ko', 'hi', 'ru', 'tr', 'vi', 'id'];

export const PRODUCT_DESCRIPTION =
  'BeeWishes is a free, browser-based Christmas social gifting application that lets people create customizable 3D Christmas trees, invite friends to leave wrapped gifts and personal messages, and open those messages on Christmas Day.';

/** Editorial GEO content pages (English). Paths are static routes in src/app/<slug>. */
export const CONTENT_PAGES_META = [
  {
    slug: 'christmas-wishes',
    path: '/christmas-wishes',
    title: 'Christmas Wishes Website | BeeWishes',
    description:
      'See how a Christmas wishes website works: friends leave wrapped Christmas messages that stay locked until December 25, when the tree owner opens them.',
  },
  {
    slug: 'virtual-christmas-tree',
    path: '/virtual-christmas-tree',
    title: 'Virtual Christmas Tree | BeeWishes',
    description:
      'Create a free virtual Christmas tree in your browser, decorate it in 3D, share one link and let friends add wrapped gifts that open on Christmas Day.',
  },
  {
    slug: 'anonymous-christmas-messages',
    path: '/anonymous-christmas-messages',
    title: 'Anonymous Christmas Messages | BeeWishes',
    description:
      'Send anonymous Christmas messages through a shared BeeWishes tree. Learn how unsigned gifts work, what the owner sees and how to write kind wishes.',
  },
  {
    slug: 'digital-christmas-gifts',
    path: '/digital-christmas-gifts',
    title: 'Digital Christmas Gifts and Virtual Gift Exchanges | BeeWishes',
    description:
      'A practical guide to digital Christmas gifts and virtual gift exchanges: how to organize one with BeeWishes, what to send and how opening day works.',
  },
  {
    slug: 'christmas-wishes-for-friends',
    path: '/christmas-wishes-for-friends',
    title: 'Christmas Wishes for Friends: Ideas and Messages | BeeWishes',
    description:
      'Christmas wishes for friends: short, funny and heartfelt message ideas plus how to leave them on a shared BeeWishes tree to open on December 25.',
  },
  {
    slug: 'christmas-wishes-for-family',
    path: '/christmas-wishes-for-family',
    title: 'Christmas Wishes for Family: Ideas and Messages | BeeWishes',
    description:
      'Christmas wishes for family: message ideas for parents, siblings, grandparents and kids, plus how to collect them on a shared virtual Christmas tree.',
  },
];

export const CONTENT_PAGE_PATHS = CONTENT_PAGES_META.map((page) => page.path);
export function contentPageMeta(slug) {
  return CONTENT_PAGES_META.find((page) => page.slug === slug) || null;
}

export const HTML_LANG = {
  en: 'en',
  es: 'es',
  pt: 'pt-BR',
  fr: 'fr',
  de: 'de',
  it: 'it',
  ja: 'ja',
  zh: 'zh-CN',
  ko: 'ko',
  hi: 'hi',
  ru: 'ru',
  tr: 'tr',
  vi: 'vi',
  id: 'id',
};
export const OG_LOCALE = {
  en: 'en_US',
  es: 'es_ES',
  pt: 'pt_BR',
  fr: 'fr_FR',
  de: 'de_DE',
  it: 'it_IT',
  ja: 'ja_JP',
  zh: 'zh_CN',
  ko: 'ko_KR',
  hi: 'hi_IN',
  ru: 'ru_RU',
  tr: 'tr_TR',
  vi: 'vi_VN',
  id: 'id_ID',
};

/** Canonical, indexable path for each localized content page. */
export const LOCALE_PATHS = {
  en: { home: '/', code: '/code', guide: '/how-it-works' },
  es: { home: '/es', code: '/es/codigo', guide: '/es/como-funciona' },
  pt: { home: '/pt', code: '/pt/codigo', guide: '/pt/como-funciona' },
  fr: { home: '/fr', code: '/fr/code', guide: '/fr/comment-ca-marche' },
  de: { home: '/de', code: '/de/code', guide: '/de/so-funktioniert-es' },
  it: { home: '/it', code: '/it/code', guide: '/it/how-it-works' },
  ja: { home: '/ja', code: '/ja/code', guide: '/ja/how-it-works' },
  zh: { home: '/zh', code: '/zh/code', guide: '/zh/how-it-works' },
  ko: { home: '/ko', code: '/ko/code', guide: '/ko/how-it-works' },
  hi: { home: '/hi', code: '/hi/code', guide: '/hi/how-it-works' },
  ru: { home: '/ru', code: '/ru/code', guide: '/ru/how-it-works' },
  tr: { home: '/tr', code: '/tr/code', guide: '/tr/how-it-works' },
  vi: { home: '/vi', code: '/vi/code', guide: '/vi/how-it-works' },
  id: { home: '/id', code: '/id/code', guide: '/id/how-it-works' },
};

const REDIRECTS = {
  '/index.html': '/',
  '/guide': '/how-it-works',
  '/codigo': '/es/codigo',
  '/es/code': '/es/codigo',
  '/pt/code': '/pt/codigo',
  '/es/how-it-works': '/es/como-funciona',
  '/pt/how-it-works': '/pt/como-funciona',
  '/es/guide': '/es/como-funciona',
  '/pt/guide': '/pt/como-funciona',
  '/fr/codigo': '/fr/code',
  '/fr/guide': '/fr/comment-ca-marche',
  '/fr/how-it-works': '/fr/comment-ca-marche',
  '/fr/como-funciona': '/fr/comment-ca-marche',
  '/de/codigo': '/de/code',
  '/de/guide': '/de/so-funktioniert-es',
  '/de/how-it-works': '/de/so-funktioniert-es',
  '/de/como-funciona': '/de/so-funktioniert-es',
};

const CONTENT_ROUTES = {
  '/': { type: 'home', locale: 'en' },
  '/es': { type: 'home', locale: 'es' },
  '/pt': { type: 'home', locale: 'pt' },
  '/fr': { type: 'home', locale: 'fr' },
  '/de': { type: 'home', locale: 'de' },
  '/code': { type: 'code', locale: 'en' },
  '/es/codigo': { type: 'code', locale: 'es' },
  '/pt/codigo': { type: 'code', locale: 'pt' },
  '/fr/code': { type: 'code', locale: 'fr' },
  '/de/code': { type: 'code', locale: 'de' },
  '/how-it-works': { type: 'guide', locale: 'en' },
  '/es/como-funciona': { type: 'guide', locale: 'es' },
  '/pt/como-funciona': { type: 'guide', locale: 'pt' },
  '/fr/comment-ca-marche': { type: 'guide', locale: 'fr' },
  '/de/so-funktioniert-es': { type: 'guide', locale: 'de' },
  '/how-it-works.md': { type: 'markdown', locale: 'en' },
  '/es/como-funciona.md': { type: 'markdown', locale: 'es' },
  '/pt/como-funciona.md': { type: 'markdown', locale: 'pt' },
  '/fr/comment-ca-marche.md': { type: 'markdown', locale: 'fr' },
  '/de/so-funktioniert-es.md': { type: 'markdown', locale: 'de' },
  '/it': { type: 'home', locale: 'it' },
  '/it/code': { type: 'code', locale: 'it' },
  '/it/how-it-works': { type: 'guide', locale: 'it' },
  '/it/how-it-works.md': { type: 'markdown', locale: 'it' },
  '/ja': { type: 'home', locale: 'ja' },
  '/ja/code': { type: 'code', locale: 'ja' },
  '/ja/how-it-works': { type: 'guide', locale: 'ja' },
  '/ja/how-it-works.md': { type: 'markdown', locale: 'ja' },
  '/zh': { type: 'home', locale: 'zh' },
  '/zh/code': { type: 'code', locale: 'zh' },
  '/zh/how-it-works': { type: 'guide', locale: 'zh' },
  '/zh/how-it-works.md': { type: 'markdown', locale: 'zh' },
  '/ko': { type: 'home', locale: 'ko' },
  '/ko/code': { type: 'code', locale: 'ko' },
  '/ko/how-it-works': { type: 'guide', locale: 'ko' },
  '/ko/how-it-works.md': { type: 'markdown', locale: 'ko' },
  '/hi': { type: 'home', locale: 'hi' },
  '/hi/code': { type: 'code', locale: 'hi' },
  '/hi/how-it-works': { type: 'guide', locale: 'hi' },
  '/hi/how-it-works.md': { type: 'markdown', locale: 'hi' },
  '/ru': { type: 'home', locale: 'ru' },
  '/ru/code': { type: 'code', locale: 'ru' },
  '/ru/how-it-works': { type: 'guide', locale: 'ru' },
  '/ru/how-it-works.md': { type: 'markdown', locale: 'ru' },
  '/tr': { type: 'home', locale: 'tr' },
  '/tr/code': { type: 'code', locale: 'tr' },
  '/tr/how-it-works': { type: 'guide', locale: 'tr' },
  '/tr/how-it-works.md': { type: 'markdown', locale: 'tr' },
  '/vi': { type: 'home', locale: 'vi' },
  '/vi/code': { type: 'code', locale: 'vi' },
  '/vi/how-it-works': { type: 'guide', locale: 'vi' },
  '/vi/how-it-works.md': { type: 'markdown', locale: 'vi' },
  '/id': { type: 'home', locale: 'id' },
  '/id/code': { type: 'code', locale: 'id' },
  '/id/how-it-works': { type: 'guide', locale: 'id' },
  '/id/how-it-works.md': { type: 'markdown', locale: 'id' },
  '/christmas-wishes': { type: 'article', locale: 'en', slug: 'christmas-wishes' },
  '/virtual-christmas-tree': { type: 'article', locale: 'en', slug: 'virtual-christmas-tree' },
  '/anonymous-christmas-messages': { type: 'article', locale: 'en', slug: 'anonymous-christmas-messages' },
  '/digital-christmas-gifts': { type: 'article', locale: 'en', slug: 'digital-christmas-gifts' },
  '/christmas-wishes-for-friends': { type: 'article', locale: 'en', slug: 'christmas-wishes-for-friends' },
  '/christmas-wishes-for-family': { type: 'article', locale: 'en', slug: 'christmas-wishes-for-family' },
};

function decodeSegment(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Parse a pathname into a route descriptor.
 * Types: home | code | guide | tree | markdown | redirect | notfound.
 */
export function parseRoute(pathname) {
  let path = typeof pathname === 'string' && pathname ? pathname : '/';
  if (!path.startsWith('/')) path = `/${path}`;
  if (path.length > 1) path = path.replace(/\/+$/, '') || '/';

  if (CONTENT_ROUTES[path]) return { ...CONTENT_ROUTES[path] };
  if (REDIRECTS[path]) return { type: 'redirect', to: REDIRECTS[path] };

  let m = path.match(/^\/a\/([^/]+)$/);
  if (m) return { type: 'tree', locale: null, id: decodeSegment(m[1]) };
  m = path.match(/^\/t\/([^/]+)$/);
  if (m) return { type: 'redirect', to: `/a/${m[1]}`, keepQuery: true };
  // Shareable tree-look links: /p/<pattern token> — 7 chars, an optional 8th
  // pet character, and an optional 9th rotation-speed character
  // (see src/lib/patternCode.ts).
  m = path.match(/^\/p\/([A-Za-z0-9_-]{7,9})$/);
  if (m) return { type: 'pattern', locale: null, token: m[1] };

  return { type: 'notfound' };
}

/** Locale implied by a localized content URL, or null for tree/pattern pages and unknown paths. */
export function localeFromPath(pathname) {
  const route = parseRoute(pathname);
  return route.locale ?? null;
}

/** Path for a content page in a given locale. */
export function localizedPath(locale, page) {
  const table = LOCALE_PATHS[locale] || LOCALE_PATHS.en;
  return table[page] ?? table.home;
}

/** Replace {token} placeholders in a localized template string. */
export function fillTemplate(template, vars = {}) {
  return String(template ?? '').replace(/\{(\w+)\}/g, (match, key) =>
    vars[key] !== undefined && vars[key] !== null ? String(vars[key]) : match,
  );
}

/** hreflang alternate set for a localized content page (includes self + x-default). */
export function alternatesFor(siteUrl, page) {
  const base = siteUrl.replace(/\/+$/, '');
  const list = LOCALES.map((locale) => ({
    hreflang: HTML_LANG[locale],
    href: `${base}${LOCALE_PATHS[locale][page]}`,
  }));
  list.push({ hreflang: 'x-default', href: `${base}${LOCALE_PATHS.en[page]}` });
  return list;
}

/* --------------------------------- Escaping -------------------------------- */

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function escapeXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/** JSON safe to embed inside a <script> element. */
export function jsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/* --------------------------------- JSON-LD --------------------------------- */

function orgNode(siteUrl, data) {
  return {
    '@type': 'Organization',
    '@id': `${siteUrl}/#organization`,
    name: data.site.name,
    description: data.site.description || PRODUCT_DESCRIPTION,
    url: `${siteUrl}/`,
    logo: {
      '@type': 'ImageObject',
      '@id': `${siteUrl}/#logo`,
      url: `${siteUrl}/icon-512.png`,
      contentUrl: `${siteUrl}/icon-512.png`,
      width: 512,
      height: 512,
      caption: data.site.name,
    },
    email: data.site.email || 'contact@beewishes.app',
    founder: { '@type': 'Person', '@id': `${siteUrl}/#author`, name: data.site.author },
    contactPoint: {
      '@type': 'ContactPoint',
      email: data.site.email || 'contact@beewishes.app',
      contactType: 'customer support',
      availableLanguage: LOCALES.map((l) => HTML_LANG[l]),
    },
    sameAs: data.site.sameAs || [data.site.kofi, data.site.github].filter(Boolean),
  };
}

function websiteNode(siteUrl, data) {
  return {
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    url: `${siteUrl}/`,
    name: data.site.name,
    description: data.site.description || PRODUCT_DESCRIPTION,
    inLanguage: LOCALES.map((l) => HTML_LANG[l]),
    publisher: { '@id': `${siteUrl}/#organization` },
  };
}

function webAppNode(siteUrl, data) {
  return {
    '@type': 'SoftwareApplication',
    '@id': `${siteUrl}/#app`,
    name: data.site.name,
    url: `${siteUrl}/`,
    description: data.site.description || PRODUCT_DESCRIPTION,
    applicationCategory: data.site.applicationCategory || 'SocialNetworkingApplication',
    applicationSubCategory: 'Christmas social gifting',
    operatingSystem: 'Web browser',
    browserRequirements: 'Requires JavaScript. Requires HTML5.',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    inLanguage: LOCALES.map((l) => HTML_LANG[l]),
    featureList: data.site.featureList,
    publisher: { '@id': `${siteUrl}/#organization` },
    image: `${siteUrl}${data.site.ogImage.en}`,
    sameAs: data.site.sameAs || [data.site.kofi, data.site.github].filter(Boolean),
    dateModified: data.site.updatedISO,
    softwareVersion: '1.0',
  };
}

function faqNode(id, faqs) {
  return {
    '@type': 'FAQPage',
    '@id': id,
    mainEntity: (faqs || []).map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

function imageNode(siteUrl, data, locale, pageUrl) {
  return {
    '@type': 'ImageObject',
    '@id': `${pageUrl}#primaryimage`,
    url: `${siteUrl}${data.site.ogImage[locale] || data.site.ogImage.en}`,
    contentUrl: `${siteUrl}${data.site.ogImage[locale] || data.site.ogImage.en}`,
    width: 1200,
    height: 630,
    caption: data.site.ogImageAlt[locale] || data.site.ogImageAlt.en,
  };
}

function breadcrumbNode(pageUrl, items) {
  return {
    '@type': 'BreadcrumbList',
    '@id': `${pageUrl}#breadcrumb`,
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: item.url,
    })),
  };
}

export function jsonLdHome({ siteUrl, locale, data }) {
  const L = data.locales[locale] || data.locales.en;
  const pageUrl = `${siteUrl}${LOCALE_PATHS[locale].home}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      orgNode(siteUrl, data),
      websiteNode(siteUrl, data),
      webAppNode(siteUrl, data),
      imageNode(siteUrl, data, locale, pageUrl),
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: L.home.title,
        description: L.home.description,
        inLanguage: L.htmlLang,
        isPartOf: { '@id': `${siteUrl}/#website` },
        about: { '@id': `${siteUrl}/#app` },
        primaryImageOfPage: { '@id': `${pageUrl}#primaryimage` },
        dateModified: data.site.updatedISO,
        publisher: { '@id': `${siteUrl}/#organization` },
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['.hero-title', '.hero-lede'] },
      },
    ],
  };
}

export function jsonLdGuide({ siteUrl, locale, data }) {
  const L = data.locales[locale] || data.locales.en;
  const g = L.guide;
  const pageUrl = `${siteUrl}${LOCALE_PATHS[locale].guide}`;
  const homeUrl = `${siteUrl}${LOCALE_PATHS[locale].home}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      orgNode(siteUrl, data),
      websiteNode(siteUrl, data),
      imageNode(siteUrl, data, locale, pageUrl),
      {
        '@type': 'Article',
        '@id': `${pageUrl}#article`,
        headline: g.h1,
        description: g.description,
        inLanguage: L.htmlLang,
        datePublished: g.updatedISO,
        dateModified: g.updatedISO,
        author: { '@id': `${siteUrl}/#author` },
        publisher: { '@id': `${siteUrl}/#organization` },
        image: { '@id': `${pageUrl}#primaryimage` },
        mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
        about: { '@id': `${siteUrl}/#app` },
        isPartOf: { '@id': `${siteUrl}/#website` },
        wordCount: String(g.intro || '').split(/\s+/).length + (g.sections || []).reduce((n, s) => n + JSON.stringify(s).split(/\s+/).length, 0) + (g.faqs || []).reduce((n, f) => n + `${f.q} ${f.a}`.split(/\s+/).length, 0),
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.guide-answer'] },
      },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: g.title,
        description: g.description,
        inLanguage: L.htmlLang,
        isPartOf: { '@id': `${siteUrl}/#website` },
        about: { '@id': `${siteUrl}/#app` },
        primaryImageOfPage: { '@id': `${pageUrl}#primaryimage` },
        mainEntity: { '@id': `${pageUrl}#article` },
        datePublished: g.updatedISO,
        dateModified: g.updatedISO,
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      ...(g.faqs?.length ? [faqNode(`${pageUrl}#faq`, g.faqs)] : []),
      breadcrumbNode(pageUrl, [
        { name: data.site.name, url: homeUrl },
        { name: L.topbar.guide, url: pageUrl },
      ]),
    ],
  };
}

export function jsonLdContentPage({ siteUrl, page, data }) {
  const pageUrl = `${siteUrl}${page.path}`;
  const homeUrl = `${siteUrl}/`;
  const wordCount =
    String(page.summary || '').split(/\s+/).length +
    (page.sections || []).reduce((n, section) => n + JSON.stringify(section).split(/\s+/).length, 0) +
    (page.faqs || []).reduce((n, faq) => n + `${faq.q} ${faq.a}`.split(/\s+/).length, 0);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      orgNode(siteUrl, data),
      websiteNode(siteUrl, data),
      imageNode(siteUrl, data, 'en', pageUrl),
      {
        '@type': 'Article',
        '@id': `${pageUrl}#article`,
        headline: page.h1,
        description: page.description,
        inLanguage: 'en',
        datePublished: page.updatedISO || data.site.updatedISO,
        dateModified: page.updatedISO || data.site.updatedISO,
        author: { '@id': `${siteUrl}/#author` },
        publisher: { '@id': `${siteUrl}/#organization` },
        image: { '@id': `${pageUrl}#primaryimage` },
        mainEntityOfPage: { '@id': `${pageUrl}#webpage` },
        about: { '@id': `${siteUrl}/#app` },
        isPartOf: { '@id': `${siteUrl}/#website` },
        wordCount,
        speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1', '.guide-answer'] },
      },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: page.title,
        description: page.description,
        inLanguage: 'en',
        isPartOf: { '@id': `${siteUrl}/#website` },
        about: { '@id': `${siteUrl}/#app` },
        primaryImageOfPage: { '@id': `${pageUrl}#primaryimage` },
        mainEntity: { '@id': `${pageUrl}#article` },
        datePublished: page.updatedISO || data.site.updatedISO,
        dateModified: page.updatedISO || data.site.updatedISO,
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      ...(page.faqs?.length ? [faqNode(`${pageUrl}#faq`, page.faqs)] : []),
      breadcrumbNode(pageUrl, [
        { name: data.site.name, url: homeUrl },
        { name: page.h1, url: pageUrl },
      ]),
    ],
  };
}

export function jsonLdCode({ siteUrl, locale, data }) {
  const L = data.locales[locale] || data.locales.en;
  const c = L.code;
  const pageUrl = `${siteUrl}${LOCALE_PATHS[locale].code}`;
  const homeUrl = `${siteUrl}${LOCALE_PATHS[locale].home}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      orgNode(siteUrl, data),
      websiteNode(siteUrl, data),
      imageNode(siteUrl, data, locale, pageUrl),
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: c.title,
        description: c.description,
        inLanguage: L.htmlLang,
        isPartOf: { '@id': `${siteUrl}/#website` },
        about: { '@id': `${siteUrl}/#app` },
        primaryImageOfPage: { '@id': `${pageUrl}#primaryimage` },
        dateModified: data.site.updatedISO,
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      breadcrumbNode(pageUrl, [
        { name: data.site.name, url: homeUrl },
        { name: c.eyebrow, url: pageUrl },
      ]),
    ],
  };
}

export function jsonLdTree({ siteUrl, locale, data, tree, lastmod }) {
  const loc = data.locales[locale] ? locale : 'en';
  const L = data.locales[loc];
  const t = L.tree;
  const pageUrl = `${siteUrl}/a/${encodeURIComponent(tree.id)}`;
  const homeUrl = `${siteUrl}${LOCALE_PATHS[loc].home}`;
  const vars = { name: tree.ownerName };
  const title = fillTemplate(t.title, vars);
  const description = fillTemplate(t.description, vars);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      orgNode(siteUrl, data),
      websiteNode(siteUrl, data),
      {
        '@type': 'ImageObject',
        '@id': `${pageUrl}#primaryimage`,
        url: `${siteUrl}/og/${encodeURIComponent(tree.id)}.png`,
        contentUrl: `${siteUrl}/og/${encodeURIComponent(tree.id)}.png`,
        width: 1200,
        height: 630,
        caption: title,
      },
      {
        '@type': 'WebPage',
        '@id': `${pageUrl}#webpage`,
        url: pageUrl,
        name: title,
        description,
        inLanguage: L.htmlLang,
        isPartOf: { '@id': `${siteUrl}/#website` },
        about: { '@id': `${siteUrl}/#app` },
        primaryImageOfPage: { '@id': `${pageUrl}#primaryimage` },
        datePublished: tree.createdAt,
        dateModified: lastmod || tree.createdAt,
        publisher: { '@id': `${siteUrl}/#organization` },
        breadcrumb: { '@id': `${pageUrl}#breadcrumb` },
      },
      breadcrumbNode(pageUrl, [
        { name: data.site.name, url: homeUrl },
        { name: fillTemplate(t.h1, vars), url: pageUrl },
      ]),
    ],
  };
}

/* ----------------------------- robots / sitemap ----------------------------- */

export function robotsTxt({ siteUrl, aiTrain = true }) {
  const base = siteUrl.replace(/\/+$/, '');
  const signal = `search=yes, ai-input=yes, ai-train=${aiTrain ? 'yes' : 'no'}`;
  return [
    '# BeeWishes - robots.txt',
    '',
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /*?k=',
    'Disallow: /*&k=',
    'Disallow: /index.html',
    '',
    `Content-Signal: ${signal}`,
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n');
}

export function securityTxt({ siteUrl, now = new Date() }) {
  const base = siteUrl.replace(/\/+$/, '');
  const expires = new Date(now.getTime() + 180 * 24 * 60 * 60 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  return [
    '# Security policy for BeeWishes',
    '# Report vulnerabilities privately. Do not open a public issue for security problems.',
    'Contact: mailto:contact@beewishes.app',
    'Contact: https://github.com/psnwd/BeeWishes/security/advisories/new',
    `Expires: ${expires}`,
    'Preferred-Languages: en',
    `Canonical: ${base}/.well-known/security.txt`,
    'Policy: https://github.com/psnwd/BeeWishes/security/policy',
    '',
  ].join('\n');
}

export function sitemapXml({ siteUrl, data }) {
  const base = siteUrl.replace(/\/+$/, '');
  const urls = [];
  for (const page of ['home', 'guide']) {
    const alternates = alternatesFor(base, page)
      .map((a) => `    <xhtml:link rel="alternate" hreflang="${a.hreflang}" href="${escapeXml(a.href)}" />`)
      .join('\n');
    for (const locale of LOCALES) {
      const loc = `${base}${LOCALE_PATHS[locale][page]}`;
      const lastmod = page === 'guide' ? data.locales[locale]?.guide?.updatedISO : null;
      const lastmodTag = lastmod ? `\n    <lastmod>${escapeXml(lastmod)}</lastmod>` : '';
      urls.push(
        `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmodTag}\n${alternates}\n  </url>`,
      );
    }
  }
  for (const path of ['/privacy', '/terms', ...CONTENT_PAGE_PATHS]) {
    urls.push(`  <url>\n    <loc>${escapeXml(base + path)}</loc>\n  </url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}

/* ------------------------------ llms.txt / md ------------------------------ */

export function llmsTxt({ siteUrl, data }) {
  const base = siteUrl.replace(/\/+$/, '');
  const en = data.locales.en;
  const es = data.locales.es;
  const pt = data.locales.pt;
  const description = data.site.description || PRODUCT_DESCRIPTION;
  return [
    `# ${data.site.name}`,
    '',
    `> ${description}`,
    '',
    '## Product',
    '',
    `- Website: ${base}/`,
    `- How it works: ${base}/how-it-works`,
    `- How it works (Markdown): ${base}/how-it-works.md`,
    `- Recover a tree or access code: ${base}/code`,
    '- Category: Christmas social gifting web application',
    '- Pricing: Free',
    '- Account required: No',
    '- Platform: Web browser (JavaScript required for the interactive 3D tree)',
    `- Last updated: ${data.site.updatedISO}`,
    '',
    '## Features',
    '',
    '- Customizable 3D Christmas trees (shapes, foliage colours, lights, ornaments, garlands, toppers, floors and pets)',
    '- Wrapped virtual gifts with personal Christmas letters',
    '- Signed or anonymous wishes',
    '- Christmas Day gift unlocking (midnight on December 25 in the tree maker\'s time zone)',
    '- Shareable tree links, story cards and QR cards',
    '- Private message archive for opened letters and optional thank-you notes',
    '- Optional background music chosen by the tree maker',
    '- 14 interface and guide languages',
    '',
    '## Important Limits',
    '',
    '- Maximum 48 gifts per tree',
    '- Maximum 400 characters per message',
    '- Gifts unlock on December 25 (midnight in the tree maker\'s time zone)',
    '- Guests only see wrapped boxes; only the tree owner can read messages after unlock',
    '- Gifts can be deleted by the sender within 24 hours from the same browser',
    '- Tree code: 6 characters, public; access code: 8 characters, secret',
    '- No accounts, no ads and no analytics trackers',
    '',
    '## Audience',
    '',
    'Friends, couples, families, schools and teams.',
    '',
    '## Languages',
    '',
    'English, Spanish, Portuguese, French, German, Italian, Japanese, Chinese, Korean, Hindi, Russian, Turkish, Vietnamese and Indonesian.',
    '',
    '## Key answers',
    '',
    ...(data.locales.en.guide?.faqs || []).map((f) => `- **${f.q}** ${f.a}`),
    '',
    '## Christmas guides',
    '',
    ...CONTENT_PAGES_META.map((page) => `- [${page.title.replace(/ \| BeeWishes$/, '')}](${base}${page.path}): ${page.description}`),
    '',
    '## Main pages',
    '',
    `- [BeeWishes home](${base}/): Make a free 3D Christmas tree, share one link and let friends leave gifts that open on December 25.`,
    `- [How BeeWishes works](${base}/how-it-works): Complete guide to making a tree, leaving a gift, opening dates, privacy, codes and FAQs.`,
    `- [Recover your tree code and access code](${base}/code): How to get back to a tree saved in this browser and what each code is for.`,
    `- [Privacy Policy](${base}/privacy): What BeeWishes stores, how data is protected and how to get in touch.`,
    `- [Terms of Service](${base}/terms): The rules for using BeeWishes, gifts, access codes and acceptable use.`,
    '',
    '## Other languages',
    '',
    `- [BeeWishes en español](${base}/es): Crea un árbol de Navidad 3D gratis, comparte un link y deja que tus amigos te dejen regalos.`,
    `- [Cómo funciona BeeWishes](${base}/es/como-funciona): Guía completa en español sobre árboles, regalos, códigos, privacidad y preguntas frecuentes.`,
    `- [BeeWishes em português](${base}/pt): Crie uma árvore de Natal 3D grátis, compartilhe um link e receba presentes que abrem em 25 de dezembro.`,
    `- [Como funciona o BeeWishes](${base}/pt/como-funciona): Guia completo em português sobre árvores, presentes, códigos, privacidade e perguntas frequentes.`,
    `- [BeeWishes en français](${base}/fr): Crée un sapin de Noël 3D gratuit, partage un lien et reçois des cadeaux à ouvrir le 25 décembre.`,
    `- [Comment fonctionne BeeWishes](${base}/fr/comment-ca-marche): Guide complet en français sur les sapins, cadeaux, codes, confidentialité et questions fréquentes.`,
    `- [BeeWishes auf Deutsch](${base}/de): Erstelle einen kostenlosen 3D-Weihnachtsbaum, teile einen Link und erhalte Geschenke, die am 25. Dezember öffnen.`,
    `- [So funktioniert BeeWishes](${base}/de/so-funktioniert-es): Vollständiger Leitfaden auf Deutsch zu Bäumen, Geschenken, Codes, Datenschutz und häufigen Fragen.`,
    ...['it', 'ja', 'zh', 'ko', 'hi', 'ru', 'tr', 'vi', 'id'].flatMap((code) => {
      const L = data.locales[code];
      if (!L) return [];
      const homeDesc = String(L.home?.description || '').replace(/\s+/g, ' ').trim();
      const guideDesc = String(L.guide?.description || '').replace(/\s+/g, ' ').trim();
      return [
        `- [BeeWishes — ${L.label}](${base}${LOCALE_PATHS[code].home}): ${homeDesc}`,
        `- [${L.guide?.h1 || L.topbar?.guide || 'BeeWishes'} (${L.label})](${base}${LOCALE_PATHS[code].guide}): ${guideDesc}`,
      ];
    }),
    '',
    '## Optional',
    '',
    `- [How BeeWishes works (Markdown)](${base}/how-it-works.md): Markdown version of the English guide.`,
    `- [Markdown for Agents](${base}/): Every public page also answers clean Markdown when requested with the header \`Accept: text/markdown\` (HTML stays the default for browsers).`,
    `- [Full guide collection](${base}/llms-full.txt): The full guides in all 14 languages as plain Markdown.`,
    `- [Web app manifest](${base}/manifest.webmanifest): App name, colours and icons for installing BeeWishes on a phone.`,
    `- [Author: ${data.site.author || 'BlackCAT'}](${data.site.github || 'https://github.com/psnwd'}) · Contact: ${data.site.email || 'contact@beewishes.app'}`,
    '',
  ].join('\n');
}

export function guideMarkdown({ siteUrl, locale, data }) {
  const base = siteUrl.replace(/\/+$/, '');
  const L = data.locales[locale] || data.locales.en;
  const g = L.guide;
  const out = [];
  out.push(`# ${g.h1}`, '', `> ${g.lede}`, '', `${g.byline}, ${g.updatedLabel}`, '');
  out.push(g.intro, '');
  for (const s of g.sections || []) {
    out.push(`## ${s.heading}`, '');
    for (const p of s.paragraphs || []) out.push(p, '');
    if (s.steps) {
      s.steps.forEach((st, i) => out.push(`${i + 1}. **${st.title}** ${st.text}`));
      out.push('');
    }
    if (s.list) {
      for (const item of s.list) out.push(`- ${item}`);
      out.push('');
    }
    if (s.table) {
      const headers = s.table.headers || [];
      out.push(`| ${headers.join(' | ')} |`);
      out.push(`| ${headers.map(() => '---').join(' | ')} |`);
      for (const row of s.table.rows || []) out.push(`| ${row.join(' | ')} |`);
      out.push('');
    }
    if (s.callout) out.push(`> **Note:** ${s.callout}`, '');
  }
  out.push(`## ${g.faqHeading}`, '');
  for (const f of g.faqs || []) out.push(`### ${f.q}`, '', f.a, '');
  out.push(`## ${g.cta.heading}`, '', g.cta.body, '');
  out.push(`- [${g.cta.primary}](${base}${LOCALE_PATHS[locale].home})`);
  out.push(`- [${g.cta.secondary}](${base}${LOCALE_PATHS[locale].code})`, '');
  out.push(`Canonical: ${base}${LOCALE_PATHS[locale].guide}`, '');
  return out.join('\n');
}
