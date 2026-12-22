import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { GiftBox } from './Gift';
import { GiftTag } from './NameTag';
import { useSceneStore } from '../store/scene';
import type { PlacedGift } from '../lib/giftLayout';

export type { PlacedGift } from '../lib/giftLayout';

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function easeOutQuint(t: number) {
  return 1 - Math.pow(1 - clamp01(t), 5);
}

interface GiftInstanceProps extends PlacedGift {
  index: number;
  interactive: boolean;
  leaving?: boolean;
  onSelect?: (item: PlacedGift) => void;
}

function GiftInstance({ id, gift, position, rotation, scale, delay, spin, index, interactive, leaving = false, onSelect, label }: GiftInstanceProps) {
  const outerRef = useRef<THREE.Group | null>(null);
  const innerRef = useRef<THREE.Group | null>(null);
  const startRef = useRef<number | null>(null);
  const exitRef = useRef(0);
  const hovered = useSceneStore((s) => s.hoveredGift === id);
  const setHovered = useSceneStore((s) => s.setHoveredGift);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const hoverK = useRef(0);

  const giftHeight = useMemo(() => {
    if (gift.shape === 'alta') return 0.72;
    if (gift.shape === 'plana' || gift.shape === 'sobre') return 0.4;
    if (gift.shape === 'sombrerera' || gift.shape === 'petardo') return 0.5;
    if (gift.shape === 'bolsa') return 0.68;
    return 0.58;
  }, [gift.shape]);

  useEffect(() => {
    return () => {
      if (interactive) document.body.style.cursor = '';
    };
  }, [interactive]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    const outer = outerRef.current;
    const inner = innerRef.current;
    if (!outer || !inner) return;

    // Removed gift: lift off the plinth, spin away and shrink out in under a second.
    if (leaving) {
      exitRef.current = Math.min(1, exitRef.current + delta * 2.6);
      const e = easeOutCubic(exitRef.current);
      outer.visible = exitRef.current < 1;
      outer.position.set(position[0], position[1] + e * 0.62, position[2]);
      outer.rotation.y = rotation + e * 1.9;
      outer.scale.setScalar(Math.max(0.0001, scale * (1 - e)));
      inner.rotation.z = e * 0.25;
      return;
    }

    const dur = 0.8;
    const raw = reducedMotion ? 1 : clamp01((local - delay) / dur);
    const yEase = easeOutQuint(raw);
    const dropHeight = 2.5 + (index % 3) * 0.28;
    const targetY = position[1];
    const bob = reducedMotion ? 0 : Math.sin(t * 0.8 + index * 0.7) * 0.006;

    const hoverTarget = interactive && hovered ? 1 : 0;
    hoverK.current += (hoverTarget - hoverK.current) * (1 - Math.exp(-delta * 12));

    outer.position.set(position[0], targetY + (1 - yEase) * dropHeight + hoverK.current * 0.035, position[2]);
    outer.rotation.y = rotation + (1 - easeOutCubic(raw)) * spin * 0.9;
    const s = scale * (1 + hoverK.current * 0.085);
    outer.scale.setScalar(Math.max(0.0001, s));
    outer.visible = raw > 0.001;
    inner.position.y = bob;
    inner.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.7 + index) * 0.006;
  });

  const handleOver = (e: { stopPropagation: () => void }) => {
    if (!interactive) return;
    e.stopPropagation();
    setHovered(id);
    document.body.style.cursor = 'pointer';
  };
  const handleOut = (e: { stopPropagation: () => void }) => {
    if (!interactive) return;
    e.stopPropagation();
    if (useSceneStore.getState().hoveredGift === id) setHovered(null);
    document.body.style.cursor = '';
  };
  const handleClick = (e: { stopPropagation: () => void }) => {
    if (!interactive) return;
    e.stopPropagation();
    setHovered(null);
    document.body.style.cursor = '';
    onSelect?.({ id, gift, position, rotation, scale, delay, spin, label });
  };

  return (
    <group ref={outerRef} position={position} scale={scale} visible={false}>
      <GiftBox ref={innerRef} gift={gift} />
      {label && <GiftTag name={label} position={[0.17, giftHeight * 0.62, 0.2]} />}
      {interactive && (
        <mesh position={[0, giftHeight / 2, 0]} onPointerOver={handleOver} onPointerOut={handleOut} onClick={handleClick}>
          <boxGeometry args={[0.82, giftHeight + 0.26, 0.82]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      )}
    </group>
  );
}

export function Gifts({
  items,
  interactive = false,
  onSelect,
}: {
  items: PlacedGift[];
  interactive?: boolean;
  onSelect?: (item: PlacedGift) => void;
}) {
  const [leaving, setLeaving] = useState<PlacedGift[]>([]);
  const prevRef = useRef<PlacedGift[]>(items);

  // Keep removed gifts around briefly so they can lift off instead of popping out.
  useEffect(() => {
    const prev = prevRef.current;
    prevRef.current = items;
    const nextIds = new Set(items.map((i) => i.id));
    const removed = prev.filter((p) => !nextIds.has(p.id));
    if (!removed.length) return;
    setLeaving((list) => [...list.filter((x) => !removed.some((r) => r.id === x.id)), ...removed]);
    const timer = window.setTimeout(() => {
      setLeaving((list) => list.filter((x) => !removed.some((r) => r.id === x.id)));
    }, 520);
    return () => window.clearTimeout(timer);
  }, [items]);

  const leavingIds = new Set(leaving.map((l) => l.id));
  const visible = [...items, ...leaving.filter((l) => !items.some((i) => i.id === l.id))];

  return (
    <group>
      {visible.map((item, i) => (
        <GiftInstance
          key={item.id}
          {...item}
          index={i}
          interactive={interactive && !leavingIds.has(item.id)}
          leaving={leavingIds.has(item.id)}
          onSelect={onSelect}
        />
      ))}
    </group>
  );
}
