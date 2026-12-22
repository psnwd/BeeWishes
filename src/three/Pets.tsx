import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { Pet as PetType } from '../types';
import { useSceneStore } from '../store/scene';

/** Matches Props.tsx's tabletop height. */
const TABLE_Y = -0.235;
/** On the oak tabletop to the right of the plinth, between gifts and candle. */
const PET_SPOT: [number, number, number] = [2.4, TABLE_Y + 0.004, 1.72];
const PET_YAW = -0.34;
const PET_SCALE: Record<Exclude<PetType, 'ninguna'>, number> = {
  gato: 0.82,
  perro: 0.86,
  conejo: 0.76,
  zorro: 0.82,
};

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

function easeOutBack(t: number) {
  const c1 = 1.16;
  const c3 = c1 + 1;
  const x = clamp01(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - clamp01(t), 3);
}

/** Quick double-eyelid blink every few seconds. */
function blinkAt(t: number, offset: number) {
  const cycle = (t * 0.205 + offset) % 1;
  if (cycle < 0.925) return 0;
  const k = (cycle - 0.925) / 0.075;
  return Math.sin(k * Math.PI);
}

function useMat(color: string, roughness = 0.82, metalness = 0) {
  const mat = useMemo(
    () => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: 0.45 }),
    [color, roughness, metalness],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  return mat;
}

function usePetGeometries() {
  const geos = useMemo(() => {
    // Flat face forward: a 4-sided cone rotated 45° reads as a clean triangle
    // from the camera, so inner ears and dark tips line up with the outer ear.
    const cone4 = new THREE.ConeGeometry(1, 1, 4);
    cone4.rotateY(Math.PI / 4);
    return {
      sphere: new THREE.SphereGeometry(1, 20, 14),
      cone4,
      torus: new THREE.TorusGeometry(1, 0.12, 10, 28),
    };
  }, []);
  useEffect(
    () => () => {
      geos.sphere.dispose();
      geos.cone4.dispose();
      geos.torus.dispose();
    },
    [geos],
  );
  return geos;
}

/** Smooth tapered tube along a Catmull-Rom curve, used for tails. */
function buildTaperedTube(
  points: [number, number, number][],
  radii: number[],
  tubularSegments = 22,
  radialSegments = 12,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  curve.arcLengthDivisions = 100;
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const point = new THREE.Vector3();
  const normal = new THREE.Vector3();
  for (let j = 0; j <= tubularSegments; j += 1) {
    const t = j / tubularSegments;
    curve.getPointAt(t, point);
    const N = frames.normals[j];
    const B = frames.binormals[j];
    const ft = t * (radii.length - 1);
    const i0 = Math.floor(ft);
    const i1 = Math.min(radii.length - 1, i0 + 1);
    const radius = radii[i0] + (radii[i1] - radii[i0]) * (ft - i0);
    for (let i = 0; i <= radialSegments; i += 1) {
      const v = (i / radialSegments) * Math.PI * 2;
      const sin = Math.sin(v);
      const cos = -Math.cos(v);
      normal.set(cos * N.x + sin * B.x, cos * N.y + sin * B.y, cos * N.z + sin * B.z).normalize();
      normals.push(normal.x, normal.y, normal.z);
      positions.push(point.x + radius * normal.x, point.y + radius * normal.y, point.z + radius * normal.z);
      uvs.push(t, i / radialSegments);
    }
  }
  for (let j = 1; j <= tubularSegments; j += 1) {
    for (let i = 1; i <= radialSegments; i += 1) {
      const a = (radialSegments + 1) * (j - 1) + (i - 1);
      const b = (radialSegments + 1) * j + (i - 1);
      const c = (radialSegments + 1) * j + i;
      const d = (radialSegments + 1) * (j - 1) + i;
      indices.push(a, b, d, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/** Fine paper-white whiskers, local to a pet's head pivot. */
function Whiskers({ mat }: { mat: THREE.LineBasicMaterial }) {
  const geo = useMemo(() => {
    const pts: number[] = [];
    for (const side of [-1, 1]) {
      const rows: [number, number, number, number, number, number][] = [
        [0.085, 0.078, 0.2, 0.245, 0.098, 0.165],
        [0.085, 0.062, 0.205, 0.25, 0.055, 0.17],
        [0.085, 0.046, 0.2, 0.232, 0.014, 0.175],
      ];
      for (const [x1, y1, z1, x2, y2, z2] of rows) {
        pts.push(side * x1, y1, z1, side * x2, y2, z2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    return g;
  }, []);
  useEffect(() => () => geo.dispose(), [geo]);
  return <lineSegments geometry={geo} material={mat} />;
}

function Eye({
  groupRef,
  x,
  y,
  z,
  eyeMat,
  shineMat,
  scale = [0.028, 0.036, 0.018],
  g,
}: {
  groupRef: { current: THREE.Group | null };
  x: number;
  y: number;
  z: number;
  eyeMat: THREE.Material;
  shineMat: THREE.Material;
  scale?: [number, number, number];
  g: ReturnType<typeof usePetGeometries>;
}) {
  return (
    <group
      ref={(el) => {
        groupRef.current = el;
      }}
      position={[x, y, z]}
    >
      <mesh geometry={g.sphere} material={eyeMat} scale={scale} />
      <mesh
        geometry={g.sphere}
        material={shineMat}
        position={[scale[0] * 0.28, scale[1] * 0.32, scale[2] * 0.92]}
        scale={[scale[0] * 0.34, scale[1] * 0.3, scale[2] * 0.42]}
      />
    </group>
  );
}

/* ---------------------------------- Cat ---------------------------------- */

function Cat() {
  const g = usePetGeometries();
  const bodyMat = useMat('#c88752', 0.8);
  const creamMat = useMat('#f4e8d8', 0.88);
  const earMat = useMat('#dd9b90', 0.84);
  const darkMat = useMat('#2a211b', 0.22);
  const shineMat = useMat('#fff8ec', 0.3);
  const whiskerMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#fff7e8', transparent: true, opacity: 0.55 }),
    [],
  );
  useEffect(() => () => whiskerMat.dispose(), [whiskerMat]);
  const tailGeo = useMemo(
    () =>
      buildTaperedTube(
        [
          [0.02, 0, 0],
          [-0.085, -0.008, 0.035],
          [-0.17, -0.02, 0.09],
          [-0.225, -0.032, 0.165],
          [-0.245, -0.04, 0.25],
          [-0.23, -0.045, 0.325],
        ],
        [0.05, 0.05, 0.048, 0.044, 0.038, 0.032],
      ),
    [],
  );
  useEffect(() => () => tailGeo.dispose(), [tailGeo]);

  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const bodyRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const earLRef = useRef<THREE.Group | null>(null);
  const earRRef = useRef<THREE.Group | null>(null);
  const tailRef = useRef<THREE.Group | null>(null);
  const eyeLRef = useRef<THREE.Group | null>(null);
  const eyeRRef = useRef<THREE.Group | null>(null);
  const startRef = useRef<number | null>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    const m = reducedMotion ? 0 : clamp01((local - 0.22) / 0.7);
    const breath = reducedMotion ? 0 : Math.sin(t * 2.0);
    if (bodyRef.current) {
      bodyRef.current.scale.set(1 + breath * 0.008, 1 + breath * 0.014, 1 + breath * 0.008);
    }
    const head = headRef.current;
    if (head) {
      head.rotation.y = (Math.sin(t * 0.52) * 0.24 + Math.sin(t * 0.23 + 0.8) * 0.07) * m;
      head.rotation.x = Math.sin(t * 1.15) * 0.045 * m;
      head.rotation.z = (Math.sin(t * 0.78 + 0.5) * 0.085 + Math.sin(t * 0.31) * 0.05) * m;
    }
    const twL = Math.pow(Math.max(0, Math.sin(t * 1.25 + 0.7)), 22) * m;
    const twR = Math.pow(Math.max(0, Math.sin(t * 1.25 + 3.6)), 22) * m;
    if (earLRef.current) earLRef.current.rotation.z = twL * 0.24;
    if (earRRef.current) earRRef.current.rotation.z = -twR * 0.24;
    if (tailRef.current) {
      tailRef.current.rotation.y = (Math.sin(t * 1.05) * 0.3 + Math.sin(t * 0.43 + 0.6) * 0.1) * m;
      tailRef.current.rotation.x = Math.sin(t * 0.86) * 0.09 * m;
    }
    const blink = blinkAt(t, 0.16) * m;
    if (eyeLRef.current) eyeLRef.current.scale.y = 1 - 0.9 * blink;
    if (eyeRRef.current) eyeRRef.current.scale.y = 1 - 0.9 * blink;
  });

  return (
    <group>
      <group ref={bodyRef}>
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.16, -0.045]} scale={[0.235, 0.195, 0.22]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.35, -0.01]} scale={[0.205, 0.29, 0.185]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[0, 0.385, 0.128]} scale={[0.118, 0.17, 0.062]} />
        <mesh geometry={g.sphere} material={bodyMat} position={[-0.082, 0.165, 0.155]} scale={[0.058, 0.165, 0.068]} castShadow />
        <mesh geometry={g.sphere} material={bodyMat} position={[0.082, 0.165, 0.155]} scale={[0.058, 0.165, 0.068]} castShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.082, 0.045, 0.19]} scale={[0.072, 0.05, 0.098]} />
        <mesh geometry={g.sphere} material={creamMat} position={[0.082, 0.045, 0.19]} scale={[0.072, 0.05, 0.098]} />
      </group>

      {/* Tail curls toward the tree so it stays inside the frame. */}
      <group ref={tailRef} position={[-0.12, 0.085, -0.085]}>
        <mesh geometry={tailGeo} material={bodyMat} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.23, -0.045, 0.325]} scale={[0.04, 0.04, 0.04]} />
      </group>

      <group ref={headRef} position={[0, 0.61, 0.045]}>
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.11, 0.02]} scale={[0.205, 0.18, 0.19]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.058, 0.065, 0.145]} scale={[0.078, 0.062, 0.062]} />
        <mesh geometry={g.sphere} material={creamMat} position={[0.058, 0.065, 0.145]} scale={[0.078, 0.062, 0.062]} />
        <mesh geometry={g.sphere} material={creamMat} position={[0, 0.07, 0.175]} scale={[0.072, 0.052, 0.05]} />
        <mesh geometry={g.sphere} material={earMat} position={[0, 0.094, 0.218]} scale={[0.024, 0.016, 0.015]} />
        <Whiskers mat={whiskerMat} />
        <Eye groupRef={eyeLRef} x={-0.085} y={0.145} z={0.182} eyeMat={darkMat} shineMat={shineMat} g={g} />
        <Eye groupRef={eyeRRef} x={0.085} y={0.145} z={0.182} eyeMat={darkMat} shineMat={shineMat} g={g} />

        <group ref={earLRef} position={[-0.13, 0.215, -0.005]}>
          <mesh geometry={g.cone4} material={bodyMat} position={[0, 0.08, 0]} rotation={[0, 0, 0.13]} scale={[0.105, 0.165, 0.062]} castShadow />
          <mesh geometry={g.cone4} material={earMat} position={[0, 0.07, 0.03]} rotation={[0, 0, 0.13]} scale={[0.056, 0.105, 0.024]} />
        </group>
        <group ref={earRRef} position={[0.13, 0.215, -0.005]}>
          <mesh geometry={g.cone4} material={bodyMat} position={[0, 0.08, 0]} rotation={[0, 0, -0.13]} scale={[0.105, 0.165, 0.062]} castShadow />
          <mesh geometry={g.cone4} material={earMat} position={[0, 0.07, 0.03]} rotation={[0, 0, -0.13]} scale={[0.056, 0.105, 0.024]} />
        </group>
      </group>
    </group>
  );
}

/* ---------------------------------- Dog ---------------------------------- */

function Dog() {
  const g = usePetGeometries();
  const bodyMat = useMat('#b98255', 0.82);
  const creamMat = useMat('#f3e3ca', 0.88);
  const earMat = useMat('#7a5033', 0.84);
  const darkMat = useMat('#2a201b', 0.22);
  const shineMat = useMat('#fff8ee', 0.3);
  const collarMat = useMat('#a6342a', 0.55);
  const tagMat = useMat('#d9af5c', 0.3, 0.72);
  const tailGeo = useMemo(
    () =>
      buildTaperedTube(
        [
          [0.03, -0.03, 0.04],
          [-0.07, 0.0, 0.045],
          [-0.14, 0.1, 0.02],
          [-0.17, 0.22, -0.01],
          [-0.165, 0.32, -0.025],
          [-0.15, 0.39, -0.03],
        ],
        [0.052, 0.054, 0.05, 0.045, 0.038, 0.028],
      ),
    [],
  );
  useEffect(() => () => tailGeo.dispose(), [tailGeo]);

  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const bodyRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const earLRef = useRef<THREE.Group | null>(null);
  const earRRef = useRef<THREE.Group | null>(null);
  const tailRef = useRef<THREE.Group | null>(null);
  const eyeLRef = useRef<THREE.Group | null>(null);
  const eyeRRef = useRef<THREE.Group | null>(null);
  const startRef = useRef<number | null>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    const m = reducedMotion ? 0 : clamp01((local - 0.22) / 0.7);
    const breath = reducedMotion ? 0 : Math.sin(t * 2.15);
    if (bodyRef.current) {
      bodyRef.current.scale.set(1 + breath * 0.008, 1 + breath * 0.014, 1 + breath * 0.008);
      bodyRef.current.position.y = reducedMotion ? 0 : Math.sin(t * 4.1) * 0.004 * clamp01(local / 1.5);
    }
    const head = headRef.current;
    if (head) {
      head.rotation.y = (Math.sin(t * 0.62) * 0.17 + Math.sin(t * 0.27 + 1.1) * 0.08) * m;
      head.rotation.z = (Math.sin(t * 0.85 + 0.2) * 0.11 + Math.sin(t * 0.36) * 0.05) * m;
      head.rotation.x = Math.sin(t * 1.3) * 0.04 * m;
    }
    if (earLRef.current) {
      earLRef.current.rotation.z = Math.sin(t * 1.6 + 0.4) * 0.07 * m;
      earLRef.current.rotation.x = Math.sin(t * 2.2 + 0.2) * 0.09 * m;
    }
    if (earRRef.current) {
      earRRef.current.rotation.z = -Math.sin(t * 1.6 + 1.2) * 0.07 * m;
      earRRef.current.rotation.x = Math.sin(t * 2.2 + 1.5) * 0.09 * m;
    }
    if (tailRef.current) {
      const wag = 0.46 + 0.12 * Math.sin(t * 0.55);
      tailRef.current.rotation.y = Math.sin(t * 8.6) * wag * m;
      tailRef.current.rotation.z = Math.sin(t * 8.6 + Math.PI / 2) * 0.12 * m;
    }
    const blink = blinkAt(t, 0.38) * m;
    if (eyeLRef.current) eyeLRef.current.scale.y = 1 - 0.9 * blink;
    if (eyeRRef.current) eyeRRef.current.scale.y = 1 - 0.9 * blink;
  });

  return (
    <group>
      <group ref={bodyRef}>
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.17, -0.05]} scale={[0.245, 0.205, 0.225]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.385, -0.005]} scale={[0.22, 0.305, 0.195]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[0, 0.42, 0.12]} scale={[0.13, 0.19, 0.08]} />
        <mesh geometry={g.sphere} material={bodyMat} position={[-0.09, 0.18, 0.16]} scale={[0.064, 0.175, 0.075]} castShadow />
        <mesh geometry={g.sphere} material={bodyMat} position={[0.09, 0.18, 0.16]} scale={[0.064, 0.175, 0.075]} castShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.09, 0.048, 0.198]} scale={[0.08, 0.055, 0.108]} />
        <mesh geometry={g.sphere} material={creamMat} position={[0.09, 0.048, 0.198]} scale={[0.08, 0.055, 0.108]} />
        <mesh
          geometry={g.torus}
          material={collarMat}
          position={[0, 0.58, 0.02]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[0.176, 0.176, 0.176]}
          castShadow
        />
        <mesh geometry={g.sphere} material={tagMat} position={[0, 0.545, 0.195]} scale={[0.034, 0.034, 0.02]} />
      </group>

      <group ref={tailRef} position={[-0.13, 0.16, -0.14]}>
        <mesh geometry={tailGeo} material={bodyMat} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.15, 0.385, -0.03]} scale={[0.046, 0.048, 0.046]} />
      </group>

      <group ref={headRef} position={[0, 0.63, 0.05]}>
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.115, 0.02]} scale={[0.21, 0.19, 0.195]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[0, 0.07, 0.19]} scale={[0.115, 0.085, 0.105]} />
        <mesh geometry={g.sphere} material={darkMat} position={[0, 0.098, 0.29]} scale={[0.042, 0.032, 0.03]} />
        <Eye groupRef={eyeLRef} x={-0.085} y={0.155} z={0.185} eyeMat={darkMat} shineMat={shineMat} scale={[0.03, 0.038, 0.018]} g={g} />
        <Eye groupRef={eyeRRef} x={0.085} y={0.155} z={0.185} eyeMat={darkMat} shineMat={shineMat} scale={[0.03, 0.038, 0.018]} g={g} />

        <group ref={earLRef} position={[-0.19, 0.215, 0.012]}>
          <mesh geometry={g.sphere} material={earMat} position={[0, -0.085, 0]} rotation={[0, 0, -0.2]} scale={[0.066, 0.155, 0.095]} castShadow />
        </group>
        <group ref={earRRef} position={[0.19, 0.215, 0.012]}>
          <mesh geometry={g.sphere} material={earMat} position={[0, -0.085, 0]} rotation={[0, 0, 0.2]} scale={[0.066, 0.155, 0.095]} castShadow />
        </group>
      </group>
    </group>
  );
}

/* --------------------------------- Rabbit -------------------------------- */

function Rabbit() {
  const g = usePetGeometries();
  const bodyMat = useMat('#d8c7b1', 0.9);
  const creamMat = useMat('#f8f1e4', 0.92);
  const pinkMat = useMat('#e6a9a0', 0.82);
  const darkMat = useMat('#2a211b', 0.22);
  const shineMat = useMat('#fff8ee', 0.3);
  const whiskerMat = useMemo(
    () => new THREE.LineBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0.6 }),
    [],
  );
  useEffect(() => () => whiskerMat.dispose(), [whiskerMat]);

  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const bodyRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const earLRef = useRef<THREE.Group | null>(null);
  const earRRef = useRef<THREE.Group | null>(null);
  const tailRef = useRef<THREE.Mesh | null>(null);
  const noseRef = useRef<THREE.Mesh | null>(null);
  const eyeLRef = useRef<THREE.Group | null>(null);
  const eyeRRef = useRef<THREE.Group | null>(null);
  const startRef = useRef<number | null>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    const m = reducedMotion ? 0 : clamp01((local - 0.22) / 0.7);
    const breath = reducedMotion ? 0 : Math.sin(t * 2.2);
    if (bodyRef.current) {
      bodyRef.current.scale.set(1 + breath * 0.009, 1 + breath * 0.015, 1 + breath * 0.009);
    }
    const head = headRef.current;
    if (head) {
      head.rotation.y = (Math.sin(t * 0.55) * 0.16 + Math.sin(t * 0.24 + 0.4) * 0.06) * m;
      head.rotation.x = Math.sin(t * 1.45) * 0.05 * m;
      head.rotation.z = Math.sin(t * 0.85 + 0.4) * 0.05 * m;
    }
    const twL = Math.pow(Math.max(0, Math.sin(t * 1.4 + 0.3)), 20) * m;
    const twR = Math.pow(Math.max(0, Math.sin(t * 1.4 + 2.6)), 20) * m;
    if (earLRef.current) {
      earLRef.current.rotation.z = 0.11 + Math.sin(t * 1.1) * 0.055 * m + twL * 0.26;
      earLRef.current.rotation.x = Math.sin(t * 0.9 + 0.2) * 0.1 * m;
    }
    if (earRRef.current) {
      earRRef.current.rotation.z = -0.11 - Math.sin(t * 1.1 + 0.5) * 0.055 * m - twR * 0.28;
      const flop = Math.max(0, Math.sin(t * 0.55 + 1.2));
      earRRef.current.rotation.x = (Math.sin(t * 0.75 + 1.4) * 0.1 + flop * flop * 0.2) * m;
    }
    if (noseRef.current) {
      const wiggle = 1 + 0.24 * m * Math.sin(t * 13.5) * (0.55 + 0.45 * Math.sin(t * 1.7));
      noseRef.current.scale.x = 0.024 * wiggle;
    }
    if (tailRef.current) {
      const pulse = 1 + 0.07 * m * Math.sin(t * 6.6);
      tailRef.current.scale.set(0.092 * pulse, 0.088 * pulse, 0.092 * pulse);
    }
    const blink = blinkAt(t, 0.66) * m;
    if (eyeLRef.current) eyeLRef.current.scale.y = 1 - 0.9 * blink;
    if (eyeRRef.current) eyeRRef.current.scale.y = 1 - 0.9 * blink;
  });

  return (
    <group>
      <group ref={bodyRef}>
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.155, -0.03]} scale={[0.235, 0.2, 0.22]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.315, 0]} scale={[0.195, 0.255, 0.185]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[0, 0.33, 0.148]} scale={[0.104, 0.145, 0.065]} />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.07, 0.115, 0.155]} scale={[0.058, 0.11, 0.068]} castShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[0.07, 0.115, 0.155]} scale={[0.058, 0.11, 0.068]} castShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.135, 0.052, 0.085]} rotation={[0, -0.2, 0]} scale={[0.098, 0.052, 0.17]} castShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[0.135, 0.052, 0.085]} rotation={[0, 0.2, 0]} scale={[0.098, 0.052, 0.17]} castShadow />
      </group>

      <mesh
        ref={(el) => {
          tailRef.current = el;
        }}
        geometry={g.sphere}
        material={creamMat}
        position={[0, 0.17, -0.215]}
        scale={[0.092, 0.088, 0.092]}
        castShadow
      />

      <group ref={headRef} position={[0, 0.5, 0.025]}>
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.095, 0.035]} scale={[0.185, 0.17, 0.18]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.06, 0.055, 0.145]} scale={[0.075, 0.058, 0.06]} />
        <mesh geometry={g.sphere} material={creamMat} position={[0.06, 0.055, 0.145]} scale={[0.075, 0.058, 0.06]} />
        <mesh geometry={g.sphere} material={creamMat} position={[0, 0.065, 0.17]} scale={[0.07, 0.052, 0.052]} />
        <mesh
          ref={(el) => {
            noseRef.current = el;
          }}
          geometry={g.sphere}
          material={pinkMat}
          position={[0, 0.092, 0.212]}
          scale={[0.024, 0.017, 0.016]}
        />
        <Whiskers mat={whiskerMat} />
        <Eye groupRef={eyeLRef} x={-0.082} y={0.14} z={0.165} eyeMat={darkMat} shineMat={shineMat} scale={[0.027, 0.036, 0.018]} g={g} />
        <Eye groupRef={eyeRRef} x={0.082} y={0.14} z={0.165} eyeMat={darkMat} shineMat={shineMat} scale={[0.027, 0.036, 0.018]} g={g} />

        <group ref={earLRef} position={[-0.07, 0.215, -0.005]} rotation={[0, 0, 0.11]}>
          <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.21, 0]} scale={[0.06, 0.235, 0.045]} castShadow />
          <mesh geometry={g.sphere} material={pinkMat} position={[0, 0.195, 0.026]} scale={[0.032, 0.175, 0.022]} />
        </group>
        <group ref={earRRef} position={[0.07, 0.215, -0.005]} rotation={[0, 0, -0.11]}>
          <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.21, 0]} scale={[0.06, 0.235, 0.045]} castShadow />
          <mesh geometry={g.sphere} material={pinkMat} position={[0, 0.195, 0.026]} scale={[0.032, 0.175, 0.022]} />
        </group>
      </group>
    </group>
  );
}

/* ---------------------------------- Fox ---------------------------------- */

function Fox() {
  const g = usePetGeometries();
  const bodyMat = useMat('#c66a36', 0.82);
  const creamMat = useMat('#f5e9d8', 0.88);
  const darkMat = useMat('#3a2a21', 0.42);
  const eyeMat = useMat('#241913', 0.18);
  const shineMat = useMat('#fff8ee', 0.3);
  const earInMat = useMat('#ead8c2', 0.86);
  const tailGeo = useMemo(
    () =>
      buildTaperedTube(
        [
          [0.02, -0.02, 0.02],
          [-0.11, -0.04, 0.02],
          [-0.23, -0.05, 0.06],
          [-0.34, -0.03, 0.12],
          [-0.43, 0.01, 0.19],
          [-0.49, 0.06, 0.265],
        ],
        [0.075, 0.11, 0.125, 0.108, 0.078, 0.045],
      ),
    [],
  );
  useEffect(() => () => tailGeo.dispose(), [tailGeo]);

  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const bodyRef = useRef<THREE.Group | null>(null);
  const headRef = useRef<THREE.Group | null>(null);
  const earLRef = useRef<THREE.Group | null>(null);
  const earRRef = useRef<THREE.Group | null>(null);
  const tailRef = useRef<THREE.Group | null>(null);
  const eyeLRef = useRef<THREE.Group | null>(null);
  const eyeRRef = useRef<THREE.Group | null>(null);
  const startRef = useRef<number | null>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    const m = reducedMotion ? 0 : clamp01((local - 0.22) / 0.7);
    const breath = reducedMotion ? 0 : Math.sin(t * 2.05);
    if (bodyRef.current) {
      bodyRef.current.scale.set(1 + breath * 0.008, 1 + breath * 0.014, 1 + breath * 0.008);
    }
    const head = headRef.current;
    if (head) {
      head.rotation.y = (Math.sin(t * 0.5) * 0.22 + Math.sin(t * 0.22 + 1.3) * 0.07) * m;
      head.rotation.x = Math.sin(t * 1.2 + 0.3) * 0.045 * m;
      head.rotation.z = (Math.sin(t * 0.72 + 0.9) * 0.09 + Math.sin(t * 0.3) * 0.04) * m;
    }
    const twL = Math.pow(Math.max(0, Math.sin(t * 1.15 + 0.2)), 22) * m;
    const twR = Math.pow(Math.max(0, Math.sin(t * 1.15 + 2.9)), 22) * m;
    if (earLRef.current) earLRef.current.rotation.z = twL * 0.2;
    if (earRRef.current) earRRef.current.rotation.z = -twR * 0.2;
    if (tailRef.current) {
      tailRef.current.rotation.y = (Math.sin(t * 0.92) * 0.17 + Math.sin(t * 0.4 + 1) * 0.06) * m;
      tailRef.current.rotation.x = Math.sin(t * 0.78) * 0.04 * m;
    }
    const blink = blinkAt(t, 0.84) * m;
    if (eyeLRef.current) eyeLRef.current.scale.y = 1 - 0.9 * blink;
    if (eyeRRef.current) eyeRRef.current.scale.y = 1 - 0.9 * blink;
  });

  return (
    <group>
      <group ref={bodyRef}>
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.16, -0.04]} scale={[0.235, 0.2, 0.225]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.36, -0.005]} scale={[0.205, 0.29, 0.185]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[0, 0.4, 0.128]} scale={[0.118, 0.17, 0.062]} />
        <mesh geometry={g.sphere} material={bodyMat} position={[-0.083, 0.18, 0.155]} scale={[0.06, 0.17, 0.07]} castShadow />
        <mesh geometry={g.sphere} material={bodyMat} position={[0.083, 0.18, 0.155]} scale={[0.06, 0.17, 0.07]} castShadow />
        <mesh geometry={g.sphere} material={darkMat} position={[-0.083, 0.082, 0.172]} scale={[0.064, 0.098, 0.072]} castShadow />
        <mesh geometry={g.sphere} material={darkMat} position={[0.083, 0.082, 0.172]} scale={[0.064, 0.098, 0.072]} castShadow />
        <mesh geometry={g.sphere} material={darkMat} position={[-0.083, 0.038, 0.192]} scale={[0.076, 0.048, 0.1]} />
        <mesh geometry={g.sphere} material={darkMat} position={[0.083, 0.038, 0.192]} scale={[0.076, 0.048, 0.1]} />
      </group>

      {/* Big brush tail curled around the left side. */}
      <group ref={tailRef} position={[-0.06, 0.13, -0.15]}>
        <mesh geometry={tailGeo} material={bodyMat} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.47, 0.045, 0.24]} rotation={[0, 0.5, 0]} scale={[0.082, 0.075, 0.102]} />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.492, 0.062, 0.268]} scale={[0.056, 0.055, 0.056]} />
      </group>

      <group ref={headRef} position={[0, 0.62, 0.04]}>
        <mesh geometry={g.sphere} material={bodyMat} position={[0, 0.1, 0.02]} scale={[0.215, 0.175, 0.19]} castShadow receiveShadow />
        <mesh geometry={g.sphere} material={creamMat} position={[-0.085, 0.062, 0.13]} scale={[0.09, 0.068, 0.07]} />
        <mesh geometry={g.sphere} material={creamMat} position={[0.085, 0.062, 0.13]} scale={[0.09, 0.068, 0.07]} />
        <mesh geometry={g.sphere} material={creamMat} position={[0, 0.065, 0.18]} scale={[0.076, 0.058, 0.072]} />
        <mesh geometry={g.sphere} material={darkMat} position={[0, 0.085, 0.245]} scale={[0.033, 0.026, 0.026]} />
        <Eye groupRef={eyeLRef} x={-0.085} y={0.14} z={0.185} eyeMat={eyeMat} shineMat={shineMat} g={g} />
        <Eye groupRef={eyeRRef} x={0.085} y={0.14} z={0.185} eyeMat={eyeMat} shineMat={shineMat} g={g} />

        <group ref={earLRef} position={[-0.132, 0.215, 0.0]}>
          <mesh geometry={g.cone4} material={bodyMat} position={[0, 0.085, 0]} rotation={[0, 0, 0.11]} scale={[0.108, 0.185, 0.062]} castShadow />
          <mesh geometry={g.cone4} material={earInMat} position={[0, 0.07, 0.032]} rotation={[0, 0, 0.11]} scale={[0.055, 0.105, 0.026]} />
          <mesh geometry={g.cone4} material={darkMat} position={[0, 0.15, 0]} rotation={[0, 0, 0.11]} scale={[0.036, 0.06, 0.024]} />
        </group>
        <group ref={earRRef} position={[0.132, 0.215, 0.0]}>
          <mesh geometry={g.cone4} material={bodyMat} position={[0, 0.085, 0]} rotation={[0, 0, -0.11]} scale={[0.108, 0.185, 0.062]} castShadow />
          <mesh geometry={g.cone4} material={earInMat} position={[0, 0.07, 0.032]} rotation={[0, 0, -0.11]} scale={[0.055, 0.105, 0.026]} />
          <mesh geometry={g.cone4} material={darkMat} position={[0, 0.15, 0]} rotation={[0, 0, -0.11]} scale={[0.036, 0.06, 0.024]} />
        </group>
      </group>
    </group>
  );
}

/* --------------------------------- Stage --------------------------------- */

function PetStage({ pet }: { pet: Exclude<PetType, 'ninguna'> }) {
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const rootRef = useRef<THREE.Group | null>(null);
  const startRef = useRef<number | null>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    const intro = reducedMotion ? 1 : clamp01((local - 0.14) / 0.64);
    const pop = reducedMotion ? 1 : easeOutBack(intro);
    const root = rootRef.current;
    if (!root) return;
    root.scale.setScalar(Math.max(0.0001, PET_SCALE[pet] * pop));
    root.position.y = PET_SPOT[1] + (1 - easeOutCubic(intro)) * 0.075;
  });

  return (
    <group ref={rootRef} position={PET_SPOT} rotation={[0, PET_YAW, 0]} scale={PET_SCALE[pet]}>
      {pet === 'gato' && <Cat />}
      {pet === 'perro' && <Dog />}
      {pet === 'conejo' && <Rabbit />}
      {pet === 'zorro' && <Fox />}
    </group>
  );
}

/** A selectable animated pet companion. Renders nothing for "ninguna". */
export function Pet({ pet = 'ninguna' }: { pet?: PetType }) {
  if (!pet || pet === 'ninguna') return null;
  return <PetStage key={pet} pet={pet} />;
}
