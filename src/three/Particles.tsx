import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { softDotTexture } from './textures';
import { useSceneStore } from '../store/scene';

export function Snow() {
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const layers = useMemo(() => {
    const mobile = typeof window !== 'undefined' && window.innerWidth < 700;
    const rand = (seed: number) => {
      let s = seed;
      return () => {
        s = (s * 16807) % 2147483647;
        return (s - 1) / 2147483646;
      };
    };
    const build = (count: number, area: [number, number, number, number], seed: number) => {
      const r = rand(seed);
      const pos = new Float32Array(count * 3);
      const speed = new Float32Array(count);
      const phase = new Float32Array(count);
      const drift = new Float32Array(count);
      for (let i = 0; i < count; i += 1) {
        const x = (r() - 0.5) * area[0];
        const y = r() * area[1];
        const z = area[2] + r() * (area[3] - area[2]);
        pos[i * 3] = x;
        pos[i * 3 + 1] = y;
        pos[i * 3 + 2] = z;
        speed[i] = 0.55 + r() * 0.85;
        phase[i] = r() * Math.PI * 2;
        drift[i] = 0.25 + r() * 0.75;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      return { geo, base: pos.slice(), speed, phase, drift, count };
    };
    return [build(mobile ? 110 : 210, [19, 11.5, -5.6, 3.5], 17), build(mobile ? 16 : 28, [16, 11, -4, 4.5], 91)];
  }, []);

  useEffect(() => {
    return () => layers.forEach((l) => l.geo.dispose());
  }, [layers]);

  useFrame((state, delta) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    layers.forEach((layer, li) => {
      const attr = layer.geo.getAttribute('position') as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const { base, speed, phase, drift, count } = layer;
      for (let i = 0; i < count; i += 1) {
        const y = arr[i * 3 + 1] - speed[i] * dt * (li === 0 ? 1 : 0.55);
        // Re-enter just above the visible frame so snow keeps falling steadily.
        arr[i * 3 + 1] = y < -0.25 ? 10.8 + ((base[i * 3 + 1] * 7) % 1.2) : y;
        arr[i * 3] = base[i * 3] + Math.sin(t * 0.32 * drift[i] + phase[i]) * (0.45 + drift[i] * 0.5) + t * 0.06 * (li === 0 ? 1 : 0.25);
        arr[i * 3 + 2] = base[i * 3 + 2] + Math.cos(t * 0.2 + phase[i]) * 0.18;
      }
      attr.needsUpdate = true;
    });
  });

  return (
    <group>
      {/* Soft shadow halo so white flakes read against a light paper wall */}
      <points geometry={layers[0].geo} renderOrder={4} frustumCulled={false}>
        <pointsMaterial
          map={softDotTexture()}
          size={0.2}
          sizeAttenuation
          transparent
          opacity={0.16}
          depthWrite={false}
          color="#655b4d"
          toneMapped={false}
        />
      </points>
      <points geometry={layers[0].geo} renderOrder={5} frustumCulled={false}>
        <pointsMaterial
          map={softDotTexture()}
          size={0.12}
          sizeAttenuation
          transparent
          opacity={0.82}
          depthWrite={false}
          color="#ffffff"
          toneMapped={false}
        />
      </points>
      {/* Closer, out-of-focus bokeh flakes */}
      <points geometry={layers[1].geo} renderOrder={3} frustumCulled={false}>
        <pointsMaterial
          map={softDotTexture()}
          size={0.32}
          sizeAttenuation
          transparent
          opacity={0.16}
          depthWrite={false}
          color="#ffffff"
          toneMapped={false}
        />
      </points>
    </group>
  );
}

export function DustMotes() {
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const data = useMemo(() => {
    const count = typeof window !== 'undefined' && window.innerWidth < 700 ? 24 : 36;
    let s = 1337;
    const rand = () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
    const pos = new Float32Array(count * 3);
    const base = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const speed = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const angle = rand() * Math.PI * 2;
      const r = 1.0 + rand() * 3.4;
      const x = Math.sin(angle) * r;
      const y = 0.25 + rand() * 4.9;
      const z = Math.cos(angle) * r * 0.9;
      pos[i * 3] = base[i * 3] = x;
      pos[i * 3 + 1] = base[i * 3 + 1] = y;
      pos[i * 3 + 2] = base[i * 3 + 2] = z;
      phase[i] = rand() * Math.PI * 2;
      speed[i] = 0.15 + rand() * 0.35;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo, base, phase, speed, count };
  }, []);

  useEffect(() => () => data.geo.dispose(), [data]);

  useFrame((state) => {
    if (reducedMotion) return;
    const t = state.clock.elapsedTime;
    const attr = data.geo.getAttribute('position') as THREE.BufferAttribute;
    const arr = attr.array as Float32Array;
    for (let i = 0; i < data.count; i += 1) {
      const p = data.phase[i];
      arr[i * 3] = data.base[i * 3] + Math.sin(t * data.speed[i] + p) * 0.45;
      arr[i * 3 + 1] = data.base[i * 3 + 1] + Math.sin(t * data.speed[i] * 0.8 + p * 1.7) * 0.35;
      arr[i * 3 + 2] = data.base[i * 3 + 2] + Math.cos(t * data.speed[i] * 0.65 + p) * 0.35;
    }
    attr.needsUpdate = true;
  });

  return (
    <points geometry={data.geo} renderOrder={3} frustumCulled={false}>
      <pointsMaterial
        map={softDotTexture()}
        size={0.05}
        sizeAttenuation
        transparent
        opacity={0.24}
        depthWrite={false}
        color="#d9a35c"
        toneMapped={false}
      />
    </points>
  );
}

export function SparkleBurst() {
  const burst = useSceneStore((s) => s.burst);
  const COUNT = 40;
  const data = useMemo(() => {
    const pos = new Float32Array(COUNT * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return { geo, pos };
  }, []);
  const velocities = useRef<Float32Array>(new Float32Array(COUNT * 3));
  const ageRef = useRef(999);
  const originRef = useRef<[number, number, number]>([0, 1, 0]);
  const colorRef = useRef('#ffd690');
  const matRef = useRef<THREE.PointsMaterial | null>(null);
  const pointsRef = useRef<THREE.Points | null>(null);

  useEffect(() => {
    if (!burst) return;
    ageRef.current = 0;
    originRef.current = burst.position;
    colorRef.current = burst.color;
    if (matRef.current) matRef.current.color.set(burst.color).lerp(new THREE.Color('#fff4d8'), 0.45);
    const v = velocities.current;
    let seed = 4242 + Math.floor(burst.id % 1000);
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < COUNT; i += 1) {
      const angle = rand() * Math.PI * 2;
      const up = 0.5 + rand() * 2.0;
      const spread = 0.4 + rand() * 1.5;
      v[i * 3] = Math.cos(angle) * spread;
      v[i * 3 + 1] = up;
      v[i * 3 + 2] = Math.sin(angle) * spread;
      data.pos[i * 3] = burst.position[0];
      data.pos[i * 3 + 1] = burst.position[1];
      data.pos[i * 3 + 2] = burst.position[2];
    }
    data.geo.getAttribute('position').needsUpdate = true;
    if (pointsRef.current) pointsRef.current.visible = true;
  }, [burst, data]);

  useFrame((_state, delta) => {
    if (ageRef.current > 1.4) {
      if (pointsRef.current) pointsRef.current.visible = false;
      return;
    }
    const dt = Math.min(delta, 0.05);
    ageRef.current += dt;
    const t = ageRef.current;
    const v = velocities.current;
    const pos = data.pos;
    for (let i = 0; i < COUNT; i += 1) {
      const drag = Math.exp(-t * 1.4);
      v[i * 3 + 1] -= 2.2 * dt;
      pos[i * 3] += v[i * 3] * dt * drag;
      pos[i * 3 + 1] += v[i * 3 + 1] * dt * drag;
      pos[i * 3 + 2] += v[i * 3 + 2] * dt * drag;
      // tiny twinkle orbit
      pos[i * 3] += Math.sin(t * 12 + i) * 0.0005;
      if (pos[i * 3 + 1] < 0.02) pos[i * 3 + 1] = 0.02;
    }
    data.geo.getAttribute('position').needsUpdate = true;
    if (matRef.current) {
      matRef.current.opacity = Math.max(0, 1 - t / 1.4) * 0.95;
      matRef.current.size = 0.16 + Math.sin(t * 5) * 0.02;
    }
  });

  useEffect(() => () => data.geo.dispose(), [data]);

  return (
    <points ref={pointsRef} geometry={data.geo} visible={false} renderOrder={8} frustumCulled={false}>
      <pointsMaterial
        ref={matRef}
        map={softDotTexture()}
        size={0.17}
        sizeAttenuation
        transparent
        opacity={0}
        depthWrite={false}
        color="#b9762f"
        toneMapped={false}
      />
    </points>
  );
}
