/**
 * Builds the "Lighting the tree" dotLottie loader and syncs the dotLottie WASM
 * runtime into public/lottie so the player never reaches a third-party CDN.
 *
 *   node scripts/build-loader-lottie.mjs
 *
 * The artwork geometry lives in src/lib/loaderScene.ts and is shared with the
 * static SVG poster (LoadingTreePoster) that paints frame 0 instantly.
 *
 * Motion direction (Premium / editorial):
 *   - the tree is already drawn at frame 0; the animation is the act of
 *     lighting it, so the poster → player hand-off has nothing to hide
 *   - primary: a light chase climbs the tree, bottom → top (3f stagger)
 *   - secondary: baubles pulse as the light front passes them, then the star
 *     ignites with a small overshoot and settles
 *   - ambient: fairy lights and the star highlight breathe on offset 24f / 32f
 *     cycles, all returning to rest by frame 180 for a seamless loop
 *   - opacity and scale only; no gradients, masks, mattes or blur
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

import { LOADER_SCENE as S, starPoints, starHighlightPoints } from '../src/lib/loaderScene.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = path.join(ROOT, 'public', 'lottie');
const ANIMATION_ID = 'lighting-the-tree';
const DURATION = S.duration; // 180 frames @ 30 fps = 6 s

const EASE = {
  linear: [0, 0, 1, 1],
  outSoft: [0.2, 0, 0, 1], // lights snapping on
  out: [0.16, 1, 0.3, 1],
  outBack: [0.34, 1.4, 0.64, 1], // gentle celebratory overshoot
  inOut: [0.37, 0, 0.63, 1],
  exit: [0.4, 0, 0.2, 1],
};

const r2 = (n) => Math.round(n * 100) / 100;

function rgba(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  const channels = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return [...channels.map((v) => Math.round((v / 255) * 10000) / 10000), 1];
}

/** [frame, value, easeToNext?] → Lottie animated property (legacy + modern keyframes). */
function prop(list) {
  return {
    a: 1,
    k: list.map(([t, value, ease], idx) => {
      const dims = Array.isArray(value) ? value.length : 1;
      const s = Array.isArray(value) ? value : [value];
      const frame = { t };
      if (idx < list.length - 1) {
        const next = list[idx + 1][1];
        const e = Array.isArray(next) ? next : [next];
        const bez = EASE[ease || 'linear'];
        frame.s = s;
        frame.e = e;
        frame.o = { x: new Array(dims).fill(bez[0]), y: new Array(dims).fill(bez[1]) };
        frame.i = { x: new Array(dims).fill(bez[2]), y: new Array(dims).fill(bez[3]) };
      } else {
        frame.s = s;
      }
      return frame;
    }),
  };
}

const constant = (value) => ({ a: 0, k: value });

function group(name, geometry, color) {
  return {
    ty: 'gr',
    nm: name,
    it: [
      geometry,
      {
        ty: 'fl',
        c: { a: 0, k: rgba(color) },
        o: { a: 0, k: 100 },
        r: 1,
        bm: 0,
        nm: 'Fill',
      },
      {
        ty: 'tr',
        p: { a: 0, k: [0, 0] },
        a: { a: 0, k: [0, 0] },
        s: { a: 0, k: [100, 100] },
        r: { a: 0, k: 0 },
        o: { a: 0, k: 100 },
        sk: { a: 0, k: 0 },
        sa: { a: 0, k: 0 },
      },
    ],
  };
}

function polygon(points) {
  const vertices = points.map(([x, y]) => [r2(x), r2(y)]);
  return {
    ty: 'sh',
    nm: 'Path',
    ks: {
      a: 0,
      k: {
        i: vertices.map(() => [0, 0]),
        o: vertices.map(() => [0, 0]),
        v: vertices,
        c: true,
      },
    },
  };
}

function ellipse(cx, cy, rx, ry) {
  return {
    ty: 'el',
    nm: 'Ellipse',
    p: { a: 0, k: [cx, cy] },
    s: { a: 0, k: [rx * 2, ry * 2] },
  };
}

let layerIndex = 0;
function layer(name, pivot, groups, { opacity = 100, scale = [100, 100, 100], rotation = 0 } = {}) {
  layerIndex += 1;
  const animated = (v) => v && typeof v === 'object' && 'a' in v;
  return {
    ddd: 0,
    ind: layerIndex,
    ty: 4,
    nm: name,
    sr: 1,
    ks: {
      o: animated(opacity) ? opacity : constant(opacity),
      r: animated(rotation) ? rotation : constant(rotation),
      p: constant([pivot[0], pivot[1], 0]),
      a: constant([pivot[0], pivot[1], 0]),
      s: animated(scale) ? scale : constant(scale),
    },
    ao: 0,
    shapes: groups,
    ip: 0,
    op: DURATION,
    st: 0,
    bm: 0,
  };
}

const REST_LIGHT = S.restLightOpacity * 100; // 16
const REST_HIGHLIGHT = S.restHighlightOpacity * 100; // 35
const STAR_ON = 44;
const LIGHT_ON_START = 6;
const LIGHT_ON_STAGGER = 3;
const LIGHT_ON_DURATION = 8;
const TWINKLE_START = 60;
const FADE_START = 156;
const LEVEL_PEAK = 100;
const LEVEL_LOW = 42;

/* ------------------------------- lights ---------------------------------- */

function lightOpacity(index) {
  const start = LIGHT_ON_START + index * LIGHT_ON_STAGGER;
  const on = start + LIGHT_ON_DURATION;

  // Even lights breathe on 32f cycles (peaks at the top of each cycle), odd
  // lights on 24f cycles with a 12f offset — same level at frame 156 either way.
  const half = index % 2 === 0 ? 16 : 12;
  const frames = [[0, REST_LIGHT, 'linear'], [start, REST_LIGHT, 'outSoft'], [on, LEVEL_PEAK, 'inOut']];

  if (on < TWINKLE_START) frames.push([TWINKLE_START, LEVEL_PEAK, 'inOut']);
  let t = TWINKLE_START;
  let peak = true;
  while (t + half <= FADE_START) {
    t += half;
    peak = !peak;
    frames.push([t, peak ? LEVEL_PEAK : LEVEL_LOW, 'inOut']);
  }
  // t === FADE_START, level = peak
  frames.push([DURATION, REST_LIGHT, 'exit']);
  return prop(frames);
}

/* ------------------------------- baubles --------------------------------- */

function baubleScale(y) {
  // Time the pulse to the chase front reaching this height.
  const t = Math.round(12 + (202 - y) * 0.2456);
  return prop([
    [0, [100, 100, 100], 'linear'],
    [t, [100, 100, 100], 'outBack'],
    [t + 6, [124, 124, 100], 'inOut'],
    [t + 15, [100, 100, 100]],
  ]);
}

/* -------------------------------- star ----------------------------------- */

const starScale = prop([
  [0, [100, 100, 100], 'linear'],
  [STAR_ON, [100, 100, 100], 'outBack'],
  [STAR_ON + 9, [118, 118, 100], 'inOut'],
  [STAR_ON + 19, [100, 100, 100]],
]);

const starRotation = prop([
  [0, 0, 'linear'],
  [STAR_ON, 0, 'outSoft'],
  [STAR_ON + 6, 8, 'inOut'],
  [STAR_ON + 13, -4, 'inOut'],
  [STAR_ON + 20, 0],
]);

const highlightOpacity = prop([
  [0, REST_HIGHLIGHT, 'linear'],
  [STAR_ON, REST_HIGHLIGHT, 'outSoft'],
  [STAR_ON + 9, 100, 'inOut'],
  [STAR_ON + 23, 55, 'inOut'],
  [72, 55, 'inOut'],
  [84, 88, 'inOut'],
  [96, 55, 'inOut'],
  [108, 88, 'inOut'],
  [120, 55, 'inOut'],
  [132, 88, 'inOut'],
  [144, 55, 'inOut'],
  [156, 88, 'exit'],
  [DURATION, REST_HIGHLIGHT],
]);

/* ------------------------------- layers ---------------------------------- */

const layers = [];

// Topmost first: highlight, star, baubles, lights, tiers (top → bottom), trunk, plinth.
layers.push(
  layer('Star highlight', [S.star.cx, S.star.cy], [group('Highlight', polygon(starHighlightPoints()), S.colors.cream)], {
    opacity: highlightOpacity,
  }),
);

layers.push(
  layer('Star', [S.star.cx, S.star.cy], [group('Star', polygon(starPoints(S.star.cx, S.star.cy, S.star.outer, S.star.inner)), S.colors.gold)], {
    scale: starScale,
    rotation: starRotation,
  }),
);

for (let i = S.baubles.length - 1; i >= 0; i -= 1) {
  const b = S.baubles[i];
  layers.push(
    layer(`Bauble ${i + 1}`, [b.x, b.y], [group('Bauble', ellipse(b.x, b.y, b.r, b.r), S.colors[b.fill])], {
      scale: baubleScale(b.y),
    }),
  );
}

for (let i = S.lights.length - 1; i >= 0; i -= 1) {
  const l = S.lights[i];
  layers.push(
    layer(`Light ${String(i + 1).padStart(2, '0')}`, [l.x, l.y], [group('Light', ellipse(l.x, l.y, S.lightRadius, S.lightRadius), S.colors.light)], {
      opacity: lightOpacity(i),
    }),
  );
}

for (let i = S.tiers.length - 1; i >= 0; i -= 1) {
  const tier = S.tiers[i];
  layers.push(
    layer(`Tier ${i + 1}`, [tier.pivot[0], tier.pivot[1]], [group('Tier', polygon(tier.points), S.colors[tier.fill])]),
  );
}

layers.push(layer('Trunk', [110, 233], [group('Trunk', polygon(S.trunk), S.colors.trunk)]));
layers.push(layer('Plinth', [S.plinth.cx, S.plinth.cy], [group('Plinth', ellipse(S.plinth.cx, S.plinth.cy, S.plinth.rx, S.plinth.ry), S.colors.plinth)]));

const animation = {
  v: '5.9.6',
  fr: S.frameRate,
  ip: 0,
  op: DURATION,
  w: S.width,
  h: S.height,
  nm: 'BeeWishes — Lighting the tree',
  ddd: 0,
  assets: [],
  layers,
  markers: [],
};

const manifest = {
  version: '1.0',
  generator: 'BeeWishes',
  author: 'BeeWishes',
  animations: [
    {
      id: ANIMATION_ID,
      speed: 1,
      loop: true,
      autoplay: true,
    },
  ],
};

/* --------------------------------- zip ----------------------------------- */

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** Minimal deterministic ZIP (deflate) writer for the single-animation archive. */
function zip(files) {
  const local = [];
  const central = [];
  let offset = 0;
  const DOS_TIME = 0x0021; // 1980-01-01 00:00:00 (valid minimal timestamp)
  const DOS_DATE = 0x0021;
  for (const [name, data] of files) {
    const nameBuf = Buffer.from(name, 'utf8');
    const body = Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf8');
    const compressed = zlib.deflateRawSync(body, { level: 9 });
    const crc = crc32(body);

    const header = Buffer.alloc(30);
    header.writeUInt32LE(0x04034b50, 0);
    header.writeUInt16LE(20, 4); // version needed
    header.writeUInt16LE(0, 6); // flags
    header.writeUInt16LE(8, 8); // deflate
    header.writeUInt16LE(DOS_TIME, 10);
    header.writeUInt16LE(DOS_DATE, 12);
    header.writeUInt32LE(crc, 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(body.length, 22);
    header.writeUInt16LE(nameBuf.length, 26);
    header.writeUInt16LE(0, 28);
    local.push(header, nameBuf, compressed);

    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4); // version made by
    entry.writeUInt16LE(20, 6); // version needed
    entry.writeUInt16LE(0, 8);
    entry.writeUInt16LE(8, 10);
    entry.writeUInt16LE(DOS_TIME, 12);
    entry.writeUInt16LE(DOS_DATE, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(compressed.length, 20);
    entry.writeUInt32LE(body.length, 24);
    entry.writeUInt16LE(nameBuf.length, 28);
    entry.writeUInt16LE(0, 30); // extra
    entry.writeUInt16LE(0, 32); // comment
    entry.writeUInt16LE(0, 34); // disk
    entry.writeUInt16LE(0, 36); // internal attrs
    entry.writeUInt32LE(0, 38); // external attrs
    entry.writeUInt32LE(offset, 42);
    central.push(entry, nameBuf);

    offset += header.length + nameBuf.length + compressed.length;
  }
  const centralBuf = Buffer.concat(central);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...local, centralBuf, eocd]);
}

/* --------------------------------- wasm ---------------------------------- */

function isMissingFileError(error) {
  return error && typeof error === 'object' && (error.code === 'ENOENT' || error.code === 'ENOTDIR');
}

function readOptionalFile(file) {
  try {
    return fs.readFileSync(file);
  } catch (error) {
    if (isMissingFileError(error)) return null;
    throw error;
  }
}

function writeFileAtomic(file, data) {
  const tempFile = path.join(
    path.dirname(file),
    `.${path.basename(file)}.${process.pid}.${crypto.randomBytes(6).toString('hex')}.tmp`,
  );
  let fd;
  try {
    fd = fs.openSync(tempFile, 'wx');
    fs.writeFileSync(fd, data);
    fs.fsyncSync(fd);
    fs.closeSync(fd);
    fd = undefined;
    fs.renameSync(tempFile, file);
  } catch (error) {
    if (fd !== undefined) {
      try {
        fs.closeSync(fd);
      } catch {
        // Ignore cleanup failures; the original write error is more useful.
      }
    }
    try {
      fs.rmSync(tempFile, { force: true });
    } catch {
      // Ignore cleanup failures; the original write error is more useful.
    }
    throw error;
  }
}

function readWasm() {
  const require = createRequire(import.meta.url);
  const candidates = [];
  try {
    const reactEntry = require.resolve('@lottiefiles/dotlottie-react');
    candidates.push(
      path.join(path.dirname(reactEntry), '..', 'node_modules', '@lottiefiles', 'dotlottie-web', 'dist', 'dotlottie-player.wasm'),
    );
  } catch {
    // fall through to the pnpm store scan
  }
  const pnpmDir = path.join(ROOT, 'node_modules', '.pnpm');
  let entries = [];
  try {
    entries = fs.readdirSync(pnpmDir);
  } catch (error) {
    if (!isMissingFileError(error)) throw error;
  }
  for (const entry of entries) {
    if (entry.startsWith('@lottiefiles+dotlottie-web@')) {
      candidates.push(
        path.join(pnpmDir, entry, 'node_modules', '@lottiefiles', 'dotlottie-web', 'dist', 'dotlottie-player.wasm'),
      );
    }
  }
  for (const candidate of candidates) {
    try {
      return fs.readFileSync(candidate);
    } catch (error) {
      if (!isMissingFileError(error)) throw error;
    }
  }
  throw new Error('Could not locate dotlottie-player.wasm. Run pnpm install first.');
}

/* --------------------------------- main ---------------------------------- */

fs.mkdirSync(OUT_DIR, { recursive: true });

const animationJson = JSON.stringify(animation);
const archive = zip([
  ['manifest.json', JSON.stringify(manifest)],
  [`animations/${ANIMATION_ID}.json`, animationJson],
]);
fs.writeFileSync(path.join(OUT_DIR, 'lighting-the-tree.lottie'), archive);

const wasm = readWasm();
const wasmDst = path.join(OUT_DIR, 'dotlottie-player.wasm');
const currentWasm = readOptionalFile(wasmDst);
if (!currentWasm || !currentWasm.equals(wasm)) {
  writeFileAtomic(wasmDst, wasm);
  console.log(`synced dotlottie-player.wasm (${(wasm.length / 1024).toFixed(0)} KB)`);
}

console.log(
  `built public/lottie/lighting-the-tree.lottie — ${layers.length} layers, ${(animationJson.length / 1024).toFixed(1)} KB JSON → ${(archive.length / 1024).toFixed(1)} KB archive`,
);
