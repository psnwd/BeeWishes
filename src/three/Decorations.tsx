import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import type { Garland as GarlandType, LightAnim, Lights as LightsType, Ornaments as OrnamentsType, SceneLight, TreeType } from '../types';
import { getTreeProfile, surfaceRadiusAt, treeWorldY } from './Tree';
import { useSceneStore } from '../store/scene';
import { candyStripeTexture, ceramicStripeTexture, gingerCookieTexture, softDotTexture, softHaloTexture } from './textures';

const WARM_PALETTE = ['#ffb84d', '#ffc56e', '#ffd58a', '#ffab3d'];
const COLOR_PALETTE = ['#ff7a66', '#ffd166', '#5fd7b6', '#6fb2ff', '#ff8fc4', '#b99aff', '#fff0d2'];
const JEWEL_PALETTE = ['#b5362c', '#d8b26a', '#f2ead8', '#2f5680', '#357257', '#8c526f', '#c96f52'];
const ANTIQUE_PALETTE = ['#d9aa4e', '#c76f4f', '#d8ccb4', '#568a70', '#835a7a'];

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

/** Mirror of the tree-light pulse so ornament reflections move with the string. */
function reflectionPulse(anim: LightAnim, t: number, phase: number) {
  switch (anim) {
    case 'steady':
      return 1;
    case 'blink':
      return 0.18 + 0.82 * Math.pow(Math.max(0, Math.sin(t * 3.4)), 0.7);
    case 'chase':
      return 0.5 + 0.5 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.0 - phase * Math.PI * 2), 1.6);
    default:
      return 0.8 + 0.2 * Math.sin(t * 2.9 + phase * 6.283);
  }
}

function easeOutBack(t: number) {
  const c1 = 1.2;
  const c3 = c1 + 1;
  const x = clamp01(t);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function Lights({ lights }: { lights: LightsType }) {
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const palette = lights === 'colores' ? COLOR_PALETTE : WARM_PALETTE;

  const { geometry, phases, baseColors, delays, positions } = useMemo(() => {
    const count = lights === 'ninguna' ? 0 : 100;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const phase = new Float32Array(count);
    const delay = new Float32Array(count);
    const colorObjs: THREE.Color[] = [];
    const rand = mulberry32(99);
    const points: THREE.Vector3[] = [];
    for (let i = 0; i < count; i += 1) {
      const u = count > 1 ? i / (count - 1) : 0;
      const y = 3.74 - u * (3.74 - 0.68);
      const angle = 0.85 + u * 7.6 * Math.PI * 2;
      const r = Math.max(0.24, surfaceRadiusAt(y)) + 0.125;
      const x = Math.sin(angle) * r;
      const z = Math.cos(angle) * r;
      pos[i * 3] = x;
      pos[i * 3 + 1] = y;
      pos[i * 3 + 2] = z;
      points.push(new THREE.Vector3(x, y, z));
      const hex = palette[Math.floor(rand() * palette.length) % palette.length];
      const c = new THREE.Color(hex);
      colorObjs.push(c);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
      phase[i] = rand() * Math.PI * 2;
      delay[i] = (1 - u) * 0.85 + rand() * 0.12;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return { geometry: geo, phases: phase, baseColors: colorObjs, delays: delay, positions: points };
  }, [lights, palette]);

  const wireGeometry = useMemo(() => {
    if (!positions.length) return null;
    const curve = new THREE.CatmullRomCurve3(positions, false, 'centripetal');
    return new THREE.TubeGeometry(curve, 360, 0.0042, 4, false);
  }, [positions]);

  const wireMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a3d2c', roughness: 0.82, metalness: 0.05 }), []);
  const startRef = useRef<number | null>(null);
  const lightRefs = useRef<(THREE.PointLight | null)[]>([]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      wireGeometry?.dispose();
      wireMat.dispose();
    };
  }, [geometry, wireGeometry, wireMat]);

  useFrame((state) => {
    if (lights === 'ninguna' || !geometry) return;
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    const colors = geometry.getAttribute('color') as THREE.BufferAttribute;
    const arr = colors.array as Float32Array;
    for (let i = 0; i < baseColors.length; i += 1) {
      const reveal = reducedMotion ? 1 : clamp01((local - 0.78 - delays[i]) / 0.35);
      const twinkle = reducedMotion ? 0.92 : 0.72 + 0.24 * Math.sin(t * 1.75 + phases[i]) + 0.1 * Math.sin(t * 4.6 + phases[i] * 2.3);
      const brightness = Math.max(0, twinkle) * reveal;
      const c = baseColors[i];
      arr[i * 3] = c.r * brightness;
      arr[i * 3 + 1] = c.g * brightness;
      arr[i * 3 + 2] = c.b * brightness;
    }
    colors.needsUpdate = true;

    lightRefs.current.forEach((light, i) => {
      if (!light) return;
      const reveal = reducedMotion ? 1 : clamp01((local - 0.9 - i * 0.12) / 0.6);
      light.intensity = (0.45 + Math.sin(t * 1.3 + i * 1.7) * 0.12) * reveal;
    });
  });

  if (lights === 'ninguna') return null;

  return (
    <group>
      {wireGeometry && <mesh geometry={wireGeometry} material={wireMat} castShadow={false} />}
      <points geometry={geometry} renderOrder={1} frustumCulled={false}>
        <pointsMaterial
          map={softDotTexture()}
          size={0.105}
          sizeAttenuation
          vertexColors
          transparent
          depthWrite={false}
          toneMapped={false}
          opacity={1}
        />
      </points>
      <points geometry={geometry} renderOrder={2} frustumCulled={false}>
        <pointsMaterial
          map={softHaloTexture()}
          size={0.46}
          sizeAttenuation
          vertexColors
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
          opacity={0.34}
        />
      </points>
      {[0, 1, 2].map((i) => (
        <pointLight
          key={i}
          ref={(el) => void (lightRefs.current[i] = el)}
          position={[
            [-0.35, 0.55, -0.25][i],
            [1.15, 2.35, 3.25][i],
            [1.25, 0.75, 0.65][i],
          ]}
          color={lights === 'colores' ? ['#ffb066', '#ff8d7a', '#7ec8ff'][i] : '#ffc47f'}
          intensity={0.3}
          distance={4.2}
          decay={2}
        />
      ))}
    </group>
  );
}

interface Bead {
  pos: [number, number, number];
  scale: number;
  tint: number;
}

/** Two draped strands of pearls or wooden beads — instanced, one draw call. */
export function Garland({ garland, treeType = 'clasico' }: { garland: GarlandType; treeType?: TreeType }) {
  const meshRef = useRef<THREE.InstancedMesh | null>(null);

  const beads = useMemo<Bead[]>(() => {
    if (garland === 'ninguna') return [];
    const rand = mulberry32(joySeed(garland));
    const strands = [
      { phase: 0.35, yTop: 3.6, yBottom: 0.86, turns: 5.6, count: 84 },
      { phase: 2.2, yTop: 3.36, yBottom: 0.7, turns: 6.0, count: 88 },
    ];
    const list: Bead[] = [];
    for (const s of strands) {
      for (let i = 0; i < s.count; i += 1) {
        const u = i / (s.count - 1);
        const y = s.yTop - u * (s.yTop - s.yBottom);
        const angle = s.phase + u * s.turns * Math.PI * 2;
        const r = Math.max(0.18, surfaceRadiusAt(y, treeType)) + 0.04;
        const taper = 0.55 + 0.45 * Math.sin(Math.PI * u);
        list.push({
          pos: [Math.sin(angle) * r, y - 0.022 + (rand() - 0.5) * 0.014, Math.cos(angle) * r],
          scale: (0.86 + rand() * 0.24) * taper,
          tint: rand(),
        });
      }
    }
    return list;
  }, [garland, treeType]);

  const geometry = useMemo(() => new THREE.SphereGeometry(1, 14, 10), []);

  const material = useMemo(() => {
    if (garland === 'madera') {
      return new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.82, metalness: 0, envMapIntensity: 0.3 });
    }
    return new THREE.MeshPhysicalMaterial({
      color: '#ffffff',
      roughness: 0.2,
      metalness: 0.03,
      clearcoat: 0.65,
      clearcoatRoughness: 0.18,
      envMapIntensity: 0.85,
      sheen: 0.2,
      sheenColor: new THREE.Color('#fff6e6'),
    });
  }, [garland]);

  useLayoutEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !beads.length) return;
    const dummy = new THREE.Object3D();
    const base = garland === 'madera' ? 0.04 : 0.03;
    beads.forEach((b, i) => {
      dummy.position.set(b.pos[0], b.pos[1], b.pos[2]);
      const r = base * b.scale;
      dummy.scale.set(r, r * 1.06, r);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [beads, garland, material]);

  useEffect(() => {
    const mesh = meshRef.current;
    if (!mesh || !beads.length) return;
    const light = new THREE.Color('#f7eedb');
    const cream = new THREE.Color('#e5d7bd');
    const woodLight = new THREE.Color('#b08050');
    const woodDark = new THREE.Color('#7a5230');
    const c = new THREE.Color();
    beads.forEach((b, i) => {
      if (garland === 'madera') c.copy(woodLight).lerp(woodDark, b.tint);
      else c.copy(cream).lerp(light, b.tint * 0.85 + 0.15);
      mesh.setColorAt(i, c);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [beads, garland, material]);

  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );
  useEffect(() => () => material.dispose(), [material]);

  if (garland === 'ninguna' || !beads.length) return null;

  return (
    <instancedMesh
      key={garland}
      ref={meshRef}
      args={[geometry, material, beads.length]}
      castShadow={false}
      receiveShadow={false}
      frustumCulled={false}
    />
  );
}

function joySeed(garland: GarlandType) {
  return garland === 'madera' ? 7719 : 4242;
}

interface OrnamentItem {
  key: string;
  kind: 'bauble' | 'cane' | 'cookie';
  anchor: [number, number, number];
  stringLen: number;
  radius: number;
  colorIndex: number;
  cookieShape: number;
  phase: number;
  rotY: number;
  tilt: number;
  delay: number;
}

export function Ornaments({
  ornaments,
  treeType = 'clasico',
  lights = 'calidas',
  lightAnim = 'twinkle',
  sceneLight = 'soft',
}: {
  ornaments: OrnamentsType;
  treeType?: TreeType;
  lights?: LightsType;
  lightAnim?: LightAnim;
  sceneLight?: SceneLight;
}) {
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const pivotRefs = useRef<(THREE.Group | null)[]>([]);
  const scratchColor = useMemo(() => new THREE.Color(), []);

  const items = useMemo<OrnamentItem[]>(() => {
    if (ornaments === 'ninguna') return [];
    const profile = getTreeProfile(treeType);
    // Ornament size follows tree height only gently (never width), so pieces
    // stay small and delicate on every silhouette: Classic, Grand, Slim and Fat.
    const sizeScale = 0.92 * Math.sqrt(profile.sy / 2.15);
    const rand = mulberry32(ornaments === 'antiguas' ? 412 : ornaments === 'bastones' ? 833 : ornaments === 'galletas' ? 128 : 71);
    const list: OrnamentItem[] = [];
    let row = 0;
    // Rows are laid out on the classic model (canonical heights) and mapped into
    // the selected tree profile, so ornaments hang on the real surface of
    // Classic, Grand, Slim and Fat trees alike.
    for (let yCanon = 3.54; yCanon > 0.86; yCanon -= 0.315) {
      const y = treeWorldY(yCanon, treeType);
      const rAt = surfaceRadiusAt(y, treeType);
      if (rAt < 0.16) continue;
      const circumference = Math.PI * 2 * rAt;
      let count = rAt < 0.4 ? 1 : Math.max(2, Math.min(5, Math.round(circumference / 1.16)));
      if (ornaments === 'bastones') count = Math.min(count, 4);
      if (ornaments === 'galletas') count = Math.min(count, 4);
      const offset = (row % 2) * 0.34 + rand() * 0.32;
      for (let k = 0; k < count; k += 1) {
        const angle = offset + (k / count) * Math.PI * 2 + (rand() - 0.5) * 0.38;
        const yHang = treeWorldY(yCanon - 0.12 + (rand() - 0.5) * 0.055, treeType);
        const anchorY = treeWorldY(yCanon + 0.16, treeType);
        const r = Math.max(0.24, surfaceRadiusAt(anchorY, treeType), surfaceRadiusAt(yHang, treeType)) + 0.13;
        if (r < 0.3) continue;
        const knob = ornaments === 'bastones' ? 'cane' : ornaments === 'galletas' ? 'cookie' : 'bauble';
        const isBauble = knob === 'bauble';
        const radius =
          (isBauble
            ? 0.075 + rand() * 0.026 + (yCanon < 1.4 ? 0.008 : 0)
            : ornaments === 'bastones'
              ? 0.5 + rand() * 0.08
              : 0.52 + rand() * 0.1) * sizeScale;
        list.push({
          key: `${row}-${k}`,
          kind: knob,
          anchor: [Math.sin(angle) * r, anchorY, Math.cos(angle) * r],
          stringLen: knob === 'bauble' ? 0.075 + rand() * 0.075 : 0.07 + rand() * 0.055,
          radius,
          colorIndex: Math.floor(rand() * 7),
          cookieShape: Math.floor(rand() * 3),
          phase: rand() * Math.PI * 2,
          rotY: angle + (rand() - 0.5) * 0.5,
          tilt: (rand() - 0.5) * 0.28,
          delay: 0.55 + clamp01((yCanon - 0.8) / 2.9) * 0.55 + rand() * 0.12,
        });
      }
      row += 1;
    }
    return list;
  }, [ornaments, treeType]);

  // Two bright light reflections per glass bauble, placed on its outward-facing
  // surface. Rendered as additive billboards in tree space so the tree's spin
  // moves them with the ornaments and they stay visible from every angle.
  const glints = useMemo(() => {
    if (ornaments === 'ninguna' || ornaments === 'galletas' || ornaments === 'bastones') return null;
    const stretchY = ornaments === 'antiguas' ? 1.15 : 1.07;
    const list: { pos: [number, number, number]; hue: number; phase: number }[] = [];
    items.forEach((item, i) => {
      if (item.kind !== 'bauble') return;
      const r = item.radius;
      const drop = item.stringLen + r;
      const cx = item.anchor[0];
      const cy = item.anchor[1] - drop;
      const cz = item.anchor[2];
      const radial = Math.hypot(cx, cz) || 1;
      const ox = cx / radial;
      const oz = cz / radial;
      const tx = -oz;
      const tz = ox;
      const side = i % 2 === 0 ? 1 : -1;
      const dirs: [number, number, number][] = [
        [ox * 0.78 + tx * side * 0.42, 0.5, oz * 0.78 + tz * side * 0.42],
        [ox * 0.9 - tx * side * 0.36, -0.14, oz * 0.9 - tz * side * 0.36],
      ];
      dirs.forEach((d, k) => {
        const len = Math.hypot(d[0], d[1], d[2]) || 1;
        const dx = d[0] / len;
        const dy = d[1] / len;
        const dz = d[2] / len;
        list.push({
          pos: [cx + dx * r * 1.035, cy + dy * r * stretchY * 1.035, cz + dz * r * 1.035],
          hue: (item.colorIndex / 7 + i * 0.137 + k * 0.31) % 1,
          phase: ((item.anchor[1] * 0.27 + i * 0.137 + k * 0.41) % 1 + 1) % 1,
        });
      });
    });
    return list.length ? list : null;
  }, [items, ornaments]);

  const glintGeo = useMemo(() => {
    if (!glints) return null;
    const positions = new Float32Array(glints.length * 3);
    const colors = new Float32Array(glints.length * 3);
    glints.forEach((g, i) => {
      positions[i * 3] = g.pos[0];
      positions[i * 3 + 1] = g.pos[1];
      positions[i * 3 + 2] = g.pos[2];
      colors[i * 3] = 1;
      colors[i * 3 + 1] = 0.86;
      colors[i * 3 + 2] = 0.62;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [glints]);
  useEffect(() => () => glintGeo?.dispose(), [glintGeo]);

  const resources = useMemo(() => {
    const goldCap = new THREE.MeshPhysicalMaterial({ color: '#cfa964', metalness: 0.9, roughness: 0.25, envMapIntensity: 1.4, clearcoat: 0.55 });
    const stringMat = new THREE.MeshStandardMaterial({ color: '#7c6748', metalness: 0.3, roughness: 0.5 });
    const sphereGeo = new THREE.SphereGeometry(1, 22, 16);
    const capGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.058, 12);
    const loopGeo = new THREE.TorusGeometry(0.028, 0.008, 6, 12);
    const ribbedGeo = (() => {
      const pts: THREE.Vector2[] = [];
      const steps = 32;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        const theta = (1 - t) * Math.PI;
        const ridge = 1 + 0.085 * Math.sin(theta * 7 * Math.PI);
        pts.push(new THREE.Vector2(Math.max(0.012, Math.abs(Math.sin(theta)) * ridge), Math.cos(theta) * 1.14));
      }
      const geo = new THREE.LatheGeometry(pts, 14);
      geo.computeVertexNormals();
      return geo;
    })();

    // Bauble materials
    const jewelMats = JEWEL_PALETTE.map((hex) => {
      const c = new THREE.Color(hex);
      return new THREE.MeshPhysicalMaterial({
        color: c,
        roughness: 0.07,
        metalness: 0.18,
        clearcoat: 1,
        clearcoatRoughness: 0.04,
        envMapIntensity: 1.8,
        emissive: c.clone().multiplyScalar(0.055),
        specularIntensity: 1,
      });
    });
    const antiqueMats = ANTIQUE_PALETTE.map((hex) => {
      const c = new THREE.Color(hex);
      return new THREE.MeshPhysicalMaterial({
        color: c,
        roughness: 0.25,
        metalness: 0.76,
        clearcoat: 0.62,
        clearcoatRoughness: 0.15,
        envMapIntensity: 2.05,
        emissive: c.clone().multiplyScalar(0.075),
        flatShading: true,
      });
    });
    const ceramicPairs: [string, string][] = [
      ['#b5362c', '#f2ead8'],
      ['#357257', '#f2ead8'],
      ['#2f5680', '#f2ead8'],
      ['#c8963f', '#f7efe0'],
      ['#8c526f', '#f2ead8'],
    ];
    const ceramicMats = ceramicPairs.map(
      ([a, b]) =>
        new THREE.MeshPhysicalMaterial({
          map: ceramicStripeTexture(a, b),
          roughness: 0.34,
          metalness: 0.02,
          clearcoat: 0.62,
          clearcoatRoughness: 0.18,
          envMapIntensity: 1.15,
        }),
    );

    // Candy cane
    const caneCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.11, -0.62, 0),
      new THREE.Vector3(-0.11, -0.34, 0),
      new THREE.Vector3(-0.11, -0.12, 0),
      new THREE.Vector3(-0.08, -0.02, 0),
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(0.08, -0.02, 0),
      new THREE.Vector3(0.1, -0.1, 0),
    ]);
    const caneGeo = new THREE.TubeGeometry(caneCurve, 32, 0.027, 6, false);
    const caneMat = new THREE.MeshPhysicalMaterial({
      map: candyStripeTexture(),
      roughness: 0.3,
      clearcoat: 0.55,
      clearcoatRoughness: 0.2,
      envMapIntensity: 1.1,
    });

    // Gingerbread cookies
    const cookieMat = new THREE.MeshStandardMaterial({
      map: gingerCookieTexture(),
      roughness: 0.88,
      metalness: 0,
    });
    const icingMat = new THREE.MeshStandardMaterial({ color: '#f6efe0', roughness: 0.62 });
    const starShape = (() => {
      const s = new THREE.Shape();
      for (let i = 0; i < 10; i += 1) {
        const rr = i % 2 === 0 ? 0.125 : 0.058;
        const a = Math.PI / 2 + (i * Math.PI) / 5;
        const x = Math.cos(a) * rr;
        const y = Math.sin(a) * rr;
        if (i === 0) s.moveTo(x, y);
        else s.lineTo(x, y);
      }
      s.closePath();
      return s;
    })();
    const heartShape = (() => {
      const s = new THREE.Shape();
      s.moveTo(0, -0.105);
      s.bezierCurveTo(-0.14, -0.015, -0.15, 0.095, -0.07, 0.112);
      s.bezierCurveTo(-0.026, 0.122, 0, 0.085, 0, 0.056);
      s.bezierCurveTo(0, 0.085, 0.026, 0.122, 0.07, 0.112);
      s.bezierCurveTo(0.15, 0.095, 0.14, -0.015, 0, -0.105);
      return s;
    })();
    const roundShape = (() => {
      const s = new THREE.Shape();
      s.absarc(0, 0, 0.108, 0, Math.PI * 2, false);
      return s;
    })();
    const cookieGeos = [starShape, heartShape, roundShape].map((shape) => {
      const g = new THREE.ExtrudeGeometry(shape, {
        depth: 0.036,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.011,
        bevelSegments: 2,
        curveSegments: 10,
      });
      g.center();
      return g;
    });
    const dotGeo = new THREE.SphereGeometry(0.013, 6, 4);
    const stringGeo = new THREE.CylinderGeometry(0.0038, 0.0038, 1, 4);

    return {
      goldCap,
      stringMat,
      sphereGeo,
      capGeo,
      loopGeo,
      ribbedGeo,
      jewelMats,
      antiqueMats,
      ceramicMats,
      caneGeo,
      caneMat,
      cookieMat,
      icingMat,
      cookieGeos,
      dotGeo,
      stringGeo,
    };
  }, []);

  useEffect(() => {
    return () => {
      resources.goldCap.dispose();
      resources.stringMat.dispose();
      resources.sphereGeo.dispose();
      resources.capGeo.dispose();
      resources.loopGeo.dispose();
      resources.ribbedGeo.dispose();
      resources.jewelMats.forEach((m) => m.dispose());
      resources.antiqueMats.forEach((m) => m.dispose());
      resources.ceramicMats.forEach((m) => m.dispose());
      resources.caneGeo.dispose();
      resources.caneMat.dispose();
      resources.cookieMat.dispose();
      resources.icingMat.dispose();
      resources.cookieGeos.forEach((g) => g.dispose());
      resources.dotGeo.dispose();
      resources.stringGeo.dispose();
    };
  }, [resources]);

  const startRef = useRef<number | null>(null);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    pivotRefs.current.forEach((pivot, i) => {
      if (!pivot) return;
      const item = items[i];
      if (!item) return;
      const raw = reducedMotion ? 1 : clamp01((local - item.delay) / 0.55);
      const pop = reducedMotion ? 1 : easeOutBack(raw);
      pivot.scale.setScalar(Math.max(0.0001, pop));
      if (reducedMotion) {
        pivot.rotation.set(0, 0, 0);
        return;
      }
      const sway = clamp01(raw);
      pivot.rotation.z = Math.sin(t * 0.72 + item.phase) * 0.036 * sway;
      pivot.rotation.x = Math.cos(t * 0.57 + item.phase * 1.3) * 0.022 * sway;
    });

    // Animate the light reflections on the glass ornaments.
    if (glintGeo && glints && lights !== 'ninguna') {
      const attr = glintGeo.getAttribute('color') as THREE.BufferAttribute | null;
      if (attr) {
        const arr = attr.array as Float32Array;
        const anim: LightAnim = reducedMotion ? 'steady' : lightAnim;
        const drift = (anim === 'twinkle' || anim === 'chase') && !reducedMotion ? t * 0.085 : 0;
        const boost = sceneLight === 'night' ? 1.12 : 1;
        const c = scratchColor;
        for (let i = 0; i < glints.length; i += 1) {
          const g = glints[i];
          const pulse = reflectionPulse(anim, t, g.phase);
          if (lights === 'calidas') {
            c.setHSL(0.075 + g.hue * 0.05, 0.9, 0.7, THREE.SRGBColorSpace);
          } else {
            c.setHSL((g.hue + drift) % 1, 0.95, 0.58, THREE.SRGBColorSpace);
          }
          arr[i * 3] = c.r * pulse * boost;
          arr[i * 3 + 1] = c.g * pulse * boost;
          arr[i * 3 + 2] = c.b * pulse * boost;
        }
        attr.needsUpdate = true;
      }
    }
  });

  if (ornaments === 'ninguna') return null;

  return (
    <group>
      {items.map((item, i) => {
        const isCane = item.kind === 'cane';
        const isCookie = item.kind === 'cookie';
        const r = item.radius;
        // Cookie geometry reaches ~0.125 units from its centre, so the drop
        // scales with the cookie size and keeps it attached to the thread.
        const drop = item.stringLen + (isCookie ? 0.125 * item.radius : isCane ? 0.0 : r);
        const mat =
          ornaments === 'cristal'
            ? resources.jewelMats[item.colorIndex % resources.jewelMats.length]
            : ornaments === 'antiguas'
              ? resources.antiqueMats[item.colorIndex % resources.antiqueMats.length]
              : ornaments === 'ceramica'
                ? resources.ceramicMats[item.colorIndex % resources.ceramicMats.length]
                : null;
        return (
          <group
            key={item.key}
            position={item.anchor}
            ref={(el) => void (pivotRefs.current[i] = el)}
          >
            {/* hanging thread */}
            <mesh
              geometry={resources.stringGeo}
              material={resources.stringMat}
              position={[0, -item.stringLen / 2, 0]}
              scale={[1, Math.max(0.02, item.stringLen), 1]}
            />
            {isCane ? (
              <group position={[0, -drop, 0]} rotation={[0, item.rotY, item.tilt * 0.5]} scale={item.radius}>
                <mesh geometry={resources.caneGeo} material={resources.caneMat} castShadow />
              </group>
            ) : isCookie ? (
              <group position={[0, -drop, 0]} rotation={[0, item.rotY + Math.PI, item.tilt * 0.4]} scale={[item.radius, item.radius, item.radius]}>
                <mesh geometry={resources.cookieGeos[item.cookieShape]} material={resources.cookieMat} castShadow />
                {/* simple icing dots on the front face */}
                <mesh geometry={resources.dotGeo} material={resources.icingMat} position={[-0.035, 0.035, 0.028]} />
                <mesh geometry={resources.dotGeo} material={resources.icingMat} position={[0.035, 0.035, 0.028]} />
                <mesh geometry={resources.dotGeo} material={resources.icingMat} position={[0, -0.025, 0.028]} />
                <mesh geometry={resources.dotGeo} material={resources.icingMat} position={[0, 0.075, 0.028]} scale={0.7} />
              </group>
            ) : (
              <group position={[0, -drop, 0]} rotation={[0, item.rotY, item.tilt * 0.25]}>
                {/* cap and loop sit above the bauble */}
                <mesh geometry={resources.capGeo} material={resources.goldCap} position={[0, r * 0.98, 0]} />
                <mesh geometry={resources.loopGeo} material={resources.goldCap} position={[0, r * 1.15, 0]} rotation={[Math.PI / 2, 0, 0]} />
                <mesh
                  geometry={ornaments === 'antiguas' ? resources.ribbedGeo : resources.sphereGeo}
                  material={mat ?? resources.jewelMats[0]}
                  scale={[r, r * (ornaments === 'antiguas' ? 1 : 1.07), r]}
                  castShadow
                  receiveShadow
                />
              </group>
            )}
          </group>
        );
      })}
      {glintGeo && lights !== 'ninguna' && (
        <points geometry={glintGeo} frustumCulled={false} renderOrder={8}>
          <pointsMaterial
            map={softDotTexture()}
            size={sceneLight === 'night' || sceneLight === 'dusk' ? 0.36 : 0.3}
            sizeAttenuation
            transparent
            opacity={sceneLight === 'night' ? 0.98 : 0.92}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
            vertexColors
            color="#ffffff"
          />
        </points>
      )}
    </group>
  );
}
