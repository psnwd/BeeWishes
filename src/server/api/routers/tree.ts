import { z } from "zod";

import crypto from "node:crypto";
import {
  GIFT_COLORS,
  GIFT_MATERIALS,
  GIFT_SHAPES,
  LANGS,
  MAX_MUSIC_TRACKS,
  OCCASIONS,
  RIBBONS,
  allow,
  cleanText,
  moderateGiftTexts,
  newGiftId,
  newOwnerKey,
  newTreeId,
  normalizeLook,
  parseUnlockAt,
  pick,
  publicGift,
  publicTree,
  verifyTurnstile,
} from "~/server/app-logic";
import { appError, createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import {
  addGift,
  deleteGift,
  getGiftThanks,
  getMusicTracksByIds,
  getTree,
  getTreeSummary,
  listGiftsForTree,
  markGiftOpened,
  setGiftThanks,
  updateTree,
  createTree,
  verifyTreeOwner,
} from "~/server/data";

const treeId = z.string().min(1);

async function normalizeMusicIds(raw: unknown): Promise<string[]> {
  if (!Array.isArray(raw)) return [];
  const wanted: string[] = [];
  for (const value of raw) {
    if (typeof value !== "string") continue;
    const id = value.trim();
    if (!id || wanted.includes(id)) continue;
    wanted.push(id);
    if (wanted.length >= MAX_MUSIC_TRACKS) break;
  }
  if (!wanted.length) return [];
  const rows = await getMusicTracksByIds(wanted);
  const order = new Map(wanted.map((id, i) => [id, i]));
  return rows
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
    .slice(0, MAX_MUSIC_TRACKS)
    .map((track) => track.id);
}

function failCaptcha(code: string): never {
  appError(code, code === "captcha_unavailable" ? "SERVICE_UNAVAILABLE" : "BAD_REQUEST");
}

export const treeRouter = createTRPCRouter({
  create: publicProcedure
    .input(
      z.object({
        ownerName: z.string(),
        unlockAt: z.string().optional(),
        lang: z.string().optional(),
        occasion: z.string().optional(),
        look: z.record(z.string(), z.any()).optional(),
        music: z.array(z.string()).optional(),
        captcha: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      if (!allow(ctx.ip, "create", 12, 60_000)) appError("too_many_requests", "TOO_MANY_REQUESTS");
      const ownerName = cleanText(input.ownerName, 40);
      if (!ownerName) appError("need_name");
      const captcha = await verifyTurnstile(input.captcha, "tree", ctx.ip);
      if (!captcha.ok) failCaptcha(captcha.code);
      const look = normalizeLook(input.look && typeof input.look === "object" ? input.look : (input as Record<string, unknown>));
      const music = await normalizeMusicIds(input.music);
      const ownerKey = newOwnerKey();
      // Occasions beyond Christmas are locked for now; new trees are always Christmas trees.
      const occasion = "navidad";
      const id = await createTree({
        idFactory: newTreeId,
        ownerName,
        ownerKey,
        unlockAt: parseUnlockAt(input.unlockAt),
        lang: LANGS.includes(input.lang || "") ? input.lang! : "en",
        occasion,
        look,
        music,
        createdAt: new Date().toISOString(),
      });
      return { id, ownerKey, music, occasion };
    }),

  get: publicProcedure.input(z.object({ id: treeId, key: z.string().optional() })).query(async ({ input }) => {
    const id = input.id.toLowerCase();
    const tree = await getTree(id);
    if (!tree) appError("not_found", "NOT_FOUND");
    const isOwner = verifyTreeOwner(tree, input.key || "");
    const unlocked = Date.now() >= Date.parse(tree.unlockAt);
    const giftList = await listGiftsForTree(id, { isOwner, unlocked });
    return { isOwner, unlocked, tree: publicTree(tree), gifts: giftList, serverNow: new Date().toISOString() };
  }),

  summary: publicProcedure.input(z.object({ id: treeId })).query(async ({ input }) => {
    const summary = await getTreeSummary(input.id.toLowerCase());
    if (!summary) appError("not_found", "NOT_FOUND");
    return summary;
  }),

  update: publicProcedure
    .input(
      z.object({
        id: treeId,
        key: z.string(),
        look: z.record(z.string(), z.any()),
        ownerName: z.string().optional(),
        music: z.array(z.string()).optional(),
      }),
    )
    .mutation(async ({ input }) => {
      const id = input.id.toLowerCase();
      const current = await getTree(id);
      if (!current) appError("not_found", "NOT_FOUND");
      if (!verifyTreeOwner(current, input.key)) appError("forbidden", "FORBIDDEN");
      const nextLook = normalizeLook(input.look, current.look);
      let nextName: string | undefined;
      if (typeof input.ownerName === "string") {
        const name = cleanText(input.ownerName, 40);
        if (name) nextName = name;
      }
      const nextMusic = Array.isArray(input.music) ? await normalizeMusicIds(input.music) : undefined;
      const updated = await updateTree(id, { look: nextLook, ownerName: nextName, music: nextMusic });
      if (!updated) appError("not_found", "NOT_FOUND");
      return { ok: true, tree: publicTree(updated) };
    }),
});

export const giftRouter = createTRPCRouter({
  create: publicProcedure
    .input(
      z.object({
        treeId,
        from: z.string(),
        message: z.string(),
        signed: z.boolean().optional(),
        shape: z.string().optional(),
        material: z.string().optional(),
        color: z.string().optional(),
        ribbon: z.string().optional(),
        captcha: z.string().nullable().optional(),
      }),
    )
    .mutation(async ({ input, ctx }) => {
      const id = input.treeId.toLowerCase();
      const tree = await getTree(id);
      if (!tree) appError("not_found", "NOT_FOUND");
      if (!allow(ctx.ip, `gift:${id}`, 18, 60_000)) appError("too_many_requests", "TOO_MANY_REQUESTS");
      const from = cleanText(input.from, 40);
      const message = cleanText(input.message, 400);
      if (!from) appError("need_name");
      if (!message) appError("need_message");
      const moderation = moderateGiftTexts(from, message);
      if (!moderation.ok) appError(moderation.code);
      const captcha = await verifyTurnstile(input.captcha, "gift", ctx.ip);
      if (!captcha.ok) failCaptcha(captcha.code);
      const gift = {
        id: newGiftId(),
        token: cryptoRandomToken(),
        from,
        signed: input.signed !== false,
        message,
        shape: pick(input.shape, GIFT_SHAPES, "cubo"),
        material: pick(input.material, GIFT_MATERIALS, "ceramica"),
        color: pick(input.color, GIFT_COLORS, "lacre"),
        ribbon: pick(input.ribbon, RIBBONS, "laton"),
        createdAt: new Date().toISOString(),
      };
      const result = await addGift(id, gift);
      if (!result.ok) appError(result.error, result.error === "not_found" ? "NOT_FOUND" : "CONFLICT");
      return { gift: publicGift(gift), token: gift.token };
    }),

  open: publicProcedure.input(z.object({ treeId, giftId: z.string(), key: z.string() })).mutation(async ({ input }) => {
    const id = input.treeId.toLowerCase();
    const tree = await getTree(id);
    if (!tree) appError("not_found", "NOT_FOUND");
    if (!verifyTreeOwner(tree, input.key)) appError("forbidden", "FORBIDDEN");
    if (Date.now() < Date.parse(tree.unlockAt)) appError("locked", "PRECONDITION_FAILED");
    const result = await markGiftOpened(id, input.giftId);
    if (!result.ok) appError("not_found", "NOT_FOUND");
    return { ok: true, opened: true };
  }),

  delete: publicProcedure.input(z.object({ treeId, giftId: z.string(), token: z.string() })).mutation(async ({ input }) => {
    const id = input.treeId.toLowerCase();
    const tree = await getTree(id);
    if (!tree) appError("not_found", "NOT_FOUND");
    const result = await deleteGift(id, input.giftId, input.token);
    if (result.ok) return { ok: true };
    appError(result.error, result.error === "forbidden" ? "FORBIDDEN" : result.error === "too_late" ? "BAD_REQUEST" : "NOT_FOUND");
  }),

  sendThanks: publicProcedure
    .input(z.object({ treeId, giftId: z.string(), key: z.string(), message: z.string() }))
    .mutation(async ({ input }) => {
      const id = input.treeId.toLowerCase();
      const tree = await getTree(id);
      if (!tree) appError("not_found", "NOT_FOUND");
      if (!verifyTreeOwner(tree, input.key)) appError("forbidden", "FORBIDDEN");
      if (Date.now() < Date.parse(tree.unlockAt)) appError("locked", "PRECONDITION_FAILED");
      const message = cleanText(input.message, 160);
      if (!message) appError("need_message");
      const moderation = moderateGiftTexts("BeeWishes", message);
      if (!moderation.ok) appError(moderation.code);
      const result = await setGiftThanks(id, input.giftId, message);
      if (!result.ok) appError("not_found", "NOT_FOUND");
      return { ok: true, thanks: message };
    }),

  getThanks: publicProcedure
    .input(z.object({ treeId, giftId: z.string(), token: z.string() }))
    .query(async ({ input }) => {
      const id = input.treeId.toLowerCase();
      const result = await getGiftThanks(id, input.giftId, input.token);
      if (result.ok) return { ok: true, thanks: result.thanks };
      appError(result.error, result.error === "forbidden" ? "FORBIDDEN" : "NOT_FOUND");
    }),
});

function cryptoRandomToken(): string {
  return crypto.randomBytes(16).toString("hex");
}
