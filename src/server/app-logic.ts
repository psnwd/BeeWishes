import "server-only";

import crypto from "node:crypto";

export const MAX_GIFTS = 48;
export const MAX_MUSIC_TRACKS = 3;
export const MAX_GIFT_AGE_MS = 24 * 60 * 60 * 1000;

export const TREE_ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
export const KEY_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

const TREE_COLORS = ["pino", "salvia", "tinta", "lacre", "marfil", "morado", "rosado", "cian", "lavanda", "esmeralda", "nevado", "champan", "hielo", "carbon", "plata"];
const TOPPERS = ["rombo", "estrella", "corazon", "luna", "flor"];
const TOPPER_SIZES = ["small", "medium", "large"];
const LIGHTS = ["calidas", "colores", "ninguna"];
const ORNAMENTS = ["cristal", "antiguas", "ceramica", "bastones", "galletas", "ninguna"];
const FLOORS = ["yeso", "madera", "hierba", "nieve", "faldon"];
const SCENE_LIGHTS = ["bright", "soft", "golden", "dusk", "night"];
const WALL_TONES = ["crema", "salvia", "arcilla"];
const GARLANDS = ["ninguna", "perlas", "madera"];
const TREE_TYPE_IDS = ["clasico", "grande", "esbelto", "gordo"];
const PETS = ["ninguna", "gato", "perro", "conejo", "zorro"];
const SPIN_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.25, 2.5];
const LIGHT_ANIMS = ["steady", "twinkle", "blink", "chase"];
export const GIFT_SHAPES = ["cubo", "alta", "sobre", "sombrerera", "petardo", "bolsa", "plana"];
export const GIFT_MATERIALS = ["terciopelo", "ceramica", "laton", "kraft", "madera", "punto", "botanico", "marmol", "holografico", "estampado", "rayas", "escoces", "copos"];
export const GIFT_COLORS = ["rojo", "lacre", "terracota", "rosado", "mostaza", "salvia", "esmeralda", "pino", "cian", "celeste", "tinta", "lavanda", "morado", "ciruela", "marfil", "carbon"];
export const RIBBONS = ["laton", "plata", "marfil", "rosado", "lacre", "pino", "carbon"];
export const LANGS = ["en", "es", "pt", "fr", "de", "it", "ja", "zh", "ko", "hi", "ru", "tr", "vi", "id"];
export const OCCASIONS = ["navidad", "cumple", "anonuevo", "aniversario", "porque"];

export const DEFAULT_LOOK = {
  color: "pino",
  treeType: "clasico",
  pet: "ninguna",
  topper: "rombo",
  topperSize: "small",
  lights: "calidas",
  ornaments: "cristal",
  floor: "yeso",
  light: "soft",
  wall: "crema",
  garland: "ninguna",
  snow: true,
  blink: false,
  lightAnim: "twinkle",
  spin: true,
  spinSpeed: 1,
};

export function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function randomFrom(alphabet: string, length: number): string {
  if (!alphabet.length || !Number.isInteger(length) || length < 0) {
    throw new RangeError("randomFrom requires a non-empty alphabet and a non-negative integer length");
  }
  // randomInt uses rejection sampling, avoiding the modulo bias of randomBytes[i] % alphabet.length.
  let out = "";
  for (let i = 0; i < length; i += 1) out += alphabet[crypto.randomInt(alphabet.length)];
  return out;
}

export function newTreeId(): string {
  return randomFrom(TREE_ALPHABET, 6);
}

export function newOwnerKey(): string {
  const raw = randomFrom(KEY_ALPHABET, 8);
  return `${raw.slice(0, 4)}-${raw.slice(4)}`;
}

export function newGiftId(): string {
  return crypto.randomBytes(6).toString("hex");
}

export function normalizeLook(input: Record<string, any> = {}, base: Record<string, any> = DEFAULT_LOOK): Record<string, any> {
  const fallback = { ...DEFAULT_LOOK, ...base };
  const animFallback = base.lightAnim ?? (base.blink ? "blink" : fallback.lightAnim);
  const animInput = input.lightAnim ?? (typeof input.blink === "boolean" ? (input.blink ? "blink" : "twinkle") : undefined);
  const lightAnim = pick(animInput, LIGHT_ANIMS, animFallback);
  const spinFallback = typeof base.spin === "boolean" ? base.spin : fallback.spin;
  const rawSpeed =
    typeof input.spinSpeed === "number" && Number.isFinite(input.spinSpeed)
      ? input.spinSpeed
      : typeof base.spinSpeed === "number" && Number.isFinite(base.spinSpeed)
        ? base.spinSpeed
        : fallback.spinSpeed;
  const spinSpeed = SPIN_SPEEDS.reduce((best, v) => (Math.abs(v - rawSpeed) < Math.abs(best - rawSpeed) ? v : best), 1);
  return {
    color: pick(input.color, TREE_COLORS, fallback.color),
    treeType: pick(input.treeType, TREE_TYPE_IDS, fallback.treeType ?? "clasico"),
    pet: pick(input.pet, PETS, fallback.pet ?? "ninguna"),
    lightAnim,
    spin: typeof input.spin === "boolean" ? input.spin : spinFallback,
    spinSpeed,
    topper: pick(input.topper, TOPPERS, fallback.topper),
    topperSize: pick(input.topperSize, TOPPER_SIZES, fallback.topperSize),
    lights: pick(input.lights, LIGHTS, fallback.lights),
    ornaments: pick(input.ornaments, ORNAMENTS, fallback.ornaments),
    floor: pick(input.floor, FLOORS, fallback.floor),
    light: pick(input.light, SCENE_LIGHTS, fallback.light),
    wall: pick(input.wall, WALL_TONES, fallback.wall),
    garland: pick(input.garland, GARLANDS, fallback.garland),
    snow: typeof input.snow === "boolean" ? input.snow : fallback.snow,
    blink: lightAnim === "blink",
  };
}

export function defaultUnlockAt(): string {
  const now = new Date();
  const d = new Date(now.getFullYear(), 11, 25, 0, 0, 0, 0);
  if (now.getTime() - d.getTime() > 24 * 60 * 60 * 1000) d.setFullYear(d.getFullYear() + 1);
  return d.toISOString();
}

export function parseUnlockAt(value: unknown): string {
  if (typeof value === "string") {
    const t = Date.parse(value);
    const now = Date.now();
    if (Number.isFinite(t) && t > now - 365 * 24 * 3600 * 1000 && t < now + 3 * 365 * 24 * 3600 * 1000) {
      return new Date(t).toISOString();
    }
  }
  return defaultUnlockAt();
}

export function publicTree(tree: {
  id: string;
  ownerName: string;
  createdAt: string;
  unlockAt: string;
  lang: string;
  occasion?: string;
  look: Record<string, unknown>;
  music?: string[];
}) {
  return {
    id: tree.id,
    ownerName: tree.ownerName,
    createdAt: tree.createdAt,
    unlockAt: tree.unlockAt,
    lang: tree.lang,
    occasion: OCCASIONS.includes(tree.occasion || "") ? tree.occasion : "navidad",
    look: normalizeLook(tree.look, tree.look),
    music: Array.isArray(tree.music) ? tree.music.filter((id) => typeof id === "string").slice(0, MAX_MUSIC_TRACKS) : [],
    maxGifts: MAX_GIFTS,
  };
}

export function publicMusicTrack(track: {
  id: string;
  title: string;
  artist?: string | null;
  url: string;
  mimeType?: string;
  durationSeconds?: number | null;
}) {
  return {
    id: track.id,
    title: track.title,
    artist: track.artist || null,
    url: track.url,
    mimeType: track.mimeType || "audio/mp4",
    durationSeconds: track.durationSeconds ?? null,
  };
}

export function publicGift(gift: {
  id: string;
  shape: string;
  material: string;
  color: string;
  ribbon: string;
  createdAt: string;
}) {
  return {
    id: gift.id,
    shape: gift.shape,
    material: gift.material,
    color: gift.color,
    ribbon: gift.ribbon,
    createdAt: gift.createdAt,
  };
}

export function cleanText(value: unknown, max: number, { trim = true }: { trim?: boolean } = {}): string {
  if (typeof value !== "string") return "";
  let s = value.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  s = s.replace(/[ \t]+\n/g, "\n");
  if (trim) s = s.trim();
  if (s.length > max) s = s.slice(0, max);
  return s;
}

/* ------------------------------- Security helpers ------------------------------ */

export function turnstileConfig() {
  const siteKey = (process.env.TURNSTILE_SITE_KEY || "").trim();
  const secretKey = (process.env.TURNSTILE_SECRET_KEY || process.env.TURNSTILE_SECRET || "").trim();
  const hostnames = new Set(
    (process.env.TURNSTILE_HOSTNAMES || "")
      .split(",")
      .map((hostname) => hostname.trim().toLowerCase())
      .filter(Boolean),
  );
  return {
    siteKey,
    secretKey,
    hostnames,
    enabled: Boolean(siteKey && secretKey),
    verifyUrl: (process.env.TURNSTILE_VERIFY_URL || "https://challenges.cloudflare.com/turnstile/v0/siteverify").trim(),
  };
}

export async function verifyTurnstile(
  token: unknown,
  expectedAction: string,
  remoteip?: string,
): Promise<{ ok: true } | { ok: false; code: string }> {
  const cfg = turnstileConfig();
  if (!cfg.enabled) return { ok: true };
  if (typeof token !== "string" || !token.trim() || token.length > 2048) {
    return { ok: false, code: "captcha_required" };
  }
  if (!expectedAction || cfg.hostnames.size === 0) {
    return { ok: false, code: "captcha_unavailable" };
  }
  try {
    const body = new URLSearchParams({ secret: cfg.secretKey, response: token.trim() });
    const ip = (remoteip || "").trim();
    if (ip && ip !== "local") body.set("remoteip", ip);
    const res = await fetch(cfg.verifyUrl, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body,
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return { ok: false, code: "captcha_unavailable" };
    const data = (await res.json().catch(() => null)) as { success?: boolean; action?: string; hostname?: string } | null;
    if (!data || data.success !== true) return { ok: false, code: "captcha_failed" };
    const action = typeof data.action === "string" ? data.action : "";
    const hostname = typeof data.hostname === "string" ? data.hostname.toLowerCase() : "";
    if (action !== expectedAction || !cfg.hostnames.has(hostname)) {
      return { ok: false, code: "captcha_failed" };
    }
    return { ok: true };
  } catch {
    return { ok: false, code: "captcha_unavailable" };
  }
}

const LOCAL_HARM_PATTERNS = [
  /\b(kill\s+(yourself|urself)|kys|go\s+die|hope\s+you\s+die|you\s+should\s+die|end\s+your\s+life|hurt\s+yourself)\b/i,
  /\b(i('| a)?m\s+going\s+to|i\s+will|i'll|imma)\s+(kill|hurt|beat|find)\s+you\b/i,
  /\b(you('| a)?re|you\s+are|ur)\s+(worthless|pathetic|a\s+loser|disgusting|trash|garbage|useless|unwanted|a\s+joke)\b/i,
  /\b(idiot|moron|imbecile|dumbass|scumbag|piece\s+of\s+shit|shut\s+the\s+fuck\s+up|fuck\s+you)\b/i,
  /\b(te\s+odio|eres\s+(basura|patetico|pat\u00e9tico|inutil|in\u00fatil)|matate|m\u00e1tate|te\s+voy\s+a\s+matar)\b/i,
  /\b(te\s+odeio|voce\s+e\s+(lixo|inutil|in\u00fatil|patetico|pat\u00e9tico)|se\s+mate|vou\s+te\s+matar)\b/i,
];

function localFlags(text: unknown): boolean {
  const normalized = String(text || "").normalize("NFKC").toLowerCase().replace(/\s+/g, " ");
  return LOCAL_HARM_PATTERNS.some((re) => re.test(normalized));
}

export function moderateGiftTexts(from: unknown, message: unknown): { ok: true } | { ok: false; code: string } {
  if (localFlags(from)) return { ok: false, code: "hurtfulName" };
  if (localFlags(message)) return { ok: false, code: "hurtful" };
  return { ok: true };
}

/* -------------------------------- Rate limiter ------------------------------- */

const rateBuckets = new Map<string, number[]>();

export function allow(ip: string, key: string, limit: number, windowMs: number): boolean {
  const bucketKey = `${ip}:${key}`;
  const now = Date.now();
  const list = (rateBuckets.get(bucketKey) || []).filter((t) => now - t < windowMs);
  if (list.length >= limit) {
    rateBuckets.set(bucketKey, list);
    return false;
  }
  list.push(now);
  rateBuckets.set(bucketKey, list);
  if (rateBuckets.size > 5000) {
    for (const [k, times] of rateBuckets) {
      if (!times.some((t) => now - t < 120_000)) rateBuckets.delete(k);
    }
  }
  return true;
}


export function siteUrl(): string {
  return (process.env.SITE_URL || "https://beewishes.app").trim().replace(/\/+$/, "");
}
