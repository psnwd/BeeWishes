import { TRPCClientError } from "@trpc/client";
import type { GiftDraft, MusicTrack, SiteConfig, TreeLook, TreeResponse } from "../types";
import { trpcClient } from "../trpc/client";

export class ApiError extends Error {
  status: number;
  code: string;
  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

const STATUS_BY_MESSAGE: Record<string, number> = {
  too_many_requests: 429,
  need_name: 400,
  need_message: 400,
  bad_tree: 400,
  bad_gift: 400,
  hurtful: 400,
  hurtfulName: 400,
  captcha_required: 400,
  captcha_failed: 400,
  captcha_unavailable: 503,
  forbidden: 403,
  not_found: 404,
  full: 409,
  too_late: 410,
  locked: 423,
  offline: 0,
};

const TRPC_STATUS: Record<string, number> = {
  BAD_REQUEST: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  TOO_MANY_REQUESTS: 429,
  PRECONDITION_FAILED: 412,
  SERVICE_UNAVAILABLE: 503,
};

function mapError(err: unknown): ApiError {
  if (err instanceof ApiError) return err;
  if (err instanceof TRPCClientError) {
    const code = String(err.message || "server_error").split("\n")[0]?.trim() || "server_error";
    const trpcCode = err.data?.code ?? "";
    const status = STATUS_BY_MESSAGE[code] ?? TRPC_STATUS[trpcCode] ?? 500;
    return new ApiError(status, code);
  }
  if (err instanceof Error && /fetch|network/i.test(err.message)) return new ApiError(0, "offline");
  return new ApiError(500, "server_error");
}

async function call<T>(promise: Promise<T>): Promise<T> {
  try {
    return await promise;
  } catch (err) {
    throw mapError(err);
  }
}

export function getSiteConfig(): Promise<SiteConfig> {
  return call(trpcClient.config.get.query() as Promise<SiteConfig>).catch(
    (): SiteConfig => ({ turnstileEnabled: false, turnstileSiteKey: "", moderation: "local", maxMessageLength: 400, maxMusic: 50 }),
  );
}

export type MusicListParams = { q?: string; limit?: number; offset?: number };
export type MusicListResponse = { tracks: MusicTrack[]; total: number; hasMore: boolean };

/**
 * Background-music library (id, title, artist, CDN url). With `q` it runs the
 * indexed server-side search; without it returns the whole active library.
 */
export function getMusicLibrary(params: MusicListParams = {}) {
  return call(trpcClient.music.list.query(params)) as Promise<MusicListResponse>;
}

export function createTree(input: {
  ownerName: string;
  unlockAt: string;
  lang: string;
  occasion?: string;
  look: TreeLook;
  music?: string[];
  captcha?: string | null;
}) {
  return call(trpcClient.tree.create.mutate(input as any)) as Promise<{ id: string; ownerKey: string; music?: string[]; occasion?: string }>;
}

export function getTree(id: string, key?: string) {
  return call(trpcClient.tree.get.query({ id, key })) as Promise<TreeResponse>;
}

export function getTreeSummary(id: string) {
  return call(trpcClient.tree.summary.query({ id })) as Promise<{ n: number; name?: string; at?: string }>;
}

export function updateTree(id: string, key: string, look: TreeLook, ownerName?: string, music?: string[]) {
  return call(trpcClient.tree.update.mutate({ id, key, look: look as unknown as Record<string, unknown>, ownerName, music })) as Promise<{ ok: boolean; tree: unknown }>;
}

export function leaveGift(
  treeId: string,
  input: GiftDraft & { from: string; message: string; signed?: boolean; captcha?: string | null },
) {
  return call(trpcClient.gift.create.mutate({ treeId, ...input })) as Promise<{ gift: unknown; token: string }>;
}

export function openGift(treeId: string, giftId: string, key: string) {
  return call(trpcClient.gift.open.mutate({ treeId, giftId, key })) as Promise<{ ok: boolean; opened: boolean }>;
}

export function deleteGift(treeId: string, giftId: string, token: string) {
  return call(trpcClient.gift.delete.mutate({ treeId, giftId, token })) as Promise<{ ok: boolean }>;
}

/** Owner leaves a short thank-you note tied to one opened gift. */
export function sendThanks(treeId: string, giftId: string, key: string, message: string) {
  return call(trpcClient.gift.sendThanks.mutate({ treeId, giftId, key, message })) as Promise<{ ok: boolean; thanks: string }>;
}

/** Guest checks whether the owner left a thank-you for a gift they sent (private token). */
export function getThanks(treeId: string, giftId: string, token: string) {
  return call(trpcClient.gift.getThanks.query({ treeId, giftId, token })) as Promise<{ ok: boolean; thanks: string | null }>;
}

export type { MusicTrack };
