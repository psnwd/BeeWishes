import "server-only";

import { and, asc, eq, inArray, sql, type SQL } from "drizzle-orm";

import { decryptText, encryptText, hashGiftToken, hashOwnerKey, safeEqualHex, verifyOwnerKeyHash } from "./crypto";
import { MAX_GIFTS, MAX_GIFT_AGE_MS } from "./app-logic";
import { db } from "~/server/db";
import { gifts, musicTracks, trees, type GiftRow, type MusicTrackRow, type TreeRow } from "~/server/db/schema";

export type TreeRecord = {
  id: string;
  ownerName: string;
  ownerKeyHash: string;
  createdAt: string;
  updatedAt: string;
  unlockAt: string;
  lang: string;
  occasion: string;
  look: Record<string, any>;
  music: string[];
};

export type MusicTrackRecord = {
  id: string;
  title: string;
  artist: string | null;
  fileName: string;
  fileHash: string;
  uploadthingKey: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  durationSeconds: number | null;
  sortOrder: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
};

export function iso(value: Date | string | null | undefined): string {
  if (!value) return new Date(0).toISOString();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function treeAad(id: string): string {
  return `tree:${id}:ownerName`;
}

function giftAad(treeId: string, giftId: string, field: string): string {
  return `gift:${treeId}:${giftId}:${field}`;
}

function mapTreeRow(row: TreeRow): TreeRecord | null {
  try {
    // A row encrypted with a different/rotated key cannot be rendered; treat
    // it as missing instead of failing the whole page with a 500.
    const ownerName = decryptText(row.ownerNameEnc, treeAad(row.id));
    if (ownerName === null) return null;
    return {
      id: row.id,
      ownerName,
      ownerKeyHash: row.ownerKeyHash,
      createdAt: iso(row.createdAt),
      updatedAt: iso(row.updatedAt),
      unlockAt: iso(row.unlockAt),
      lang: row.lang,
      occasion: row.occasion || "navidad",
      look: row.look || {},
      music: Array.isArray(row.music) ? row.music.filter((id) => typeof id === "string") : [],
    };
  } catch {
    return null;
  }
}

function mapMusicRow(row: MusicTrackRow): MusicTrackRecord {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist || null,
    fileName: row.fileName,
    fileHash: row.fileHash,
    uploadthingKey: row.uploadthingKey,
    url: row.url,
    mimeType: row.mimeType,
    sizeBytes: row.sizeBytes,
    durationSeconds: row.durationSeconds != null ? Number(row.durationSeconds) : null,
    sortOrder: row.sortOrder,
    active: row.active !== false,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

export async function countTrees(): Promise<number> {
  const rows = await db.select({ n: sql<number>`count(*)::int` }).from(trees);
  return Number(rows[0]?.n ?? 0);
}

export async function createTree(input: {
  idFactory: () => string;
  ownerName: string;
  ownerKey: string;
  unlockAt: string;
  lang: string;
  occasion?: string;
  look: Record<string, unknown>;
  music?: string[];
  createdAt?: string;
}): Promise<string> {
  const ownerKeyHash = hashOwnerKey(input.ownerKey);
  const trackIds = Array.isArray(input.music) ? input.music.filter((id) => typeof id === "string") : [];
  const now = input.createdAt ? new Date(input.createdAt) : new Date();
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const id = input.idFactory();
    try {
      await db.insert(trees).values({
        id,
        ownerNameEnc: encryptText(input.ownerName, treeAad(id))!,
        ownerKeyHash,
        unlockAt: new Date(input.unlockAt),
        lang: input.lang,
        occasion: input.occasion || "navidad",
        look: input.look,
        music: trackIds,
        createdAt: now,
        updatedAt: now,
      });
      return id;
    } catch (err) {
      if ((err as { code?: string }).code === "23505") continue;
      throw err;
    }
  }
  throw new Error("Could not allocate a tree id");
}

export async function getTree(id: string): Promise<TreeRecord | null> {
  const rows = await db.select().from(trees).where(eq(trees.id, id)).limit(1);
  return rows[0] ? mapTreeRow(rows[0]) : null;
}

export async function getTreeSummary(id: string): Promise<{ n: number; name: string; at: string } | null> {
  const rows = await db
    .select({
      id: trees.id,
      ownerNameEnc: trees.ownerNameEnc,
      createdAt: trees.createdAt,
      giftCount: sql<number>`(SELECT count(*)::int FROM gifts g WHERE g.tree_id = ${trees.id})`,
    })
    .from(trees)
    .where(eq(trees.id, id))
    .limit(1);
  const row = rows[0];
  if (!row) return null;
  let name: string;
  try {
    name = decryptText(row.ownerNameEnc, treeAad(row.id)) ?? "";
  } catch {
    return null;
  }
  return {
    n: Number(row.giftCount ?? 0),
    name,
    at: iso(row.createdAt),
  };
}

export function verifyTreeOwner(tree: TreeRecord | null, rawKey: string): boolean {
  if (!tree) return false;
  return verifyOwnerKeyHash(tree.ownerKeyHash, rawKey);
}

export async function listGiftsForTree(treeId: string, opts: { isOwner: boolean; unlocked: boolean }) {
  const rows: GiftRow[] = await db
    .select()
    .from(gifts)
    .where(eq(gifts.treeId, treeId))
    .orderBy(asc(gifts.createdAt), asc(gifts.id));

  return rows.map((row) => {
    const base = {
      id: row.id,
      shape: row.shape,
      material: row.material,
      color: row.color,
      ribbon: row.ribbon,
      createdAt: iso(row.createdAt),
    };
    if (!opts.isOwner) return base;
    const showName = row.signed !== false;
    let from: string | null = null;
    if (showName) {
      try {
        from = decryptText(row.fromNameEnc, giftAad(treeId, row.id, "from"));
      } catch {
        from = null;
      }
    }
    let message: string | null = null;
    if (opts.unlocked) {
      try {
        message = decryptText(row.messageEnc, giftAad(treeId, row.id, "message"));
      } catch {
        message = null;
      }
    }
    let thanks: string | null = null;
    if (row.thanksEnc) {
      try {
        thanks = decryptText(row.thanksEnc, giftAad(treeId, row.id, "thanks"));
      } catch {
        thanks = null;
      }
    }
    return {
      ...base,
      from,
      signed: showName,
      opened: Boolean(row.opened),
      locked: !opts.unlocked,
      message,
      thanks,
    };
  });
}

export async function updateTree(
  id: string,
  patch: { look?: Record<string, unknown>; ownerName?: string; music?: string[] },
): Promise<TreeRecord | null> {
  const values: Partial<typeof trees.$inferInsert> = { updatedAt: new Date() };
  if (patch.look) values.look = patch.look;
  if (patch.ownerName) values.ownerNameEnc = encryptText(patch.ownerName, treeAad(id))!;
  if (Array.isArray(patch.music)) values.music = patch.music.filter((trackId) => typeof trackId === "string");
  const rows = await db.update(trees).set(values).where(eq(trees.id, id)).returning();
  return rows[0] ? mapTreeRow(rows[0]) : null;
}

export async function addGift(
  treeId: string,
  gift: {
    id: string;
    token: string;
    from: string;
    signed: boolean;
    message: string;
    shape: string;
    material: string;
    color: string;
    ribbon: string;
    createdAt: string;
  },
): Promise<{ ok: true } | { ok: false; error: "not_found" | "full" }> {
  return db.transaction(async (tx) => {
    const tree = await tx.select({ id: trees.id }).from(trees).where(eq(trees.id, treeId)).for("update");
    if (!tree.length) return { ok: false, error: "not_found" as const };
    const countRows = await tx.select({ n: sql<number>`count(*)::int` }).from(gifts).where(eq(gifts.treeId, treeId));
    if (Number(countRows[0]?.n ?? 0) >= MAX_GIFTS) return { ok: false, error: "full" as const };
    await tx.insert(gifts).values({
      treeId,
      id: gift.id,
      fromNameEnc: encryptText(gift.from, giftAad(treeId, gift.id, "from")),
      signed: gift.signed !== false,
      messageEnc: encryptText(gift.message, giftAad(treeId, gift.id, "message"))!,
      shape: gift.shape,
      material: gift.material,
      color: gift.color,
      ribbon: gift.ribbon,
      tokenHash: hashGiftToken(gift.token),
      opened: false,
      createdAt: new Date(gift.createdAt),
    });
    return { ok: true as const };
  });
}

export async function markGiftOpened(treeId: string, giftId: string): Promise<{ ok: boolean }> {
  const updated = await db
    .update(gifts)
    .set({ opened: true })
    .where(sql`${gifts.treeId} = ${treeId} AND ${gifts.id} = ${giftId}`)
    .returning({ id: gifts.id });
  if (updated.length) return { ok: true };
  const exists = await db
    .select({ id: gifts.id })
    .from(gifts)
    .where(sql`${gifts.treeId} = ${treeId} AND ${gifts.id} = ${giftId}`)
    .limit(1);
  return { ok: exists.length > 0 };
}

export async function deleteGift(
  treeId: string,
  giftId: string,
  token: string,
): Promise<{ ok: true } | { ok: false; error: "not_found" | "forbidden" | "too_late" }> {
  const rows = await db
    .select({ tokenHash: gifts.tokenHash, createdAt: gifts.createdAt })
    .from(gifts)
    .where(sql`${gifts.treeId} = ${treeId} AND ${gifts.id} = ${giftId}`)
    .limit(1);
  const row = rows[0];
  if (!row) return { ok: false, error: "not_found" };
  const provided = hashGiftToken(token || "");
  if (!token || !safeEqualHex(row.tokenHash, provided)) return { ok: false, error: "forbidden" };
  if (Date.now() - new Date(row.createdAt).getTime() > MAX_GIFT_AGE_MS) return { ok: false, error: "too_late" };
  const deleted = await db
    .delete(gifts)
    .where(sql`${gifts.treeId} = ${treeId} AND ${gifts.id} = ${giftId}`)
    .returning({ id: gifts.id });
  if (!deleted.length) return { ok: false, error: "not_found" };
  return { ok: true };
}

export async function setGiftThanks(treeId: string, giftId: string, message: string): Promise<{ ok: boolean }> {
  const updated = await db
    .update(gifts)
    .set({ thanksEnc: encryptText(message, giftAad(treeId, giftId, "thanks")) })
    .where(sql`${gifts.treeId} = ${treeId} AND ${gifts.id} = ${giftId}`)
    .returning({ id: gifts.id });
  return { ok: updated.length > 0 };
}

export async function getGiftThanks(
  treeId: string,
  giftId: string,
  token: string,
): Promise<{ ok: true; thanks: string | null } | { ok: false; error: "not_found" | "forbidden" }> {
  const rows = await db
    .select({ tokenHash: gifts.tokenHash, thanksEnc: gifts.thanksEnc })
    .from(gifts)
    .where(sql`${gifts.treeId} = ${treeId} AND ${gifts.id} = ${giftId}`)
    .limit(1);
  const row = rows[0];
  if (!row) return { ok: false, error: "not_found" };
  const provided = hashGiftToken(token || "");
  if (!token || !safeEqualHex(row.tokenHash, provided)) return { ok: false, error: "forbidden" };
  let thanks: string | null = null;
  if (row.thanksEnc) {
    try {
      thanks = decryptText(row.thanksEnc, giftAad(treeId, giftId, "thanks"));
    } catch {
      thanks = null;
    }
  }
  return { ok: true, thanks };
}

export async function getTreeForSeo(id: string) {
  const tree = await getTree(id);
  if (!tree) return null;
  const giftRows = await db
    .select({ createdAt: gifts.createdAt })
    .from(gifts)
    .where(eq(gifts.treeId, id))
    .orderBy(asc(gifts.createdAt));
  return { ...tree, gifts: giftRows.map((r) => ({ createdAt: iso(r.createdAt) })) };
}

/* ------------------------------- Music library ------------------------------ */

/** Public shape returned by the music picker API (no storage keys / hashes). */
export type PublicMusicTrackRecord = {
  id: string;
  title: string;
  artist: string | null;
  url: string;
  mimeType: string;
  durationSeconds: number | null;
};

export type MusicListOptions = { q?: string; limit?: number; offset?: number };

export type MusicListResult = {
  tracks: PublicMusicTrackRecord[];
  total: number;
  hasMore: boolean;
};

export const MUSIC_LIST_MAX = 200;
const MUSIC_LIST_DEFAULT = 200;
const MUSIC_CACHE_TTL_MS = 60_000;
const MUSIC_CACHE_MAX = 80;

const musicListCache = new Map<string, { value: MusicListResult; expires: number }>();

/** Columns needed by the picker — avoids reading/transferring hashes and keys. */
const MUSIC_PUBLIC_COLUMNS = {
  id: musicTracks.id,
  title: musicTracks.title,
  artist: musicTracks.artist,
  url: musicTracks.url,
  mimeType: musicTracks.mimeType,
  durationSeconds: musicTracks.durationSeconds,
} as const;

function mapPublicMusicRow(row: {
  id: string;
  title: string;
  artist: string | null;
  url: string;
  mimeType: string;
  durationSeconds: string | number | null;
}): PublicMusicTrackRecord {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist || null,
    url: row.url,
    mimeType: row.mimeType || "audio/mp4",
    durationSeconds: row.durationSeconds != null ? Number(row.durationSeconds) : null,
  };
}

/** Lowercase, accent-folded, unique search tokens (max 5) for partial matching. */
export function musicSearchTokens(q?: string | null): string[] {
  const normalized = String(q ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");
  const out: string[] = [];
  for (const token of normalized.split(/[^\p{L}\p{N}]+/u)) {
    if (!token) continue;
    const clipped = token.slice(0, 40);
    if (!out.includes(clipped)) out.push(clipped);
    if (out.length >= 5) break;
  }
  return out;
}

/** Latin letters that keep an accent/combining mark under NFKD, paired with their ASCII fold. */
const ACCENT_FOLD_PAIRS: readonly (readonly [string, string])[] = [
  ["á", "a"], ["à", "a"], ["â", "a"], ["ä", "a"], ["ã", "a"], ["å", "a"], ["ā", "a"], ["ă", "a"], ["ą", "a"],
  ["ç", "c"], ["ć", "c"], ["č", "c"],
  ["ď", "d"], ["đ", "d"],
  ["é", "e"], ["è", "e"], ["ê", "e"], ["ë", "e"], ["ē", "e"], ["ė", "e"], ["ę", "e"], ["ě", "e"],
  ["ğ", "g"],
  ["ì", "i"], ["í", "i"], ["î", "i"], ["ï", "i"], ["ī", "i"], ["į", "i"], ["ı", "i"],
  ["ł", "l"],
  ["ñ", "n"], ["ń", "n"], ["ň", "n"],
  ["ò", "o"], ["ó", "o"], ["ô", "o"], ["ö", "o"], ["õ", "o"], ["ø", "o"], ["ō", "o"], ["ő", "o"],
  ["ř", "r"],
  ["ś", "s"], ["š", "s"], ["ş", "s"],
  ["ť", "t"], ["ţ", "t"],
  ["ù", "u"], ["ú", "u"], ["û", "u"], ["ü", "u"], ["ū", "u"], ["ů", "u"], ["ű", "u"],
  ["ý", "y"], ["ÿ", "y"],
  ["ž", "z"], ["ź", "z"], ["ż", "z"],
];
const ACCENT_FROM = ACCENT_FOLD_PAIRS.map(([from]) => from).join("");
const ACCENT_TO = ACCENT_FOLD_PAIRS.map(([, to]) => to).join("");

/** SQL expression: lowercase + fold accents so tokens like "pesame" match "Pésame". */
function folded(expr: SQL | typeof musicTracks.title): SQL {
  return sql`translate(lower(${expr}), ${ACCENT_FROM}, ${ACCENT_TO})`;
}

function musicListCacheKey(tokens: string[], limit: number, offset: number): string {
  return `${tokens.join(" ")}|${limit}|${offset}`;
}

function readMusicCache(key: string): MusicListResult | null {
  const hit = musicListCache.get(key);
  if (!hit) return null;
  if (hit.expires <= Date.now()) {
    musicListCache.delete(key);
    return null;
  }
  return hit.value;
}

function writeMusicCache(key: string, value: MusicListResult) {
  if (musicListCache.size >= MUSIC_CACHE_MAX) {
    const oldest = musicListCache.keys().next().value;
    if (oldest !== undefined) musicListCache.delete(oldest);
  }
  musicListCache.set(key, { value, expires: Date.now() + MUSIC_CACHE_TTL_MS });
}

/**
 * List / search the active music library. Every accent-folded token must match
 * either the folded title or artist; exact / prefix title matches rank first.
 * Results are paginated and cached in memory for a minute so opening the picker
 * is instant. Accent folding uses translate() so it does not depend on the
 * PostgreSQL unaccent extension being installed.
 */
export async function listMusicTracks(options: MusicListOptions = {}): Promise<MusicListResult> {
  const tokens = musicSearchTokens(options.q);
  const limit = Math.min(MUSIC_LIST_MAX, Math.max(1, Math.trunc(options.limit ?? MUSIC_LIST_DEFAULT)));
  const offset = Math.max(0, Math.trunc(options.offset ?? 0));
  const key = musicListCacheKey(tokens, limit, offset);
  const cachedResult = readMusicCache(key);
  if (cachedResult) return cachedResult;

  const titleFolded = folded(musicTracks.title);
  const artistFolded = folded(sql`coalesce(${musicTracks.artist}, '')`);

  const where = tokens.length
    ? sql`${musicTracks.active} = true AND ${sql.join(
        tokens.map(
          (token) => sql`(${titleFolded} LIKE ${`%${token}%`} OR ${artistFolded} LIKE ${`%${token}%`})`,
        ),
        sql` AND `,
      )}`
    : sql`${musicTracks.active} = true`;

  const orderBy = tokens.length
    ? sql`CASE
          WHEN ${titleFolded} = ${tokens.join(" ")} THEN 0
          WHEN ${titleFolded} LIKE ${`${tokens[0]}%`} THEN 1
          ELSE 2
        END, ${musicTracks.sortOrder} ASC, ${musicTracks.createdAt} ASC`
    : sql`${musicTracks.sortOrder} ASC, ${musicTracks.createdAt} ASC`;

  const [rows, countRows] = await Promise.all([
    db.select(MUSIC_PUBLIC_COLUMNS).from(musicTracks).where(where).orderBy(orderBy).limit(limit).offset(offset),
    db.select({ n: sql<number>`count(*)::int` }).from(musicTracks).where(where),
  ]);

  const total = Number(countRows[0]?.n ?? rows.length);
  const result: MusicListResult = {
    tracks: rows.map(mapPublicMusicRow),
    total,
    hasMore: offset + rows.length < total,
  };
  writeMusicCache(key, result);
  return result;
}

export async function countMusicTracks(): Promise<number> {
  const rows = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(musicTracks)
    .where(eq(musicTracks.active, true));
  return Number(rows[0]?.n ?? 0);
}

export async function getMusicTracksByIds(ids: string[]): Promise<MusicTrackRecord[]> {
  const wanted = [...new Set((Array.isArray(ids) ? ids : []).filter((id) => typeof id === "string" && id.length > 0))];
  if (!wanted.length) return [];
  // `inArray` lets Drizzle bind the list correctly for postgres.js (a raw
  // `= ANY(${array})` flattens the parameter and breaks the query).
  const rows = await db
    .select()
    .from(musicTracks)
    .where(and(eq(musicTracks.active, true), inArray(musicTracks.id, wanted)));
  return rows.map(mapMusicRow);
}

export async function getSitemapTrees(limit = 49000): Promise<{ id: string; lastmod: string }[]> {
  const result = await db.execute<{ id: string; owner_name_enc: Buffer | Uint8Array | null; lastmod: Date | string }>(sql`
    SELECT t.id, t.owner_name_enc, GREATEST(t.updated_at, COALESCE(MAX(g.created_at), t.updated_at)) AS lastmod
    FROM trees t
    LEFT JOIN gifts g ON g.tree_id = t.id
    GROUP BY t.id
    ORDER BY t.created_at DESC
    LIMIT ${limit}
  `);
  const out: { id: string; lastmod: string }[] = [];
  for (const row of Array.from(result as unknown as Array<{ id: string; owner_name_enc: Buffer | Uint8Array | null; lastmod: Date | string }>)) {
    // Only list trees that can actually render (valid owner-name ciphertext).
    try {
      if (decryptText(row.owner_name_enc, treeAad(row.id)) === null) continue;
    } catch {
      continue;
    }
    out.push({ id: row.id, lastmod: iso(row.lastmod) });
  }
  return out;
}
