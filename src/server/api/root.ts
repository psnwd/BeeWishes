import { configRouter } from "~/server/api/routers/config";
import { musicRouter } from "~/server/api/routers/music";
import { giftRouter, treeRouter } from "~/server/api/routers/tree";
import { createCallerFactory, createTRPCRouter } from "~/server/api/trpc";

export const appRouter = createTRPCRouter({
  config: configRouter,
  music: musicRouter,
  tree: treeRouter,
  gift: giftRouter,
});

export type AppRouter = typeof appRouter;
export const createCaller = createCallerFactory(appRouter);
