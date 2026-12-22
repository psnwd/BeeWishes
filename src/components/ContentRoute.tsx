import { jsonForScript, jsonLdContentPage } from "../../shared/seo.mjs";
import { ContentPage } from "./ContentPage";
import { getContentPage } from "~/lib/contentPages";
import { SEO_DATA, getSiteUrl } from "~/server/seo-data";

export function ContentRoute({ slug }: { slug: string }) {
  const page = getContentPage(slug);
  if (!page) return null;
  const siteUrl = getSiteUrl();
  const jsonLd = jsonLdContentPage({ siteUrl, page, data: SEO_DATA });
  return (
    <>
      <script
        id="page-jsonld"
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonForScript(jsonLd) }}
      />
      <ContentPage page={page} />
    </>
  );
}
