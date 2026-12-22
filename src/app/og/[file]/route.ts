import { getTree, getTreeSummary } from "~/server/data";
import { renderTreeOgPng } from "~/server/og";

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = /^([a-z0-9]+)\.png$/i.exec(String(file || ""));
  if (!m) return new Response(null, { status: 404 });
  const id = m[1]!.toLowerCase();
  const tree = await getTree(id);
  if (!tree) return new Response(null, { status: 404 });
  const summary = await getTreeSummary(id);
  try {
    const png = renderTreeOgPng({
      id,
      ownerName: tree.ownerName,
      giftCount: summary?.n || 0,
      unlockAt: tree.unlockAt,
      look: tree.look,
      occasion: tree.occasion,
    });
    return new Response(new Uint8Array(png), {
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=600, stale-while-revalidate=3600",
      },
    });
  } catch {
    return new Response(null, { status: 500 });
  }
}
