#!/usr/bin/env node
/**
 * Upload the heavy public assets (tree GLB + dotLottie WASM runtime) to
 * UploadThing's CDN so the VPS origin does not serve them on every first
 * visit, and record the resulting public URLs in src/lib/cdnAssets.json.
 *
 *   node scripts/upload-static.mjs            # upload new/changed assets only
 *   node scripts/upload-static.mjs --force    # re-upload everything
 *   node scripts/upload-static.mjs --keep-old # do not delete replaced files
 *
 * The app reads src/lib/cdnAssets.json (see src/lib/cdnAssets.ts) and falls
 * back to the local /public copies when an entry is missing. The local copies
 * stay in the repo for offline/local fallback; they are no longer requested by
 * the browser once the manifest points at the CDN.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UTApi, UTFile } from 'uploadthing/server';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MANIFEST = path.join(ROOT, 'src', 'lib', 'cdnAssets.json');

const ASSETS = [
  {
    id: 'treeModel',
    file: 'public/models/christmas-tree.glb',
    name: 'christmas-tree.glb',
    type: 'model/gltf-binary',
  },
  {
    id: 'lottieWasm',
    file: 'public/lottie/dotlottie-player.wasm',
    name: 'dotlottie-player.wasm',
    type: 'application/wasm',
  },
];

function isMissingFileError(error) {
  return error && typeof error === 'object' && (error.code === 'ENOENT' || error.code === 'ENOTDIR');
}

function loadEnvFile() {
  const envPath = path.join(ROOT, '.env');
  let contents;
  try {
    contents = fs.readFileSync(envPath, 'utf8');
  } catch (error) {
    if (isMissingFileError(error)) return;
    throw error;
  }
  for (const line of contents.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = value;
  }
}

const args = { force: false, keepOld: false };
for (const raw of process.argv.slice(2)) {
  if (raw === '--force') args.force = true;
  else if (raw === '--keep-old') args.keepOld = true;
  else if (raw === '--help' || raw === '-h') {
    console.log('Usage: node scripts/upload-static.mjs [--force] [--keep-old]');
    process.exit(0);
  }
}

loadEnvFile();

const token = (process.env.UPLOADTHING_TOKEN || '').trim();
if (!token) {
  console.error('[assets] UPLOADTHING_TOKEN is required (set it in .env).');
  process.exit(1);
}

const utapi = new UTApi({ token });

let manifest = {};
try {
  manifest = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
} catch {
  manifest = {};
}

let failed = false;

for (const asset of ASSETS) {
  const source = path.join(ROOT, asset.file);
  let bytes;
  try {
    bytes = fs.readFileSync(source);
  } catch (error) {
    if (!isMissingFileError(error)) throw error;
    console.error(`[assets] missing ${asset.file}`);
    failed = true;
    continue;
  }
  const sha256 = crypto.createHash('sha256').update(bytes).digest('hex');
  const previous = manifest[asset.id];

  if (!args.force && previous?.sha256 === sha256 && previous?.url) {
    console.log(`= ${asset.id}: up to date (${previous.url})`);
    continue;
  }

  console.log(`^ uploading ${asset.file} (${(bytes.length / 1024).toFixed(0)} KB) as ${asset.name} [${asset.type}]`);
  const result = await utapi.uploadFiles([new UTFile([bytes], asset.name, { type: asset.type })]);
  const uploaded = Array.isArray(result) ? result[0] : result;
  if (!uploaded || uploaded.error || !uploaded.data) {
    console.error(`[assets] upload failed for ${asset.id}:`, uploaded?.error ?? uploaded);
    failed = true;
    continue;
  }

  const data = uploaded.data;
  const url = data.ufsUrl || data.url;
  manifest[asset.id] = {
    url,
    key: data.key,
    name: data.name,
    type: data.type,
    size: data.size ?? bytes.length,
    sha256,
  };
  console.log(`  -> ${url}`);

  if (previous?.key && previous.key !== data.key && !args.keepOld) {
    try {
      await utapi.deleteFiles([previous.key]);
      console.log(`  deleted replaced file ${previous.key}`);
    } catch (error) {
      console.warn(`  could not delete replaced file: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}

const tempManifest = path.join(
  path.dirname(MANIFEST),
  `.cdnAssets.json.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`,
);
let tempFd;
try {
  tempFd = fs.openSync(tempManifest, 'wx');
  fs.writeFileSync(tempFd, `${JSON.stringify(manifest, null, 2)}\n`);
  fs.fsyncSync(tempFd);
  fs.closeSync(tempFd);
  tempFd = undefined;
  fs.renameSync(tempManifest, MANIFEST);
} catch (error) {
  if (tempFd !== undefined) {
    try {
      fs.closeSync(tempFd);
    } catch {
      // Ignore cleanup failures; the original write error is more useful.
    }
  }
  try {
    fs.rmSync(tempManifest, { force: true });
  } catch {
    // Ignore cleanup failures; the original write error is more useful.
  }
  throw error;
}
console.log(`[assets] manifest written: ${path.relative(ROOT, MANIFEST)}`);
if (failed) process.exit(1);
