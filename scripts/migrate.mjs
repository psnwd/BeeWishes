#!/usr/bin/env node
/**
 * Apply the SQL files in ./drizzle once each, inside one advisory lock so
 * concurrent container starts cannot race. Works on a fresh database and on
 * an existing database that was previously created with `pnpm db:push`.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postgres from "postgres";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function loadEnvFile() {
  const envPath = path.join(ROOT, ".env");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

loadEnvFile();

const databaseUrl = (process.env.DATABASE_URL || "").trim();
if (!databaseUrl) {
  console.error("[migrate] DATABASE_URL is required.");
  process.exit(1);
}

const migrationsDir = path.join(ROOT, "drizzle");
if (!fs.existsSync(migrationsDir)) {
  console.error("[migrate] drizzle/ directory is missing.");
  process.exit(1);
}

const files = fs
  .readdirSync(migrationsDir)
  .filter((name) => /^\d+.*\.sql$/.test(name))
  .sort();

const LOCK_KEY = 743201984;
const sql = postgres(databaseUrl, { max: 1, connect_timeout: 15, onnotice: () => {} });
let reserved;

try {
  reserved = await sql.reserve();
  await reserved`SELECT pg_advisory_lock(${LOCK_KEY})`;
  await reserved`
    CREATE TABLE IF NOT EXISTS "beewishes_migrations" (
      "id" text PRIMARY KEY NOT NULL,
      "checksum" text NOT NULL,
      "applied_at" timestamp with time zone NOT NULL DEFAULT now()
    )
  `;

  for (const file of files) {
    const content = fs.readFileSync(path.join(migrationsDir, file), "utf8");
    const checksum = crypto.createHash("sha256").update(content).digest("hex");
    const existing = await reserved`SELECT checksum FROM "beewishes_migrations" WHERE id = ${file}`;
    if (existing.length > 0) {
      if (existing[0].checksum !== checksum) {
        throw new Error(`migration ${file} was modified after it was applied`);
      }
      continue;
    }
    const statements = content
      .split(/-->\s*statement-breakpoint/g)
      .map((part) => part.trim())
      .filter(Boolean);
    await reserved.unsafe("BEGIN");
    try {
      for (const statement of statements) {
        await reserved.unsafe(statement);
      }
      await reserved`
        INSERT INTO "beewishes_migrations" ("id", "checksum")
        VALUES (${file}, ${checksum})
      `;
      await reserved.unsafe("COMMIT");
    } catch (err) {
      await reserved.unsafe("ROLLBACK").catch(() => {});
      throw err;
    }
    console.log(`[migrate] applied ${file}`);
  }
  console.log(`[migrate] database is up to date (${files.length} migration(s)).`);
} catch (err) {
  console.error(`[migrate] failed: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
} finally {
  if (reserved) {
    try {
      await reserved`SELECT pg_advisory_unlock(${LOCK_KEY})`;
    } catch {
      /* connection may already be closed */
    }
    try {
      reserved.release();
    } catch {
      /* ignore */
    }
  }
  await sql.end({ timeout: 5 }).catch(() => {});
}
