const TREE_RE = /^[23456789abcdefghjkmnpqrstuvwxyz]{6}$/;
const TREE_ANY_RE = /^[23456789abcdefghjkmnpqrstuvwxyz]+$/;
const KEY_RE = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]{8}$/;
const KEY_ANY_RE = /^[23456789ABCDEFGHJKLMNPQRSTUVWXYZ]+$/;

export function normalizeTreeId(raw: string): string {
  return raw.trim().replace(/[^a-z0-9]/gi, '').toLowerCase();
}

export function normalizeOwnerKey(raw: string): string {
  return raw.trim().replace(/[^a-z0-9]/gi, '').toUpperCase();
}

export function formatOwnerKey(raw: string): string {
  const digits = normalizeOwnerKey(raw);
  return digits.length > 4 ? `${digits.slice(0, 4)}-${digits.slice(4)}` : digits;
}

export function isValidTreeId(raw: string): boolean {
  return TREE_RE.test(raw);
}

export function isValidTreeChars(raw: string): boolean {
  return TREE_ANY_RE.test(raw);
}

export function isValidOwnerKey(raw: string): boolean {
  return KEY_RE.test(normalizeOwnerKey(raw));
}

export function isValidOwnerChars(raw: string): boolean {
  return KEY_ANY_RE.test(normalizeOwnerKey(raw));
}

export interface ParsedCodeInput {
  treeId: string;
  ownerKey: string;
  source: 'url' | 'text';
}

/** Accepts a full share link (/a/<id>?k=<key> or /t/<id>?k=<key>), or loose codes. */
export function parseCodeInput(input: string): ParsedCodeInput {
  const raw = input.trim();
  const urlMatch = raw.match(/\/(?:a|t)\/([a-z0-9]+)(?:\?[^\s#]*)?/i);
  if (urlMatch) {
    let key = '';
    const kMatch = raw.match(/[?&]k=([A-Za-z0-9%-]+)/);
    if (kMatch) {
      try {
        key = decodeURIComponent(kMatch[1]);
      } catch {
        key = kMatch[1];
      }
    }
    return { treeId: urlMatch[1].toLowerCase(), ownerKey: normalizeOwnerKey(key), source: 'url' };
  }
  const stripped = raw.replace(/[^a-z0-9]/gi, '');
  // Access codes use the uppercase-friendly alphabet; tree codes are ambiguous with it,
  // so length decides when only one code was pasted.
  if (stripped.length === 8 && KEY_ANY_RE.test(stripped.toUpperCase())) {
    return { treeId: '', ownerKey: normalizeOwnerKey(stripped), source: 'text' };
  }
  if (stripped.length > 8) {
    return { treeId: input, ownerKey: '', source: 'text' };
  }
  return { treeId: stripped.toLowerCase(), ownerKey: '', source: 'text' };
}

/** Local midnight on December 25, in the visitor's timezone. */
export function upcomingChristmas(): Date {
  const now = new Date();
  const d = new Date(now.getFullYear(), 11, 25, 0, 0, 0, 0);
  if (now.getTime() - d.getTime() > 24 * 60 * 60 * 1000) d.setFullYear(d.getFullYear() + 1);
  return d;
}

export function defaultUnlockAt(): string {
  return upcomingChristmas().toISOString();
}

export function timeUntil(iso: string, now = Date.now()) {
  const diff = Math.max(0, Date.parse(iso) - now);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1_000);
  return { diff, days, hours, minutes, seconds };
}
