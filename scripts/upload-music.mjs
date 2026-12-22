#!/usr/bin/env node
/**
 * Upload every song in .music/ to UploadThing and record it in Postgres.
 *
 *   node scripts/upload-music.mjs            # upload new files, skip known ones
 *   node scripts/upload-music.mjs --dry-run  # show what would happen, no upload
 *   node scripts/upload-music.mjs --force    # re-upload even if the hash exists
 *   node scripts/upload-music.mjs --dir=path # scan another folder
 *
 * Dedupe: the SHA-256 of each file is stored as music_tracks.file_hash (UNIQUE).
 * If a file with the same hash is already in the database it is never uploaded
 * again — the existing row (and its UploadThing key/URL) is reused.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postgres from 'postgres';
import { UTApi, UTFile } from 'uploadthing/server';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

function loadEnvFile() {
  const envPath = path.join(ROOT, '.env');
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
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

const AUDIO_MIME = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.ogg': 'audio/ogg',
  '.oga': 'audio/ogg',
  '.opus': 'audio/ogg',
  '.wav': 'audio/wav',
  '.flac': 'audio/flac',
};

function parseArgs(argv) {
  const args = { dryRun: false, force: false, dir: path.join(ROOT, '.music') };
  for (const raw of argv) {
    if (raw === '--dry-run') args.dryRun = true;
    else if (raw === '--force') args.force = true;
    else if (raw.startsWith('--dir=')) args.dir = path.resolve(raw.slice('--dir='.length));
    else if (raw === '--help' || raw === '-h') {
      console.log('Usage: node scripts/upload-music.mjs [--dry-run] [--force] [--dir=<folder>]');
      process.exit(0);
    }
  }
  return args;
}

function walkAudio(dir) {
  const out = [];
  const visit = (d) => {
    for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) visit(full);
      else if (entry.isFile() && AUDIO_MIME[path.extname(entry.name).toLowerCase()]) out.push(full);
    }
  };
  if (fs.existsSync(dir)) visit(dir);
  return out.sort((a, b) => a.localeCompare(b));
}

/** "Artist - Title.m4a" → { artist, title }; "Under Christmas Lights.m4a" → { artist:null, title }. */
function parseTrackName(fileName) {
  const base = path.basename(fileName, path.extname(fileName)).replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  const cleaned = base.replace(/^\d{1,3}\s*[-.)]\s*/, '');
  const split = cleaned.match(/^(.+?)\s[-–—]\s(.+)$/);
  if (split) return { artist: split[1].trim().slice(0, 120), title: split[2].trim().slice(0, 160) };
  return { artist: null, title: cleaned.slice(0, 160) || 'Untitled' };
}

function trackIdFor(hash, existing) {
  return existing?.id || `m_${hash.slice(0, 12)}`;
}

async function main() {
  loadEnvFile();
  const args = parseArgs(process.argv.slice(2));
  const token = (process.env.UPLOADTHING_TOKEN || '').trim();
  const databaseUrl = (process.env.DATABASE_URL || '').trim();
  if (!databaseUrl) throw new Error('DATABASE_URL is not set.');

  console.log(`Music folder: ${args.dir}`);
  const sql = postgres(databaseUrl);

  const listMusicTracks = async () =>
    (
      await sql`SELECT id, title, artist, file_name, file_hash, uploadthing_key, url, mime_type, size_bytes, duration_seconds, sort_order, active, created_at, updated_at
      FROM music_tracks WHERE active = true ORDER BY sort_order ASC, created_at ASC`
    ).map((row) => ({
      ...row,
      sortOrder: row.sort_order,
      durationSeconds: row.duration_seconds != null ? Number(row.duration_seconds) : null,
    }));

  /** Trigram indexes used by the picker's indexed song search (safe to re-run). */
  const ensureSearchIndexes = async () => {
    try {
      await sql`CREATE EXTENSION IF NOT EXISTS pg_trgm`;
      await sql`CREATE INDEX IF NOT EXISTS music_tracks_title_trgm_idx ON music_tracks USING gin (lower(title) gin_trgm_ops)`;
      await sql`CREATE INDEX IF NOT EXISTS music_tracks_artist_trgm_idx ON music_tracks USING gin (lower(coalesce(artist, '')) gin_trgm_ops)`;
    } catch (err) {
      console.warn(`Could not create search indexes (search still works): ${err?.message || err}`);
    }
  };

  /** Renumber active tracks to a unique 0..n-1 order, preserving the current order. */
  const normalizeOrder = async () => {
    const ordered = await sql`SELECT id, sort_order FROM music_tracks WHERE active = true ORDER BY sort_order ASC, created_at ASC, id ASC`;
    let changed = 0;
    for (let i = 0; i < ordered.length; i += 1) {
      if (Number(ordered[i].sort_order) !== i) {
        await sql`UPDATE music_tracks SET sort_order = ${i}, updated_at = now() WHERE id = ${ordered[i].id}`;
        changed += 1;
      }
    }
    return changed;
  };
  const findMusicTrackByHash = async (fileHash) => {
    const rows = await sql`SELECT id, title, artist, file_name, file_hash, uploadthing_key, url, mime_type, size_bytes, duration_seconds, sort_order, active, created_at, updated_at
      FROM music_tracks WHERE file_hash = ${fileHash} LIMIT 1`;
    const row = rows[0];
    return row ? { ...row, sortOrder: row.sort_order, durationSeconds: row.duration_seconds != null ? Number(row.duration_seconds) : null } : null;
  };
  const upsertMusicTrack = async (track) => {
    const rows = await sql`
      INSERT INTO music_tracks (id, title, artist, file_name, file_hash, uploadthing_key, url, mime_type, size_bytes, duration_seconds, sort_order, active)
      VALUES (${track.id}, ${track.title}, ${track.artist || null}, ${track.fileName}, ${track.fileHash}, ${track.uploadthingKey}, ${track.url}, ${track.mimeType || 'audio/mp4'}, ${track.sizeBytes || 0}, ${track.durationSeconds ?? null}, ${track.sortOrder || 0}, true)
      ON CONFLICT (file_hash) DO UPDATE SET
        title = EXCLUDED.title,
        artist = EXCLUDED.artist,
        file_name = EXCLUDED.file_name,
        uploadthing_key = EXCLUDED.uploadthing_key,
        url = EXCLUDED.url,
        mime_type = EXCLUDED.mime_type,
        size_bytes = EXCLUDED.size_bytes,
        duration_seconds = COALESCE(EXCLUDED.duration_seconds, music_tracks.duration_seconds),
        sort_order = EXCLUDED.sort_order,
        active = true,
        updated_at = now()
      RETURNING id, url, sort_order`;
    const row = rows[0];
    return { id: row.id, url: row.url, sortOrder: row.sort_order };
  };

  const files = walkAudio(args.dir);
  if (!files.length) {
    console.log('No audio files found (.mp3, .m4a, .aac, .ogg, .opus, .wav, .flac).');
    return 0;
  }
  if (!args.dryRun && !token) throw new Error('UPLOADTHING_TOKEN is not set.');

  const utapi = args.dryRun ? null : new UTApi({ token });
  const existingTracks = await listMusicTracks();
  let nextOrder = existingTracks.reduce((max, t) => Math.max(max, t.sortOrder || 0), -1) + 1;
  const usedIds = new Set(existingTracks.map((t) => t.id));

  let uploaded = 0;
  let skipped = 0;
  let failed = 0;
  let planned = 0;

  for (const file of files) {
    const fileName = path.basename(file);
    const ext = path.extname(fileName).toLowerCase();
    const mimeType = AUDIO_MIME[ext];
    const buffer = fs.readFileSync(file);
    const fileHash = crypto.createHash('sha256').update(buffer).digest('hex');
    const existing = await findMusicTrackByHash(fileHash);
    const { artist, title } = parseTrackName(fileName);

    if (existing && !args.force) {
      skipped += 1;
      console.log(`SKIP     ${fileName} — already uploaded (id=${existing.id}, hash=${fileHash.slice(0, 12)}…)`);
      continue;
    }
    if (args.dryRun) {
      planned += 1;
      const id = trackIdFor(fileHash, existing);
      console.log(`WOULD UP ${fileName} → id=${id}  "${title}" (${Math.round(buffer.length / 1024)} KB, sha256 ${fileHash.slice(0, 12)}…)`);
      continue;
    }

    try {
      const result = await utapi.uploadFiles(new UTFile([buffer], fileName, { type: mimeType }));
      const entry = Array.isArray(result) ? result[0] : result;
      if (!entry || entry.error || !entry.data) {
        throw new Error(entry?.error?.message || 'UploadThing returned no file data');
      }
      const data = entry.data;
      // UploadThing v7 exposes ufsUrl; older `url` stays as a fallback.
      const fileUrl = data.ufsUrl || data.url;
      let id = trackIdFor(fileHash, existing);
      if (!existing && usedIds.has(id)) id = `m_${fileHash.slice(0, 16)}`;
      const saved = await upsertMusicTrack({
        id,
        title,
        artist,
        fileName,
        fileHash,
        uploadthingKey: data.key,
        url: fileUrl,
        mimeType: data.type || mimeType,
        sizeBytes: data.size || buffer.length,
        durationSeconds: null,
        sortOrder: existing ? existing.sortOrder : nextOrder,
      });
      if (!existing) nextOrder += 1;
      usedIds.add(saved.id);
      uploaded += 1;
      console.log(`UPLOADED ${fileName} → id=${saved.id}  key=${data.key}`);
      console.log(`         url=${saved.url}`);
    } catch (err) {
      failed += 1;
      console.error(`FAILED   ${fileName}: ${err?.message || err}`);
    }
  }

  if (!args.dryRun) {
    const reordered = await normalizeOrder();
    await ensureSearchIndexes();
    if (reordered) console.log(`Reordered ${reordered} track(s) so sort_order is unique 0..n-1.`);
  }

  console.log(
    `\nDone. uploaded=${uploaded} planned=${planned} skipped=${skipped} failed=${failed} (folder files: ${files.length})`,
  );
  await sql.end();
  return failed ? 1 : 0;
}

let code = 0;
try {
  code = await main();
} catch (err) {
  console.error('upload-music failed:', err?.message || err);
  code = 1;
}
process.exit(code);
