import { getSiteUrl } from "~/server/seo-data";

export const dynamic = "force-dynamic";

/**
 * A2A Agent Card for agent-to-agent discovery (A2A Protocol v1.0).
 * Served at /.well-known/agent-card.json per the Agent Discovery spec.
 */
export function GET(request: Request) {
  const base = getSiteUrl().replace(/\/+$/, "");
  const card = {
    name: "BeeWishes",
    description:
      "A free shared 3D Christmas tree. Create a tree, share one link, and let friends leave wrapped gifts and letters that open on December 25.",
    version: "1.0.0",
    provider: {
      organization: "BlackCAT",
      url: base,
    },
    documentationUrl: `${base}/how-it-works`,
    iconUrl: `${base}/icon-512.png`,
    supportedInterfaces: [
      {
        url: base,
        protocolBinding: "HTTP+JSON",
        protocolVersion: "1.0",
      },
    ],
    capabilities: {
      streaming: false,
      pushNotifications: false,
      extendedAgentCard: false,
    },
    defaultInputModes: ["text/plain", "application/json"],
    defaultOutputModes: ["text/plain", "application/json"],
    skills: [
      {
        id: "create-shared-tree",
        name: "Create a shared Christmas tree",
        description:
          "Create a free 3D Christmas tree with a custom look, opening date and optional background music, then share one link with friends.",
        tags: ["christmas", "tree", "sharing", "gifts"],
        examples: ["Create a Christmas tree I can share with my friends."],
      },
      {
        id: "leave-gift-and-letter",
        name: "Leave a gift and letter",
        description:
          "Open a friend's tree link, pick a wrapped gift box and leave a private letter with a message. Gifts can be signed or anonymous.",
        tags: ["gifts", "letters", "wishes", "friends"],
        examples: ["Leave a birthday gift with a message on Lucy's tree."],
      },
      {
        id: "open-gifts-and-letters",
        name: "Open gifts and read letters",
        description:
          "Open wrapped gifts and read their letters on the tree's unlock date, then send a thank-you note back to the sender.",
        tags: ["unlock", "letters", "thank-you"],
        examples: ["Open the gifts my friends left on my tree."],
      },
      {
        id: "find-tree-codes",
        name: "Find your tree code and access code",
        description:
          "Recover the public tree code and secret access code for trees saved in this browser, or enter a code to reach an existing tree.",
        tags: ["codes", "access", "recover"],
        examples: ["Help me find the access code for my tree."],
      },
    ],
  };

  const body = `${JSON.stringify(card, null, 2)}\n`;
  const etag = `"a2a-${card.version}"`;
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=3600",
    ETag: etag,
    "Access-Control-Allow-Origin": "*",
  };

  const ifNoneMatch = request.headers.get("if-none-match");
  if (ifNoneMatch && ifNoneMatch.split(",").some((tag) => tag.trim().replace(/^W\//, "") === etag)) {
    return new Response(null, { status: 304, headers });
  }

  return new Response(body, { status: 200, headers });
}
