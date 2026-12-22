import type { Locale, SavedTreeInfo, SentGift } from '../types';

const PREFIX = 'beewishes:';

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage can be unavailable in private modes */
  }
}

export function saveOwnedTree(id: string, key: string, info: SavedTreeInfo) {
  write(`owner:${id}`, key);
  write(`mytree:${id}`, info);
}

export function getOwnerKey(id: string): string {
  return read<string>(`owner:${id}`, '');
}

export function getTreeInfo(id: string): SavedTreeInfo | null {
  return read<SavedTreeInfo | null>(`mytree:${id}`, null);
}

export function listMyTrees(): { id: string; key: string; info: SavedTreeInfo | null }[] {
  const ids = new Set<string>();
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const k = localStorage.key(i);
      if (k && k.startsWith(`${PREFIX}owner:`)) ids.add(k.slice(`${PREFIX}owner:`.length));
    }
  } catch {
    /* ignore */
  }
  return [...ids]
    .map((id) => ({ id, key: getOwnerKey(id), info: getTreeInfo(id) }))
    .sort((a, b) => (b.info?.at ?? '').localeCompare(a.info?.at ?? ''));
}

export function forgetTree(id: string) {
  try {
    localStorage.removeItem(`${PREFIX}owner:${id}`);
    localStorage.removeItem(`${PREFIX}mytree:${id}`);
  } catch {
    /* ignore */
  }
}

export function getOpenedGifts(id: string): Set<string> {
  return new Set(read<string[]>(`opened:${id}`, []));
}

export function markGiftOpened(id: string, giftId: string) {
  const set = getOpenedGifts(id);
  set.add(giftId);
  write(`opened:${id}`, [...set]);
}

export function getSentGifts(id: string): SentGift[] {
  const value = read<SentGift[] | Record<string, SentGift>>(`sent:${id}`, []);
  if (Array.isArray(value)) return value;
  return Object.values(value ?? {});
}

export function saveSentGift(id: string, gift: SentGift) {
  const list = getSentGifts(id).filter((g) => g.giftId !== gift.giftId);
  list.push(gift);
  write(`sent:${id}`, list);
}

export function removeSentGift(id: string, giftId: string) {
  write(`sent:${id}`, getSentGifts(id).filter((g) => g.giftId !== giftId));
}

const SUPPORTED_LOCALES: Locale[] = ['en', 'es', 'pt', 'fr', 'de', 'it', 'ja', 'zh', 'ko', 'hi', 'ru', 'tr', 'vi', 'id'];

export function getStoredLocale(): Locale | null {
  const v = read<string>('lang', '');
  return SUPPORTED_LOCALES.includes(v as Locale) ? (v as Locale) : null;
}

export function storeLocale(lang: Locale) {
  write('lang', lang);
  try {
    document.cookie = `beewishes-lang=${lang}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    /* ignore */
  }
}

export function detectLocale(): Locale {
  const stored = getStoredLocale();
  if (stored) return stored;
  const nav = (navigator.language || 'en').toLowerCase();
  if (nav.startsWith('es')) return 'es';
  if (nav.startsWith('pt')) return 'pt';
  if (nav.startsWith('fr')) return 'fr';
  if (nav.startsWith('de')) return 'de';
  if (nav.startsWith('it')) return 'it';
  if (nav.startsWith('ja')) return 'ja';
  if (nav.startsWith('zh')) return 'zh';
  if (nav.startsWith('ko')) return 'ko';
  if (nav.startsWith('hi')) return 'hi';
  if (nav.startsWith('ru')) return 'ru';
  if (nav.startsWith('tr')) return 'tr';
  if (nav.startsWith('vi')) return 'vi';
  if (nav.startsWith('id') || nav.startsWith('in')) return 'id';
  return 'en';
}

export function getSoundSetting(): boolean {
  return read<boolean>('sound', false);
}

export function storeSoundSetting(on: boolean) {
  write('sound', on);
}

/** Default master volume: quiet background level (20%), never loud on first play. */
export const DEFAULT_SOUND_VOLUME = 0.2;

export function getVolumeSetting(): number {
  const raw = read<unknown>('volume', DEFAULT_SOUND_VOLUME);
  const n = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isFinite(n)) return DEFAULT_SOUND_VOLUME;
  return Math.min(1, Math.max(0, Math.round(n * 100) / 100));
}

export function storeVolumeSetting(volume: number) {
  write('volume', Math.min(1, Math.max(0, Math.round(volume * 100) / 100)));
}
