import type { Metadata } from "next";

import { ContentRoute } from "~/components/ContentRoute";
import { contentMetadata } from "~/lib/contentMeta";

export const metadata: Metadata = contentMetadata("digital-christmas-gifts");

export default function Page() {
  return <ContentRoute slug="digital-christmas-gifts" />;
}
