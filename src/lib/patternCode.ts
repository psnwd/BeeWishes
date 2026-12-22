import type { LightAnim, Pet, TreeLook } from '../types';
import { FLOORS_OPTIONS, GARLAND_OPTIONS, LIGHT_ANIMS, LIGHTS_OPTIONS, ORNAMENTS_OPTIONS, PETS_OPTIONS, SCENE_LIGHTS, SPIN_SPEEDS, TOPPERS, TOPPER_SIZES, TREE_COLORS, TREE_TYPE_OPTIONS, WALL_TONES, normalizeSpinSpeed } from './catalog';

/**
 * Compact pattern links: /p/<7 chars>, plus optional pet/speed characters.
 *
 * A TreeLook is packed into a 32-bit payload with a 6-bit checksum and written
 * as 7 base64url characters. No server storage is needed: the whole pattern
 * travels in the URL.
 *
 * Version 3 bit layout (30 bits used + 2 version bits):
 *   30-31 version · 26-29 color · 23-25 topper · 21-22 lights · 18-20 ornaments
 *   15-17 floor · 12-14 scene light · 10-11 wall · 8-9 garland · 7 snow
 *   6 spin · 4-5 topper size · 2-3 tree type · 0-1 light animation
 * Version 2 tokens (no spin/lightAnim: bit 6 = blink, bits 0-1 zero) still decode.
 * When a pet is chosen, one extra character is appended carrying the pet index.
 * A non-default rotation speed uses a 9th character (with the pet slot still
 * present, 'A' when no pet), keeping the 7-character core token unchanged.
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const LOOKUP: Record<string, number> = Object.fromEntries(Array.from(ALPHABET, (ch, i) => [ch, i]));
const TOKEN_LEN = 7;

const TREE_TYPE_IDS = TREE_TYPE_OPTIONS.map((o) => o.id);
const COLOR_IDS = TREE_COLORS.map((c) => c.id);
const TOPPER_IDS = TOPPERS.map((o) => o.id);
const LIGHT_IDS = LIGHTS_OPTIONS.map((o) => o.id);
const ORNAMENT_IDS = ORNAMENTS_OPTIONS.map((o) => o.id);
const FLOOR_IDS = FLOORS_OPTIONS.map((o) => o.id);
const SCENE_LIGHT_IDS = SCENE_LIGHTS.map((o) => o.id);
const WALL_IDS = WALL_TONES.map((c) => c.id);
const GARLAND_IDS = GARLAND_OPTIONS.map((o) => o.id);
const TOPPER_SIZE_IDS = TOPPER_SIZES.map((o) => o.id);
const LIGHT_ANIM_IDS = LIGHT_ANIMS.map((o) => o.id);
const PET_IDS = PETS_OPTIONS.map((o) => o.id);

const VERSION = 3;
const LEGACY_VERSION = 2;

function indexOf<T extends string | number>(list: readonly T[], value: T): number {
  const i = list.indexOf(value);
  return i < 0 ? 0 : i;
}

function checksum(payload: number): number {
  const bytes = [(payload >>> 24) & 0xff, (payload >>> 16) & 0xff, (payload >>> 8) & 0xff, payload & 0xff];
  let h = 0x2f;
  for (const b of bytes) h = (h * 31 + b) & 0x3f;
  return h;
}

/** Pack a full tree look into a 7-character URL token. */
export function encodePattern(look: TreeLook): string {
  const anim: LightAnim = look.lightAnim ?? (look.blink ? 'blink' : 'twinkle');
  const payload =
    ((
      ((VERSION & 0x3) << 30) |
      ((indexOf(COLOR_IDS, look.color) & 0xf) << 26) |
      ((indexOf(TOPPER_IDS, look.topper) & 0x7) << 23) |
      ((indexOf(LIGHT_IDS, look.lights) & 0x3) << 21) |
      ((indexOf(ORNAMENT_IDS, look.ornaments) & 0x7) << 18) |
      ((indexOf(FLOOR_IDS, look.floor) & 0x7) << 15) |
      ((indexOf(SCENE_LIGHT_IDS, look.light) & 0x7) << 12) |
      ((indexOf(WALL_IDS, look.wall) & 0x3) << 10) |
      ((indexOf(GARLAND_IDS, look.garland) & 0x3) << 8) |
      ((look.snow ? 1 : 0) << 7) |
      (((look.spin ?? true) ? 1 : 0) << 6) |
      ((indexOf(TOPPER_SIZE_IDS, look.topperSize) & 0x3) << 4) |
      ((indexOf(TREE_TYPE_IDS, look.treeType ?? 'clasico') & 0x3) << 2) |
      (Math.max(0, indexOf(LIGHT_ANIM_IDS, anim)) & 0x3)
    ) >>> 0);
  const value = payload * 64 + checksum(payload);
  let out = '';
  for (let i = TOKEN_LEN - 1; i >= 0; i -= 1) out += ALPHABET[Math.floor(value / 64 ** i) % 64];
  // Trailing characters: pet index (index 0 = none), then optional speed index.
  const petIndex = Math.max(0, indexOf(PET_IDS, look.pet ?? 'ninguna'));
  const speedIndex = Math.max(0, indexOf(SPIN_SPEEDS, normalizeSpinSpeed(look.spinSpeed)));
  const defaultSpeedIndex = SPIN_SPEEDS.indexOf(1);
  if (speedIndex !== defaultSpeedIndex) {
    out += ALPHABET[petIndex] + ALPHABET[speedIndex];
  } else if (petIndex > 0) {
    out += ALPHABET[petIndex];
  }
  return out;
}

/** Decode a 7-character token back to a full tree look, or null when invalid. */
export function decodePattern(code: string | undefined | null): TreeLook | null {
  if (!code || code.length < TOKEN_LEN || code.length > TOKEN_LEN + 2) return null;
  let pet: Pet = 'ninguna';
  let spinSpeed = 1;
  if (code.length >= TOKEN_LEN + 1) {
    const petDigit = LOOKUP[code[TOKEN_LEN]];
    if (petDigit === undefined || petDigit >= PET_IDS.length) return null;
    pet = PET_IDS[petDigit] ?? 'ninguna';
  }
  if (code.length === TOKEN_LEN + 2) {
    const speedDigit = LOOKUP[code[TOKEN_LEN + 1]];
    if (speedDigit === undefined || speedDigit >= SPIN_SPEEDS.length) return null;
    spinSpeed = SPIN_SPEEDS[speedDigit] ?? 1;
  }
  let value = 0;
  for (let i = 0; i < TOKEN_LEN; i += 1) {
    const digit = LOOKUP[code[i]];
    if (digit === undefined) return null;
    value = value * 64 + digit;
  }
  const checksumPart = value % 64;
  const payload = Math.floor(value / 64) % 4294967296;
  if (checksum(payload) !== checksumPart) return null;
  const version = payload >>> 30;
  if (version !== VERSION && version !== LEGACY_VERSION) return null;
  // Version 2 tokens never used the low two bits.
  if (version === LEGACY_VERSION && (payload & 0x03) !== 0) return null;

  const color = (payload >>> 26) & 0xf;
  const topper = (payload >>> 23) & 0x7;
  const lights = (payload >>> 21) & 0x3;
  const ornaments = (payload >>> 18) & 0x7;
  const floor = (payload >>> 15) & 0x7;
  const light = (payload >>> 12) & 0x7;
  const wall = (payload >>> 10) & 0x3;
  const garland = (payload >>> 8) & 0x3;
  const snow = (payload >>> 7) & 0x1;
  const bit6 = (payload >>> 6) & 0x1;
  const topperSize = (payload >>> 4) & 0x3;
  const treeType = (payload >>> 2) & 0x3;
  // v2: bit 6 was the blink flag and there was no spin/lightAnim choice.
  const spin = version === LEGACY_VERSION ? true : bit6 === 1;
  const lightAnim: LightAnim =
    version === LEGACY_VERSION ? (bit6 === 1 ? 'blink' : 'twinkle') : (LIGHT_ANIM_IDS[payload & 0x3] ?? 'twinkle');

  if (
    treeType >= TREE_TYPE_IDS.length ||
    color >= COLOR_IDS.length ||
    topper >= TOPPER_IDS.length ||
    topperSize >= TOPPER_SIZE_IDS.length ||
    lights >= LIGHT_IDS.length ||
    ornaments >= ORNAMENT_IDS.length ||
    floor >= FLOOR_IDS.length ||
    light >= SCENE_LIGHT_IDS.length ||
    wall >= WALL_IDS.length ||
    garland >= GARLAND_IDS.length
  ) {
    return null;
  }

  return {
    color: COLOR_IDS[color],
    treeType: TREE_TYPE_IDS[treeType],
    pet,
    topper: TOPPER_IDS[topper],
    topperSize: TOPPER_SIZE_IDS[topperSize],
    lights: LIGHT_IDS[lights],
    ornaments: ORNAMENT_IDS[ornaments],
    floor: FLOOR_IDS[floor],
    light: SCENE_LIGHT_IDS[light],
    wall: WALL_IDS[wall],
    garland: GARLAND_IDS[garland],
    snow: snow === 1,
    blink: lightAnim === 'blink',
    lightAnim,
    spin,
    spinSpeed,
  };
}

/** Short path for a pattern, e.g. /p/k3Xq9Az. */
export function patternPath(look: TreeLook): string {
  return `/p/${encodePattern(look)}`;
}

/** Absolute share URL for a look, optionally carrying the sender's name. */
export function patternUrl(look: TreeLook, from?: string): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const base = `${origin}${patternPath(look)}`;
  const name = (from ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 40);
  return name ? `${base}?from=${encodeURIComponent(name)}` : base;
}
