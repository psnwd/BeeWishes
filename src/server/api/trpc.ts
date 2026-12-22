import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";

import { db } from "~/server/db";

export const createTRPCContext = async (opts: { headers: Headers }) => {
  // Caddy sets X-Real-IP to the real peer address (overwriting any client
  // value). Prefer it over X-Forwarded-For, whose first entry can be spoofed
  // if a proxy appends instead of overwriting.
  const realIp = opts.headers.get("x-real-ip")?.split(",")[0]?.trim();
  const fwd = opts.headers.get("x-forwarded-for");
  const ip = realIp || fwd?.split(",")[0]?.trim() || "local";
  return {
    db,
    headers: opts.headers,
    ip,
  };
};

const t = initTRPC.context<typeof createTRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const createCallerFactory = t.createCallerFactory;
export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;

export function appError(code: string, trpcCode: ConstructorParameters<typeof TRPCError>[0]["code"] = "BAD_REQUEST"): never {
  throw new TRPCError({ code: trpcCode, message: code });
}
