import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();

/** Names up to this length are written out in full; longer names become initials. */
const FULL_NAME_MAX = 9;
const MAX_TEXT_WIDTH = 198;

type TagLabel = {
  text: string;
  full: boolean;
};

function tagLabel(raw: string): TagLabel {
  const clean = raw.replace(/\s+/g, ' ').trim();
  if (!clean) return { text: 'T', full: false };

  const chars = Array.from(clean);
  if (chars.length <= FULL_NAME_MAX) return { text: clean, full: true };

  const words = clean.split(' ');
  if (words.length > 1) {
    const first = Array.from(words[0] ?? '')[0] ?? '';
    const last = Array.from(words[words.length - 1] ?? '')[0] ?? '';
    const initials = `${first}${last}`.toUpperCase();
    if (initials) return { text: initials, full: false };
  }

  return { text: chars.slice(0, 2).join('').toUpperCase(), full: false };
}

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawSparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, radius: number, color: string) {
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 4;
    const r = i % 2 === 0 ? radius : radius * 0.32;
    const x = cx + Math.cos(angle) * r;
    const y = cy + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

/** Editorial paper name card texture: short names in full, longer names as initials. */
export function initialsTexture(text: string): THREE.Texture {
  const label = tagLabel(text);
  const key = `nametag:${label.full ? 'full' : 'mono'}:${label.text}`;
  const hit = cache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  // 2x texture keeps the small 3D card crisp on high-DPI screens.
  c.width = 512;
  c.height = 360;
  const ctx = c.getContext('2d')!;
  ctx.scale(2, 2);

  // Warm paper with a soft top-to-bottom tone shift.
  const paper = ctx.createLinearGradient(0, 0, 0, 180);
  paper.addColorStop(0, '#fcf8ef');
  paper.addColorStop(1, '#eee4d2');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 256, 180);

  // Very light paper flecks so the card does not look flat.
  ctx.fillStyle = 'rgba(96, 73, 43, 0.055)';
  for (let i = 0; i < 42; i += 1) {
    const x = (i * 89 + 17) % 256;
    const y = (i * 57 + 29) % 180;
    const size = (i % 3) + 1;
    ctx.fillRect(x, y, size, size);
  }

  // Pine band with a thin brass pinline.
  ctx.fillStyle = '#22513d';
  ctx.fillRect(0, 0, 256, 5);
  ctx.fillStyle = '#c7a15a';
  ctx.fillRect(0, 5, 256, 1.5);

  // Hand-drawn inner frame.
  ctx.strokeStyle = 'rgba(34, 81, 61, 0.3)';
  ctx.lineWidth = 1.25;
  traceRoundedRect(ctx, 10, 13, 236, 154, 10);
  ctx.stroke();

  // Bottom brass-and-pine ornament: a wish sparkle between two hairlines.
  ctx.fillStyle = 'rgba(34, 81, 61, 0.32)';
  ctx.fillRect(70, 149.5, 38, 1.2);
  ctx.fillRect(148, 149.5, 38, 1.2);
  drawSparkle(ctx, 128, 150, 5.6, '#2c6b50');

  // Name in the site's handwritten accent face, auto-fitted to the card.
  ctx.fillStyle = '#1c222b';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const fontFor = (size: number) => `600 ${size}px "Edu VIC WA NT Hand Variable", "Segoe Print", "Bradley Hand", cursive`;
  let fontSize = label.full ? 78 : 108;
  ctx.font = fontFor(fontSize);
  const width = ctx.measureText(label.text).width;
  if (width > MAX_TEXT_WIDTH) {
    fontSize = Math.max(34, Math.floor((fontSize * MAX_TEXT_WIDTH) / width));
    ctx.font = fontFor(fontSize);
  }
  ctx.fillText(label.text, 128, label.full ? 85 : 87);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
}

/** A small folded name card leaning on the table in front of the plinth. */
export function NameTag({ name }: { name?: string }) {
  const label = (name || '').trim();
  const material = useMemo(() => {
    if (!label) return null;
    return new THREE.MeshStandardMaterial({
      map: initialsTexture(label),
      roughness: 0.84,
      metalness: 0,
      side: THREE.DoubleSide,
    });
  }, [label]);
  useEffect(() => () => material?.dispose(), [material]);
  if (!material) return null;
  return (
    <group position={[0.02, -0.085, 2.86]} rotation={[-0.34, 0.03, 0]}>
      <mesh material={material} castShadow>
        <planeGeometry args={[0.48, 0.3375]} />
      </mesh>
      {/* folded base so it reads as a standing tent card */}
      <mesh position={[0, -0.15, -0.035]} rotation={[Math.PI / 2 - 0.34, 0, 0]}>
        <planeGeometry args={[0.48, 0.09]} />
        <meshStandardMaterial color="#e9e1d2" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** Tiny paper gift tag with the sender's name or initials (shown to the tree owner only). */
export function GiftTag({ name, position }: { name: string; position: [number, number, number] }) {
  const label = name.trim();
  const material = useMemo(() => {
    if (!label) return null;
    return new THREE.MeshStandardMaterial({
      map: initialsTexture(label),
      roughness: 0.88,
      metalness: 0,
      side: THREE.DoubleSide,
    });
  }, [label]);
  useEffect(() => () => material?.dispose(), [material]);
  if (!material) return null;
  return (
    <group position={position} rotation={[0.1, -0.4, 0.08]}>
      <mesh material={material}>
        <planeGeometry args={[0.15, 0.105]} />
      </mesh>
      <mesh position={[0, 0.064, 0]}>
        <boxGeometry args={[0.006, 0.03, 0.006]} />
        <meshStandardMaterial color="#c9a567" roughness={0.4} metalness={0.6} />
      </mesh>
    </group>
  );
}
