import { countTrees, countMusicTracks } from "~/server/data";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { MAX_GIFTS, MAX_MUSIC_TRACKS, siteUrl, turnstileConfig } from "~/server/app-logic";

export const configRouter = createTRPCRouter({
  get: publicProcedure.query(() => {
    const cfg = turnstileConfig();
    return {
      turnstileEnabled: cfg.enabled,
      turnstileSiteKey: cfg.enabled ? cfg.siteKey : "",
      moderation: "local" as const,
      maxMessageLength: 400,
      maxMusic: MAX_MUSIC_TRACKS,
    };
  }),
  health: publicProcedure.query(async () => {
    return { ok: true, trees: await countTrees(), music: await countMusicTracks(), siteUrl: siteUrl(), maxGifts: MAX_GIFTS };
  }),
});
