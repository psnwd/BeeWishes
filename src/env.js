import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export const env = createEnv({
  server: {
    DATABASE_URL: z.string().url(),
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    ENCRYPTION_KEY: z.string().optional(),
    TURNSTILE_SITE_KEY: z.string().optional(),
    TURNSTILE_SECRET_KEY: z.string().optional(),
    TURNSTILE_VERIFY_URL: z.string().optional(),
    SITE_URL: z.string().optional(),
    ROBOTS_AI_TRAIN: z.string().optional(),
    UPLOADTHING_TOKEN: z.string().optional(),
  },
  client: {},
  runtimeEnv: {
    DATABASE_URL: process.env.DATABASE_URL,
    NODE_ENV: process.env.NODE_ENV,
    ENCRYPTION_KEY: process.env.ENCRYPTION_KEY,
    TURNSTILE_SITE_KEY: process.env.TURNSTILE_SITE_KEY,
    TURNSTILE_SECRET_KEY: process.env.TURNSTILE_SECRET_KEY,
    TURNSTILE_VERIFY_URL: process.env.TURNSTILE_VERIFY_URL,
    SITE_URL: process.env.SITE_URL,
    ROBOTS_AI_TRAIN: process.env.ROBOTS_AI_TRAIN,
    UPLOADTHING_TOKEN: process.env.UPLOADTHING_TOKEN,
  },
  skipValidation: !!process.env.SKIP_ENV_VALIDATION,
  emptyStringAsUndefined: true,
});
