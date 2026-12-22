import type { Metadata } from "next";

import { ContentRoute } from "~/components/ContentRoute";
import { contentMetadata } from "~/lib/contentMeta";

export const metadata: Metadata = contentMetadata("christmas-wishes-for-family");

export default function Page() {
  return <ContentRoute slug="christmas-wishes-for-family" />;
}
