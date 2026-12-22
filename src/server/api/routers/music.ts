import { z } from "zod";

import { listMusicTracks } from "~/server/data";
import { publicMusicTrack } from "~/server/app-logic";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";

/** Optional search + pagination: q empty/omitted returns the whole library. */
const listInput = z
  .object({
    q: z.string().trim().max(80).optional(),
    limit: z.number().int().min(1).max(200).optional(),
    offset: z.number().int().min(0).max(100_000).optional(),
  })
  .optional();

export const musicRouter = createTRPCRouter({
  list: publicProcedure.input(listInput).query(async ({ input }) => {
    const result = await listMusicTracks({ q: input?.q, limit: input?.limit, offset: input?.offset });
    return {
      tracks: result.tracks.map(publicMusicTrack),
      total: result.total,
      hasMore: result.hasMore,
    };
  }),
});
