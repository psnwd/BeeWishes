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

function makeSkirtGeometry(): THREE.BufferGeometry {
  const radial = 110;
  const rings = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= rings; j += 1) {
    const u = j / rings;
    for (let i = 0; i <= radial; i += 1) {
      const theta = (i / radial) * Math.PI * 2;
      const scallop = 0.085 * Math.cos(theta * 9);
      const edgeR = 2.52 + scallop;
      const r = 0.12 + (edgeR - 0.12) * u;
      let y: number;
      if (u < 0.68) {
        y = 0.012 + Math.sin(theta * 18 + u * 40) * 0.002;
      } else {
        const t = (u - 0.68) / 0.32;
        y = 0.012 + Math.pow(t, 1.75) * -0.43 + Math.sin(theta * 9) * 0.018 * t;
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

export function Floor({ floor }: { floor: FloorType }) {
  const plinthGeo = useMemo(() => makePlinthGeometry(), []);
  const skirtGeo = useMemo(() => makeSkirtGeometry(), [floor]);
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
        color: '#8e2f25',
        roughness: 0.86,
        metalness: 0.0,
        sheen: 1,
        sheenColor: new THREE.Color('#e39b88'),
        sheenRoughness: 0.52,
        side: THREE.DoubleSide,
        envMapIntensity: 0.7,
      }),
    [],
  );
  const trimMat = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#f0dfc4', roughness: 0.62, sheen: 0.5, sheenColor: new THREE.Color('#fff5e0') }), []);

  useEffect(() => {
    return () => {
      plinth.mat.dispose();
    };
  }, [plinth]);
  useEffect(
    () => () => {
      plinthGeo.dispose();
      skirtGeo.dispose();
      grassGeo.dispose();
      bladeMat.dispose();
      snowDriftGeo.dispose();
      skirtMat.dispose();
      trimMat.dispose();
      floorMat.dispose();
    },
    [plinthGeo, skirtGeo, grassGeo, bladeMat, snowDriftGeo, skirtMat, trimMat, floorMat],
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.235, 1.5]} receiveShadow material={floorMat}>
        <planeGeometry args={[34, 22]} />
      </mesh>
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
          <mesh position={[0, 0.026, 0]} rotation={[Math.PI / 2, 0, 0]} material={trimMat} castShadow>
            <torusGeometry args={[1.9, 0.016, 8, 96]} />
          </mesh>
          {Array.from({ length: 16 }).map((_, i) => {
            const a = (i / 16) * Math.PI * 2;
            return (
              <mesh key={i} position={[Math.sin(a) * 2.06, 0.03, Math.cos(a) * 2.06]} material={trimMat}>
                <sphereGeometry args={[0.024, 8, 6]} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
}
