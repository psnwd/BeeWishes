/**
 * Client-side route helpers. The route table, canonical paths and locale
 * mapping live in shared/seo.mjs so the server and the app always agree.
 */
import {
  parseRoute,
  localeFromPath,
  localizedPath,
  LOCALE_PATHS,
  HTML_LANG,
} from '../../shared/seo.mjs';
import type { AppRouteInfo, ContentPage, SeoLocale } from '../../shared/seo.mjs';

export { parseRoute, localeFromPath, localizedPath, LOCALE_PATHS, HTML_LANG };
export type { AppRouteInfo, ContentPage, SeoLocale };

/** Stable key describing the kind of page, used for effects/dependencies. */
export function routeKey(route: AppRouteInfo): string {
  if (route.type === 'tree') return `tree:${route.id}`;
  if (route.type === 'pattern') return `pattern:${route.token}`;
  if (route.type === 'redirect') return `redirect:${route.to}`;
  if (route.type === 'notfound') return 'notfound';
  return `${route.type}:${route.locale}`;
}
