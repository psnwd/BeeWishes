import { useEffect, useMemo } from 'react';
import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();

/** Small editorial paper card texture with a single initial (or 2-letter monogram). */
export function initialsTexture(text: string): THREE.Texture {
  const clean = text.trim().slice(0, 2).toUpperCase() || 'T';
  const key = `initials:${clean}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 180;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f5f1e8';
  ctx.fillRect(0, 0, 256, 180);
  ctx.fillStyle = '#1b1b23';
  ctx.fillRect(0, 0, 256, 8);
  ctx.fillRect(18, 154, 220, 2);
  ctx.fillStyle = '#1b1b23';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const size = clean.length > 1 ? 92 : 116;
  ctx.font = `600 ${size}px "Edu VIC WA NT Hand Variable", "Segoe Print", cursive`;
  ctx.fillText(clean, 128, 84);
  ctx.fillStyle = '#2f7455';
  ctx.beginPath();
  ctx.arc(128, 136, 4.5, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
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
      roughness: 0.86,
      metalness: 0,
      side: THREE.DoubleSide,
    });
  }, [label]);
  useEffect(() => () => material?.dispose(), [material]);
  if (!material) return null;
  return (
    <group position={[0.02, -0.085, 2.86]} rotation={[-0.34, 0.03, 0]}>
      <mesh material={material} castShadow>
        <planeGeometry args={[0.42, 0.295]} />
      </mesh>
      {/* folded base so it reads as a standing tent card */}
      <mesh position={[0, -0.15, -0.035]} rotation={[Math.PI / 2 - 0.34, 0, 0]}>
        <planeGeometry args={[0.42, 0.09]} />
        <meshStandardMaterial color="#e9e1d2" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

/** Tiny paper gift tag with the sender's initials (shown to the tree owner only). */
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


