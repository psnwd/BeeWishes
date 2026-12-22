import type { Metadata } from "next";

import { ContentRoute } from "~/components/ContentRoute";
import { contentMetadata } from "~/lib/contentMeta";

export const metadata: Metadata = contentMetadata("christmas-wishes-for-friends");

export default function Page() {
  return <ContentRoute slug="christmas-wishes-for-friends" />;
}
