import type { GiftData, GiftDraft } from '../types';
import { HOME_GIFTS } from './catalog';

export interface PlacedGift {
  id: string;
  gift: GiftDraft & Partial<GiftData>;
  position: [number, number, number];
  rotation: number;
  scale: number;
  delay: number;
  label?: string;
  spin: number;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function makeHomeGifts(): PlacedGift[] {
  return HOME_GIFTS.map((g, i) => ({
    id: g.id,
    gift: { shape: g.shape, material: g.material, color: g.color, ribbon: g.ribbon } as GiftDraft,
    position: [Math.sin(g.angle) * g.radius * 0.83, 0.014, Math.cos(g.angle) * g.radius * 0.83],
    rotation: g.rot,
    scale: g.scale * 0.93,
    delay: 0.72 + i * 0.085,
    spin: i % 2 === 0 ? 1 : -1,
  }));
}

export function makeTreeGifts(gifts: GiftData[], owner: boolean): PlacedGift[] {
  const visible = gifts.slice(0, 14);
  const n = visible.length;
  return visible.map((gift, i) => {
    const h = hashString(gift.id);
    const h2 = hashString(`${gift.id}:r`);
    const angle = n === 1 ? 0.08 : -1.34 + (i / (n - 1)) * 2.68 + (h - 0.5) * 0.08;
    const radius = (2.3 + h2 * 0.15) * 0.83;
    const scale = (0.9 + h * 0.16 + (gift.shape === 'plana' || gift.shape === 'sobre' ? 0.04 : 0)) * 0.93;
    return {
      id: gift.id,
      gift,
      position: [Math.sin(angle) * radius, 0.014, Math.cos(angle) * radius],
      rotation: angle * 0.72 + (h2 - 0.5) * 0.7,
      scale,
      delay: 0.58 + i * 0.075,
      label: owner && gift.from ? gift.from : undefined,
      spin: h > 0.5 ? 1 : -1,
    };
  });
}
