import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";

import { db } from "~/server/db";

export const createTRPCContext = async (opts: { headers: Headers }) => {
  const fwd = opts.headers.get("x-forwarded-for");
  const ip = fwd ? fwd.split(",")[0]!.trim() : opts.headers.get("x-real-ip") || "local";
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
