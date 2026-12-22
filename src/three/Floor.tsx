import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { Floor as FloorType } from '../types';
import { grassTexture, plasterTexture, snowTexture, tableWoodTexture, woodTexture } from './textures';
import { softHaloTexture } from './textures';

function makePlinthGeometry(): THREE.LatheGeometry {
  const raw: [number, number][] = [
    [0.002, -0.24],
    [2.1, -0.245],
    [2.25, -0.24],
    [2.33, -0.215],
    [2.36, -0.16],
    [2.37, -0.12],
    [2.35, -0.055],
    [2.31, -0.02],
    [2.23, 0.0],
    [2.05, 0.004],
    [0.002, 0.006],
  ];
  const spline = new THREE.SplineCurve(raw.map(([x, y]) => new THREE.Vector2(x, y)));
  const pts = spline.getPoints(56).map((p) => new THREE.Vector2(Math.max(0.002, p.x), p.y));
  const geo = new THREE.LatheGeometry(pts, 96);
  geo.computeVertexNormals();
  return geo;
}

function makeSkirtGeometry(band = false): THREE.BufferGeometry {
  const radial = 128;
  const rings = band ? 6 : 26;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= rings; j += 1) {
    for (let i = 0; i <= radial; i += 1) {
      const theta = (i / radial) * Math.PI * 2;
      const edgeR = 2.58 + 0.055 * Math.cos(theta * 11) + 0.022 * Math.sin(theta * 4 + 0.6);
      // The band geometry only rebuilds the outer hem, so the cream trim follows
      // every scallop and fold of the velvet skirt.
      const v = band ? 0.86 + 0.14 * (j / rings) : j / rings;
      let r: number;
      let y: number;

      if (v < 0.58) {
        // Soft cloth resting on top of the plinth.
        const k = v / 0.58;
        r = 0.12 + (2.31 - 0.12) * k;
        y = 0.026 - k * 0.004 + Math.sin(theta * 10 + k * 2.5) * 0.0025;
      } else {
        // Draped hem falling over the edge down to the tabletop.
        const t = (v - 0.58) / 0.42;
        const fold = Math.sin(theta * 13 + t * 0.9) * 0.018 * t;
        const ripple = Math.sin(theta * 7 + 1.1) * 0.008 * t;
        r = 2.31 + (edgeR - 2.31) * Math.pow(t, 0.92) + Math.sin(theta * 13 + 0.4) * 0.026 * t * t;
        y = 0.022 - 0.236 * Math.pow(t, 1.45) + fold + ripple;
      }

      if (band) {
        r += 0.013;
        y += 0.004;
      }

      positions.push(Math.sin(theta) * r, y, Math.cos(theta) * r);
      uvs.push((Math.sin(theta) * r) / 5 + 0.5, (Math.cos(theta) * r) / 5 + 0.5);
    }
  }
  for (let j = 0; j < rings; j += 1) {
    for (let i = 0; i < radial; i += 1) {
      const a = j * (radial + 1) + i;
      const b = a + 1;
      const c = a + (radial + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// The tabletop runs far toward the camera: on tall / narrow viewports the
// camera backs up to fit the tree's width, and the bottom rays of the view
// meet the table well in front of the plinth. A 22-unit-deep plane ended
// before those rays landed and exposed the scene background as an empty band.
const TABLE_W = 44;
const TABLE_D = 120;
const TABLE_BACK_Z = -8;
const TABLE_Z = TABLE_BACK_Z + TABLE_D / 2;
// Keeps the wood texture at the same scale it had on the original 34 × 22 plane.
const TABLE_UV_SCALE: [number, number] = [TABLE_W / 34, TABLE_D / 22];

function makeTableGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(TABLE_W, TABLE_D);
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, uv.getX(i) * TABLE_UV_SCALE[0], uv.getY(i) * TABLE_UV_SCALE[1]);
  }
  uv.needsUpdate = true;
  return geo;
}

export function Floor({ floor }: { floor: FloorType }) {
  const tableGeo = useMemo(() => makeTableGeometry(), []);
  const plinthGeo = useMemo(() => makePlinthGeometry(), []);
  const skirtGeo = useMemo(() => makeSkirtGeometry(false), []);
  const skirtHemGeo = useMemo(() => makeSkirtGeometry(true), []);
  const grassGeo = useMemo(() => new THREE.ConeGeometry(0.022, 1, 4, 1), []);
  const bladeMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a8052', roughness: 0.9 }), []);
  const grassRef = useRef<THREE.InstancedMesh | null>(null);
  const snowDriftGeo = useMemo(() => new THREE.SphereGeometry(2.15, 48, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), []);

  const floorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#eadfce',
        map: tableWoodTexture(),
        bumpMap: tableWoodTexture(),
        bumpScale: 0.018,
        roughness: 0.62,
        metalness: 0.0,
        envMapIntensity: 0.26,
      }),
    [],
  );

  const plinth = useMemo(() => {
    if (floor === 'yeso') {
      return {
        mat: new THREE.MeshPhysicalMaterial({
          color: '#e2d8c8',
          map: plasterTexture(),
          bumpMap: plasterTexture(),
          bumpScale: 0.03,
          roughness: 0.86,
          metalness: 0.0,
          clearcoat: 0.04,
          clearcoatRoughness: 0.8,
          envMapIntensity: 0.32,
        }),
      };
    }
    if (floor === 'madera') {
      return {
        mat: new THREE.MeshPhysicalMaterial({
          color: '#f1e6d7',
          map: woodTexture(),
          bumpMap: woodTexture(),
          bumpScale: 0.032,
          roughness: 0.5,
          metalness: 0.04,
          clearcoat: 0.3,
          clearcoatRoughness: 0.34,
          envMapIntensity: 0.78,
        }),
      };
    }
    if (floor === 'hierba') {
      return {
        mat: new THREE.MeshPhysicalMaterial({
          color: '#e9e2d5',
          map: grassTexture(),
          bumpMap: grassTexture(),
          bumpScale: 0.035,
          roughness: 0.92,
          metalness: 0.0,
          clearcoat: 0.04,
          envMapIntensity: 0.4,
        }),
      };
    }
    if (floor === 'nieve') {
      return {
        mat: new THREE.MeshPhysicalMaterial({
          color: '#eff2f3',
          map: snowTexture(),
          bumpMap: snowTexture(),
          bumpScale: 0.024,
          roughness: 0.9,
          metalness: 0.0,
          clearcoat: 0.08,
          clearcoatRoughness: 0.5,
          envMapIntensity: 0.55,
        }),
      };
    }
    return {
      mat: new THREE.MeshPhysicalMaterial({
        color: '#4a2a22',
        roughness: 0.85,
        metalness: 0.0,
        sheen: 0.7,
        sheenColor: new THREE.Color('#8e4b3e'),
        sheenRoughness: 0.5,
        envMapIntensity: 0.5,
      }),
    };
  }, [floor]);

  const skirtMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#8a2420',
        roughness: 0.8,
        metalness: 0.0,
        sheen: 1,
        sheenColor: new THREE.Color('#e8a28c'),
        sheenRoughness: 0.46,
        side: THREE.DoubleSide,
        envMapIntensity: 0.75,
      }),
    [],
  );
  const trimMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: '#f6ead6',
        roughness: 0.86,
        sheen: 0.75,
        sheenColor: new THREE.Color('#fff8ea'),
        sheenRoughness: 0.55,
        side: THREE.DoubleSide,
        envMapIntensity: 0.55,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      plinth.mat.dispose();
    };
  }, [plinth]);
  useEffect(
    () => () => {
      tableGeo.dispose();
      plinthGeo.dispose();
      skirtGeo.dispose();
      skirtHemGeo.dispose();
      grassGeo.dispose();
      bladeMat.dispose();
      snowDriftGeo.dispose();
      skirtMat.dispose();
      trimMat.dispose();
      floorMat.dispose();
    },
    [tableGeo, plinthGeo, skirtGeo, skirtHemGeo, grassGeo, bladeMat, snowDriftGeo, skirtMat, trimMat, floorMat],
  );

  // Grass tufts around the rim for the mossy plinth option.
  useLayoutEffect(() => {
    const mesh = grassRef.current;
    if (!mesh || floor !== 'hierba') return;
    const dummy = new THREE.Object3D();
    let seed = 1234;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const count = mesh.count;
    for (let i = 0; i < count; i += 1) {
      const outer = i < count * 0.72;
      const angle = rand() * Math.PI * 2;
      const r = outer ? 1.9 + rand() * 0.42 : 0.95 + rand() * 0.82;
      const h = 0.08 + rand() * 0.17;
      dummy.position.set(Math.sin(angle) * r, 0.006 + h / 2, Math.cos(angle) * r);
      dummy.rotation.set((rand() - 0.5) * 0.35, rand() * Math.PI, (rand() - 0.5) * 0.35);
      dummy.scale.set(0.8 + rand() * 0.9, h, 0.8 + rand() * 0.9);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, [floor]);

  return (
    <group>
      {/* Oak tabletop — real soft shadows on warm wood */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.235, TABLE_Z]} receiveShadow material={floorMat} geometry={tableGeo} />
      {/* Contact and soft cast shadows above the runner so they stay visible. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.55, -0.2296, -0.3]} scale={[1.38, 0.92, 1]}>
        <circleGeometry args={[4.5, 48]} />
        <meshBasicMaterial map={softHaloTexture()} color="#26190e" transparent opacity={0.3} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2292, 0]} scale={[1.08, 1.08, 1]}>
        <circleGeometry args={[2.62, 48]} />
        <meshBasicMaterial map={softHaloTexture()} color="#1c120a" transparent opacity={0.34} depthWrite={false} />
      </mesh>

      {/* Plinth */}
      <mesh geometry={plinthGeo} material={plinth.mat} castShadow receiveShadow />

      {floor === 'nieve' && (
        <mesh geometry={snowDriftGeo} scale={[1, 0.05, 1]} position={[0, 0.002, 0]} receiveShadow>
          <meshPhysicalMaterial color="#f4f7f8" roughness={0.93} clearcoat={0.04} envMapIntensity={0.75} />
        </mesh>
      )}

      {floor === 'hierba' && <instancedMesh ref={grassRef} args={[grassGeo, bladeMat, 180]} castShadow frustumCulled={false} />}

      {floor === 'faldon' && (
        <group>
          <mesh geometry={skirtGeo} material={skirtMat} castShadow receiveShadow />
          <mesh geometry={skirtHemGeo} material={trimMat} castShadow receiveShadow />
        </group>
      )}
    </group>
  );
}
