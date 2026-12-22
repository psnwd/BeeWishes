import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { Topper as TopperType, TopperSize } from '../types';
import { useSceneStore } from '../store/scene';
import { TREE_TOP } from './Tree';

/** Size presets relative to the seated default topper. */
const TOPPER_SCALE: Record<TopperSize, number> = { small: 0.68, medium: 1, large: 1.2 };
const BASE_ORNAMENT_SCALE = 0.9;
const STEM_H = 0.25;
const SEAT_OVERLAP = 0.045;

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

function easeOutBack(t: number) {
  const c1 = 1.18;
  const c3 = c1 + 1;
  const x = clamp01(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

function starShape(outer = 0.29, inner = 0.124): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

function heartShape(): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, -0.22);
  s.bezierCurveTo(-0.3, -0.03, -0.32, 0.2, -0.15, 0.24);
  s.bezierCurveTo(-0.055, 0.26, 0, 0.18, 0, 0.12);
  s.bezierCurveTo(0, 0.18, 0.055, 0.26, 0.15, 0.24);
  s.bezierCurveTo(0.32, 0.2, 0.3, -0.03, 0, -0.22);
  return s;
}

function moonShape(): THREE.Shape {
  // A single closed crescent outline (no hole paths, so triangulation stays clean).
  const s = new THREE.Shape();
  const R = 0.25;
  const r = 0.212;
  const cx = 0.128;
  s.absarc(0, 0, R, Math.PI * 0.35, Math.PI * 1.65, false);
  const start = -Math.PI * 0.495;
  s.lineTo(cx + r * Math.cos(start), r * Math.sin(start));
  s.absarc(cx, 0, r, start, Math.PI * 0.495, true);
  s.closePath();
  return s;
}

function makeShapeGeometry(kind: TopperType): THREE.BufferGeometry | null {
  if (kind === 'rombo') {
    const geo = new THREE.OctahedronGeometry(0.23, 0);
    geo.scale(0.88, 1.58, 0.88);
    geo.computeVertexNormals();
    return geo;
  }
  if (kind === 'estrella') {
    const geo = new THREE.ExtrudeGeometry(starShape(), {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.024,
      bevelSegments: 4,
      curveSegments: 18,
    });
    geo.center();
    return geo;
  }
  if (kind === 'corazon') {
    const geo = new THREE.ExtrudeGeometry(heartShape(), {
      depth: 0.07,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.022,
      bevelSegments: 4,
      curveSegments: 16,
    });
    geo.center();
    return geo;
  }
  if (kind === 'luna') {
    const geo = new THREE.ExtrudeGeometry(moonShape(), {
      depth: 0.065,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 24,
    });
    geo.center();
    return geo;
  }
  return null;
}

export function Topper({ topper, topperSize = 'medium', topY }: { topper: TopperType; topperSize?: TopperSize; topY?: number }) {
  const spinRef = useRef<THREE.Group | null>(null);
  const lightRef = useRef<THREE.PointLight | null>(null);
  const startRef = useRef<number | null>(null);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);

  const gold = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#c99b4e',
        metalness: 0.74,
        roughness: 0.27,
        clearcoat: 0.7,
        clearcoatRoughness: 0.16,
        envMapIntensity: 1.3,
        emissive: new THREE.Color('#5a370b'),
        emissiveIntensity: 0.14,
        flatShading: topper === 'rombo',
      }),
    [topper],
  );

  const geometry = useMemo(() => makeShapeGeometry(topper), [topper]);

  // Distance from the shape's centre down to its contact point ON THE AXIS (x = 0).
  // Using the bounding-box bottom would seat a star on its outer leg tips instead of
  // its inner notch, leaving the centre floating above the stem.
  const bottomOffset = useMemo(() => {
    switch (topper) {
      case 'rombo':
        return 0.23 * 1.58; // bottom vertex sits on the axis
      case 'estrella':
        return 0.124 + 0.024; // inner bottom notch + bevel
      case 'corazon':
        return 0.22 + 0.022; // bottom point + bevel
      case 'luna':
        return 0.25 + 0.02; // outer arc bottom
      case 'flor':
        return 0.078; // central sphere bottom; petals wrap around the stem
      default: {
        if (!geometry) return 0.25;
        geometry.computeBoundingBox();
        const bb = geometry.boundingBox;
        return bb ? Math.max(0.05, -bb.min.y) : 0.25;
      }
    }
  }, [geometry, topper]);
  // Ornament centre: its axial contact point tucks slightly over the stem top, so
  // every shape and size stays physically seated on the brass pick.
  const ornamentY = STEM_H + bottomOffset - SEAT_OVERLAP;
  const sizeScale = TOPPER_SCALE[topperSize] ?? 1;

  useEffect(() => {
    return () => {
      geometry?.dispose();
      gold.dispose();
    };
  }, [geometry, gold]);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    const intro = reducedMotion ? 1 : clamp01((local - 0.92) / 0.85);
    const pop = reducedMotion ? 1 : easeOutBack(intro);

    const spin = spinRef.current;
    if (spin) {
      spin.scale.setScalar(BASE_ORNAMENT_SCALE * Math.max(0.0001, pop));
      spin.position.y = ornamentY + (pop - 1) * 0.35;
      if (reducedMotion) {
        spin.rotation.set(0, 0, 0);
      } else {
        // Gentle face-forward sway instead of a continuous coin-spin, so flat shapes
        // (star, moon, heart) always read as aligned on the stem.
        spin.rotation.y = (1 - easeOutCubic(intro)) * -0.85 + Math.sin(t * 0.45) * 0.3;
        spin.rotation.x = 0.025 + Math.sin(t * 0.31) * 0.015;
        spin.rotation.z = Math.sin(t * 0.37 + 0.6) * 0.022;
      }
    }
    if (lightRef.current) {
      const glow = reducedMotion ? 1 : clamp01((local - 0.92) / 0.6);
      lightRef.current.intensity = (0.22 + Math.sin(t * 1.6) * 0.06) * glow;
    }
  });

  return (
    <group position={[0, (topY ?? TREE_TOP) - 0.13, 0]} scale={sizeScale}>
      {/* Brass pick + collar seat the topper firmly in the crown; scaling keeps the seat fixed. */}
      <mesh position={[0, 0.0375, 0]} material={gold}>
        <cylinderGeometry args={[0.085, 0.105, 0.075, 20]} />
      </mesh>
      <mesh position={[0, STEM_H / 2, 0]} material={gold}>
        <cylinderGeometry args={[0.036, 0.052, STEM_H, 16]} />
      </mesh>
      <group ref={spinRef} position={[0, ornamentY, 0]} scale={BASE_ORNAMENT_SCALE}>
        {topper === 'flor' ? (
          <group>
            {Array.from({ length: 6 }).map((_, i) => {
              const a = (i / 6) * Math.PI * 2;
              return (
                <mesh
                  key={i}
                  position={[Math.cos(a) * 0.142, Math.sin(a) * 0.142, 0]}
                  rotation={[0, 0, a]}
                  scale={[1.25, 0.72, 0.34]}
                  material={gold}
                >
                  <sphereGeometry args={[0.105, 18, 12]} />
                </mesh>
              );
            })}
            <mesh material={gold}>
              <sphereGeometry args={[0.078, 20, 14]} />
            </mesh>
          </group>
        ) : geometry ? (
          <mesh geometry={geometry} receiveShadow material={gold} />
        ) : null}
      </group>
      <pointLight ref={lightRef} position={[0, ornamentY, 0.32]} color="#ffd89a" intensity={0.22} distance={3.4} decay={2} />
    </group>
  );
}
