import type { Metadata } from "next";

import { ContentRoute } from "~/components/ContentRoute";
import { contentMetadata } from "~/lib/contentMeta";

export const metadata: Metadata = contentMetadata("anonymous-christmas-messages");

export default function Page() {
  return <ContentRoute slug="anonymous-christmas-messages" />;
}
