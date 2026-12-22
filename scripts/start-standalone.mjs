#!/usr/bin/env node
/**
 * Start the Next.js standalone server locally or in Docker.
 *
 * `next build` with `output: "standalone"` emits .next/standalone/server.js
 * but does not copy public/ or .next/static/ into it. This wrapper copies
 * those static assets and then launches the standalone server, so `pnpm start`
 * behaves like a production server without a separate `next start` process.
 */
import { spawn } from "node:child_process";
import { cpSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const STANDALONE = path.join(ROOT, ".next", "standalone");
const SERVER = path.join(STANDALONE, "server.js");

if (!existsSync(SERVER)) {
  console.error("Missing .next/standalone/server.js. Run `pnpm build` first.");
  process.exit(1);
}

const publicDir = path.join(ROOT, "public");
if (existsSync(publicDir)) {
  cpSync(publicDir, path.join(STANDALONE, "public"), { recursive: true, force: true });
}

const staticDir = path.join(ROOT, ".next", "static");
if (existsSync(staticDir)) {
  cpSync(staticDir, path.join(STANDALONE, ".next", "static"), { recursive: true, force: true });
}

const child = spawn(process.execPath, [SERVER], {
  cwd: STANDALONE,
  env: process.env,
  stdio: "inherit",
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => child.kill(signal));
}

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  else process.exit(code ?? 0);
});
