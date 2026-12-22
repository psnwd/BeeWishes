import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import type { LightAnim, Lights, SceneLight, TreeColor, TreeType } from '../types';
import { colorHex } from '../lib/catalog';
import { TREE_MODEL_URL } from '../lib/cdnAssets';
import { useSceneStore } from '../store/scene';
import { softDotTexture, softHaloTexture } from './textures';

// Served from UploadThing's CDN (src/lib/cdnAssets.json); local /models copy is the fallback.
const TREE_URL = TREE_MODEL_URL;

export interface TreeProfile {
  sx: number;
  sy: number;
  sz: number;
  y: number;
  top: number;
  frameW: number;
  frameH: number;
  centerY: number;
}

/** CC0 "Decorated Christmas Tree" by tevy.dev (LOD1), with four silhouettes. */
export const TREE_PROFILES: Record<TreeType, TreeProfile> = {
  clasico: { sx: 2.15, sy: 2.15, sz: 2.15, y: -0.42, top: 4.87, frameW: 5.7, frameH: 6.7, centerY: 2.65 },
  grande: { sx: 2.42, sy: 2.72, sz: 2.42, y: -0.576, top: 6.137, frameW: 5.9, frameH: 7.9, centerY: 3.25 },
  esbelto: { sx: 1.62, sy: 2.38, sz: 1.62, y: -0.459, top: 5.414, frameW: 5.3, frameH: 6.75, centerY: 2.85 },
  // Fat: same floor line as Classic, a little shorter and noticeably fuller, so
  // the silhouette reads as a plush, round fir rather than a stretched cone.
  gordo: { sx: 2.78, sy: 2.12, sz: 2.78, y: -0.435, top: 4.781, frameW: 6.2, frameH: 6.75, centerY: 2.58 },
};

export function getTreeProfile(treeType: TreeType | string | undefined | null): TreeProfile {
  return TREE_PROFILES[(treeType as TreeType) ?? 'clasico'] ?? TREE_PROFILES.clasico;
}

const MODEL_SCALE = 2.15;
const MODEL_Y = -0.42;

export const TREE_TOP = TREE_PROFILES.clasico.top;

const configureTreeLoader = (loader: GLTFLoader) => {
  loader.setMeshoptDecoder(MeshoptDecoder);
};
useLoader.preload(GLTFLoader, TREE_URL, configureTreeLoader);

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

/**
 * Outer foliage radius at world height y, sampled from the model's needle
 * geometry. Used to drape beads / garlands just inside the branch tips.
 */
const RADIUS_PROFILE: [number, number][] = [
  [0.3, 1.42],
  [0.46, 1.56],
  [0.66, 1.72],
  [0.88, 1.63],
  [1.08, 1.86],
  [1.3, 1.76],
  [1.52, 1.5],
  [1.74, 1.2],
  [1.96, 1.18],
  [2.2, 1.1],
  [2.4, 1.04],
  [2.6, 0.9],
  [2.82, 0.85],
  [3.02, 0.78],
  [3.24, 0.7],
  [3.46, 0.66],
  [3.68, 0.6],
  [3.9, 0.56],
  [4.12, 0.52],
  [4.34, 0.5],
  [4.6, 0.4],
  [4.88, 0.18],
];

export function surfaceRadiusAt(y: number, treeType: TreeType | string = 'clasico'): number {
  const prof = getTreeProfile(treeType);
  // Map world height back through the profile to the sampled classic model.
  const localY = (y - prof.y) / prof.sy;
  const canonicalY = localY * MODEL_SCALE + MODEL_Y;
  const p = RADIUS_PROFILE;
  if (canonicalY <= p[0][0]) return 0;
  if (canonicalY >= p[p.length - 1][0]) return 0;
  for (let i = 0; i < p.length - 1; i += 1) {
    const [y0, r0] = p[i];
    const [y1, r1] = p[i + 1];
    if (canonicalY <= y1) {
      const k = (canonicalY - y0) / Math.max(0.0001, y1 - y0);
      return ((r0 + (r1 - r0) * k) * 0.55 * prof.sx) / MODEL_SCALE;
    }
  }
  return 0;
}

/** World height on a tree profile that matches a height on the classic model. */
export function treeWorldY(canonicalY: number, treeType: TreeType | string = 'clasico'): number {
  const prof = getTreeProfile(treeType);
  return prof.y + prof.sy * ((canonicalY - MODEL_Y) / MODEL_SCALE);
}

function foliageTint(id: TreeColor): THREE.Color {
  const c = new THREE.Color(colorHex(id));
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const lightTree = hsl.l > 0.55;
  // Keep dark glaze colours deep and fir-like: only lift them a little, never to neon mint.
  c.setHSL(
    hsl.h,
    Math.min(0.62, lightTree ? hsl.s * 0.82 : hsl.s + 0.16),
    Math.min(lightTree ? 0.68 : 0.42, hsl.l + (lightTree ? 0.03 : 0.175)),
  );
  return c;
}

type NeedleTransform = {
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: [number, number, number];
};

interface TreeMaterials {
  needles: THREE.MeshStandardMaterial | null;
  needleGeo: THREE.BufferGeometry | null;
  needleTransform: NeedleTransform | null;
  bulbs: THREE.MeshStandardMaterial | null;
  baubles: { mat: THREE.MeshStandardMaterial; base: { color: THREE.Color; roughness: number; metalness: number } }[];
  bulbMesh: THREE.Mesh | null;
  baubleGroup: THREE.Object3D | null;
  lightsGroup: THREE.Object3D | null;
  coloredBulbMat: THREE.MeshBasicMaterial | null;
  warmBulbMat: THREE.MeshBasicMaterial | null;
  /** One centroid per bulb (tree-model space), not one per mesh vertex. */
  bulbCenters: Float32Array | null;
  /** Stable hue offset (0..1) per bulb center. */
  bulbCenterHues: Float32Array | null;
  /** Stable hue offset (0..1) per bulb vertex, matching its bulb center. */
  bulbVertexHues: Float32Array | null;
  /** Normalised angle around the tree (0..1) per bulb center — drives the chasing wave. */
  bulbCenterChase: Float32Array | null;
  /** Normalised angle around the tree (0..1) per bulb vertex, matching its center. */
  bulbVertexChase: Float32Array | null;
}

/**
 * The GLTF loader caches one shared scene per URL, while each TreeModel swaps
 * the bulb mesh's material for its own animated material. Remember the source
 * bulb mesh/material and bulb clustering for that scene so the next page mount
 * can still find the lamps and show their glow.
 */
type BulbSource = {
  mesh: THREE.Mesh;
  material: THREE.Material;
  centers: Float32Array;
  centerHues: Float32Array;
  vertexHues: Float32Array;
  centerChase: Float32Array;
  vertexChase: Float32Array;
};

const bulbSources = new WeakMap<THREE.Object3D, BulbSource>();

/** Normalised angle around the tree's vertical axis (0..1). */
function anglePhase(x: number, z: number): number {
  return ((Math.atan2(x, z) / (Math.PI * 2) + 1) % 1 + 1) % 1;
}

/** Transform of `object` relative to `root`, ignoring any transform on `root`'s parents. */
function matrixRelativeTo(object: THREE.Object3D, root: THREE.Object3D): THREE.Matrix4 {
  const chain: THREE.Object3D[] = [];
  let node: THREE.Object3D | null = object;
  while (node && node !== root) {
    chain.unshift(node);
    node = node.parent;
  }
  const out = new THREE.Matrix4();
  for (const item of chain) {
    item.updateMatrix();
    out.multiply(item.matrix);
  }
  return out;
}

/**
 * Radius in tree-model units for grouping the bulb mesh's vertices into bulbs.
 * The GLB stores all ~240 bulbs as one merged geometry (about 29 vertices each,
 * split across seam shells), so a connected-component / proximity merge is
 * needed to find real bulb centers.
 */
const BULB_CLUSTER_RADIUS = 0.05;

function collectBulbs(mesh: THREE.Mesh, matrixWorld: THREE.Matrix4) {
  const pos = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
  if (!pos) return null;
  const count = pos.count;
  const world = new Float32Array(count * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i += 1) {
    v.fromBufferAttribute(pos, i).applyMatrix4(matrixWorld);
    world[i * 3] = v.x;
    world[i * 3 + 1] = v.y;
    world[i * 3 + 2] = v.z;
  }

  const r = BULB_CLUSTER_RADIUS;
  const r2 = r * r;
  const inv = 1 / r;
  const grid = new Map<string, number[]>();
  for (let i = 0; i < count; i += 1) {
    const k = `${Math.floor(world[i * 3] * inv)},${Math.floor(world[i * 3 + 1] * inv)},${Math.floor(world[i * 3 + 2] * inv)}`;
    let list = grid.get(k);
    if (!list) {
      list = [];
      grid.set(k, list);
    }
    list.push(i);
  }

  const clusterOf = new Int32Array(count).fill(-1);
  const centers: number[] = [];
  const centerHues: number[] = [];
  const centerChase: number[] = [];
  const queue: number[] = [];
  for (let i = 0; i < count; i += 1) {
    if (clusterOf[i] !== -1) continue;
    const id = centers.length / 3;
    clusterOf[i] = id;
    queue.length = 0;
    queue.push(i);
    let sx = 0;
    let sy = 0;
    let sz = 0;
    for (let qi = 0; qi < queue.length; qi += 1) {
      const a = queue[qi];
      const ax = world[a * 3];
      const ay = world[a * 3 + 1];
      const az = world[a * 3 + 2];
      sx += ax;
      sy += ay;
      sz += az;
      const gx = Math.floor(ax * inv);
      const gy = Math.floor(ay * inv);
      const gz = Math.floor(az * inv);
      for (let dx = -1; dx <= 1; dx += 1) {
        for (let dy = -1; dy <= 1; dy += 1) {
          for (let dz = -1; dz <= 1; dz += 1) {
            const list = grid.get(`${gx + dx},${gy + dy},${gz + dz}`);
            if (!list) continue;
            for (let li = 0; li < list.length; li += 1) {
              const b = list[li];
              if (clusterOf[b] !== -1) continue;
              const ex = world[b * 3] - ax;
              const ey = world[b * 3 + 1] - ay;
              const ez = world[b * 3 + 2] - az;
              if (ex * ex + ey * ey + ez * ez <= r2) {
                clusterOf[b] = id;
                queue.push(b);
              }
            }
          }
        }
      }
    }
    const cx = sx / queue.length;
    const cy = sy / queue.length;
    const cz = sz / queue.length;
    centers.push(cx, cy, cz);
    centerHues.push(hash01(cx, cy, cz));
    centerChase.push(anglePhase(cx, cz));
  }

  const vertexHues = new Float32Array(count);
  const vertexChase = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    vertexHues[i] = centerHues[clusterOf[i]];
    vertexChase[i] = centerChase[clusterOf[i]];
  }
  return {
    centers: new Float32Array(centers),
    centerHues: new Float32Array(centerHues),
    vertexHues,
    centerChase: new Float32Array(centerChase),
    vertexChase,
  };
}

function applyOrnaments(m: TreeMaterials) {
  // The GLB ships its own painted bauble spheres. They are hidden because the
  // dedicated <Ornaments> layer renders the real items for every style (glass,
  // vintage and ceramic baubles, striped candy canes, gingerbread cookies) and
  // positions them for the selected tree profile.
  if (m.baubleGroup) m.baubleGroup.visible = false;
}

function hash01(x: number, y: number, z: number): number {
  const cx = Math.round(x * 14);
  const cy = Math.round(y * 14);
  const cz = Math.round(z * 14);
  return (Math.abs((cx * 73856093) ^ (cy * 19349663) ^ (cz * 83492791)) % 1000) / 1000;
}

/**
 * Vivid bulb colour from a 0..1 hue.
 *
 * Three.js `Color.setHSL` defaults to the linear working colour space, which
 * makes every hue come out as a washed-out pastel once output to sRGB (bright
 * bulbs then read as white). Convert from sRGB instead and keep saturation at
 * 100% so the colours stay saturated on screen.
 */
function setBulbColor(color: THREE.Color, hue: number) {
  const h = ((hue % 1) + 1) % 1;
  color.setHSL(h, 1, 0.5, THREE.SRGBColorSpace);
  return color;
}

/** Warm-white / amber bulb tint from a 0..1 per-bulb offset. */
function setWarmBulbColor(color: THREE.Color, hue: number, lightness = 0.62) {
  const h = ((hue % 1) + 1) % 1;
  color.setHSL(0.074 + h * 0.036, 0.92, lightness, THREE.SRGBColorSpace);
  return color;
}

/**
 * Choose a spread of real bulbs to carry point lights. Farthest-point
 * sampling over the front-facing bulbs gives even pools of light up the tree
 * instead of one giant source in the middle.
 */
function pickBulbAnchors(centers: Float32Array, hues: Float32Array, count: number) {
  const total = hues.length;
  const pool: number[] = [];
  for (let i = 0; i < total; i += 1) {
    if (centers[i * 3 + 2] > -0.14) pool.push(i);
  }
  if (pool.length < count) {
    for (let i = 0; i < total; i += 1) if (!pool.includes(i)) pool.push(i);
  }
  const chosen: number[] = [];
  const minDist = new Float32Array(total).fill(Infinity);
  let seed = pool[0] ?? 0;
  let best = Infinity;
  for (const i of pool) {
    const dx = centers[i * 3];
    const dy = centers[i * 3 + 1] - 1.78;
    const dz = centers[i * 3 + 2] - 0.32;
    const d = dx * dx + dy * dy + dz * dz;
    if (d < best) {
      best = d;
      seed = i;
    }
  }
  const take = (pick: number) => {
    chosen.push(pick);
    minDist[pick] = 0;
    const px = centers[pick * 3];
    const py = centers[pick * 3 + 1];
    const pz = centers[pick * 3 + 2];
    for (const i of pool) {
      const dx = centers[i * 3] - px;
      const dy = centers[i * 3 + 1] - py;
      const dz = centers[i * 3 + 2] - pz;
      const d = dx * dx + dy * dy + dz * dz;
      if (d < minDist[i]) minDist[i] = d;
    }
  };
  take(seed);
  while (chosen.length < Math.min(count, pool.length)) {
    let next = -1;
    let far = -1;
    for (const i of pool) {
      if (minDist[i] > far) {
        far = minDist[i];
        next = i;
      }
    }
    if (next < 0) break;
    take(next);
  }
  return chosen.map((i) => ({
    x: centers[i * 3],
    y: centers[i * 3 + 1],
    z: centers[i * 3 + 2],
    hue: hues[i] ?? hash01(centers[i * 3], centers[i * 3 + 1], centers[i * 3 + 2]),
    chase: anglePhase(centers[i * 3], centers[i * 3 + 2]),
  }));
}

/**
 * Per-bulb brightness multiplier for the selected light animation.
 * Values can go slightly above 1 so bulbs read as bright little lamps.
 */
function lightPulse(anim: LightAnim, t: number, hue: number, chase: number): number {
  switch (anim) {
    case 'steady':
      return 1.14;
    case 'blink':
      // Every lamp switches on and off together, but the "off" phase keeps a
      // clear ember glow (~40% brightness) so the lights never vanish completely.
      return 0.4 + 0.72 * Math.pow(Math.max(0, Math.sin(t * 3.4)), 0.7);
    case 'chase':
      // A bright crest travels around the tree while the rest stays clearly lit
      // (never below ~60%), so the glow is visible at every moment of the wave.
      return 0.6 + 0.74 * Math.pow(0.5 + 0.5 * Math.sin(t * 3.0 - chase * Math.PI * 2), 1.8);
    default:
      // twinkle: each lamp breathes on its own phase, always glowing.
      return 0.86 + 0.24 * Math.sin(t * 2.9 + hue * 41);
  }
}

function ensureBulbColorAttribute(m: TreeMaterials): THREE.BufferAttribute | null {
  if (!m.bulbMesh || !m.bulbVertexHues) return null;
  const geo = m.bulbMesh.geometry as THREE.BufferGeometry;
  const existing = geo.getAttribute('color') as THREE.BufferAttribute | undefined;
  // The GLB ships a white byte colour attribute; replace it with float colours we can animate.
  if (existing && existing.array instanceof Float32Array && existing.count === m.bulbVertexHues.length) {
    return existing;
  }
  const attr = new THREE.BufferAttribute(new Float32Array(m.bulbVertexHues.length * 3), 3);
  geo.setAttribute('color', attr);
  return attr;
}

function ensureColoredBulbs(m: TreeMaterials) {
  if (!m.bulbMesh || !m.bulbVertexHues) return;
  const attr = ensureBulbColorAttribute(m);
  if (attr) {
    const hues = m.bulbVertexHues;
    const arr = attr.array as Float32Array;
    const c = new THREE.Color();
    for (let i = 0; i < hues.length; i += 1) {
      setBulbColor(c, hues[i]);
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    attr.needsUpdate = true;
  }
  if (!m.coloredBulbMat) {
    m.coloredBulbMat = new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false });
  }
  m.bulbMesh.material = m.coloredBulbMat;
}

function ensureWarmBulbs(m: TreeMaterials) {
  if (!m.bulbMesh || !m.bulbVertexHues) return;
  const attr = ensureBulbColorAttribute(m);
  if (attr) {
    const hues = m.bulbVertexHues;
    const arr = attr.array as Float32Array;
    const c = new THREE.Color();
    for (let i = 0; i < hues.length; i += 1) {
      setWarmBulbColor(c, hues[i]);
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    attr.needsUpdate = true;
  }
  if (!m.warmBulbMat) {
    // Unlit, per-bulb vertex colours so each warm lamp can twinkle on its own.
    m.warmBulbMat = new THREE.MeshBasicMaterial({ color: '#ffffff', vertexColors: true, toneMapped: false });
  }
  m.bulbMesh.material = m.warmBulbMat;
}

function applyLights(m: TreeMaterials, lights: Lights) {
  if (m.lightsGroup) m.lightsGroup.visible = lights !== 'ninguna';
  if (!m.bulbMesh) return;

  if (lights === 'colores') {
    ensureColoredBulbs(m);
    return;
  }
  if (lights === 'calidas') {
    ensureWarmBulbs(m);
    return;
  }
  if (m.bulbs) m.bulbMesh.material = m.bulbs;
}

function collectMaterials(gltf: GLTF, maxAniso = 4): TreeMaterials {
  const result: TreeMaterials = {
    needles: null,
    needleGeo: null,
    needleTransform: null,
    bulbs: null,
    baubles: [],
    bulbMesh: null,
    baubleGroup: null,
    lightsGroup: null,
    coloredBulbMat: null,
    warmBulbMat: null,
    bulbCenters: null,
    bulbCenterHues: null,
    bulbVertexHues: null,
    bulbCenterChase: null,
    bulbVertexChase: null,
  };
  const seen = new Set<THREE.Material>();
  const cachedBulbs = bulbSources.get(gltf.scene);
  if (cachedBulbs) {
    result.bulbMesh = cachedBulbs.mesh;
    result.bulbs = cachedBulbs.material as THREE.MeshStandardMaterial;
    result.bulbCenters = cachedBulbs.centers;
    result.bulbCenterHues = cachedBulbs.centerHues;
    result.bulbVertexHues = cachedBulbs.vertexHues;
    result.bulbCenterChase = cachedBulbs.centerChase;
    result.bulbVertexChase = cachedBulbs.vertexChase;
  }

  gltf.scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.Material[];
    for (const raw of mats) {
      if (seen.has(raw)) continue;
      seen.add(raw);
      const mat = raw as THREE.MeshStandardMaterial;
      const name = mat.name || '';
      if (name.startsWith('tree_needles')) {
        // Soft, lush foliage: alpha-to-coverage feathering with a slightly lower
        // cutout threshold keeps the boughs full without harsh pixelated edges.
        mat.alphaTest = 0.42;
        mat.alphaToCoverage = true;
        mat.transparent = false;
        mat.depthWrite = true;
        mat.roughness = 0.78;
        mat.metalness = 0;
        mat.envMapIntensity = 0.4;
        mat.side = THREE.DoubleSide;
        for (const tex of [mat.map, mat.normalMap]) {
          if (tex) {
            tex.anisotropy = maxAniso;
            tex.needsUpdate = true;
          }
        }
        if (mat.normalScale) mat.normalScale.set(1.15, 1.15);
        result.needles = mat;
      } else if (name === 'bulb') {
        mat.color.set('#ffc27a');
        mat.emissive.set('#ff7a20');
        mat.emissiveIntensity = 1.55;
        mat.roughness = 0.34;
        mat.envMapIntensity = 0.4;
        result.bulbs = mat;
      } else if (name.startsWith('bauble_')) {
        result.baubles.push({
          mat,
          base: { color: mat.color.clone(), roughness: mat.roughness, metalness: mat.metalness },
        });
        mat.envMapIntensity = 1.3;
      } else if (name.startsWith('tree_')) {
        mat.envMapIntensity = 0.4;
        for (const tex of [mat.map, mat.normalMap]) {
          if (tex) {
            tex.anisotropy = maxAniso;
            tex.needsUpdate = true;
          }
        }
      }
    }
    if (mesh.material === result.bulbs) result.bulbMesh = mesh;
    if ((mesh.material as THREE.Material)?.name === 'bulb') result.bulbMesh = mesh;

    const parentName = obj.parent?.name || '';
    const matNames = mats.map((x) => x.name).join(',');
    if (parentName.startsWith('baubles') || matNames.includes('bauble_')) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    } else if (parentName.startsWith('lights') || matNames.includes('light_wire') || matNames.includes('bulb')) {
      mesh.castShadow = false;
      mesh.receiveShadow = false;
    } else if (parentName.startsWith('needles') || matNames.includes('tree_needles')) {
      mesh.castShadow = true;
      mesh.receiveShadow = false;
      mesh.frustumCulled = false;
    } else {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
  });

  // Locate the needle mesh and its transform relative to the model root so the
  // renderer can add rotated inner layers of foliage that fill thin spots.
  if (result.needles) {
    gltf.scene.updateMatrixWorld(true);
    const inverse = new THREE.Matrix4().copy(gltf.scene.matrixWorld).invert();
    gltf.scene.traverse((obj) => {
      if (result.needleGeo) return;
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      if (!mats.includes(result.needles!)) return;
      const local = new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld);
      const position = new THREE.Vector3();
      const quaternion = new THREE.Quaternion();
      const scale = new THREE.Vector3();
      local.decompose(position, quaternion, scale);
      result.needleGeo = mesh.geometry;
      result.needleTransform = {
        position: position.toArray() as [number, number, number],
        quaternion: quaternion.toArray() as [number, number, number, number],
        scale: scale.toArray() as [number, number, number],
      };
    });
  }

  result.baubleGroup = gltf.scene.getObjectByName('baubles_lod1') ?? gltf.scene.getObjectByName('baubles') ?? null;
  result.lightsGroup = gltf.scene.getObjectByName('lights_lod1') ?? gltf.scene.getObjectByName('lights') ?? null;
  if (result.baubleGroup) {
    result.baubleGroup.traverse((o) => {
      (o as THREE.Mesh).castShadow = false;
    });
  }
  if (result.lightsGroup) {
    result.lightsGroup.traverse((o) => {
      (o as THREE.Mesh).castShadow = false;
    });
  }
  // Make sure the bulb mesh is discovered even if material was shared or a
  // previous page mount replaced the cached GLTF's material.
  if (!result.bulbMesh) {
    gltf.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && (mesh.material as THREE.Material)?.name === 'bulb') result.bulbMesh = mesh;
    });
  }
  if (!result.bulbMesh && result.lightsGroup) {
    // The bulb primitive has thousands of vertices; the wire is much smaller.
    // The largest mesh under the lights group is the lamp geometry.
    let best: THREE.Mesh | null = null;
    let bestCount = 0;
    result.lightsGroup.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (!mesh.isMesh) return;
      const count = mesh.geometry?.getAttribute('position')?.count ?? 0;
      if (count > bestCount) {
        best = mesh;
        bestCount = count;
      }
    });
    if (best && bestCount > 1000) {
      result.bulbMesh = best;
      if (!result.bulbs) result.bulbs = (best as THREE.Mesh).material as THREE.MeshStandardMaterial;
    }
  }
  // Cluster the merged bulb mesh into actual bulbs: one stable hue per bulb,
  // and one halo point per bulb center instead of one per geometry vertex.
  if (result.bulbMesh && !result.bulbCenters) {
    // The cached GLTF scene can still be parented to the previous page's tree
    // group while the next page renders. Measure the bulbs in the scene's own
    // coordinate space so halo points always sit exactly on the tree.
    const bulbs = collectBulbs(result.bulbMesh, matrixRelativeTo(result.bulbMesh, gltf.scene));
    if (bulbs) {
      result.bulbCenters = bulbs.centers;
      result.bulbCenterHues = bulbs.centerHues;
      result.bulbVertexHues = bulbs.vertexHues;
      result.bulbCenterChase = bulbs.centerChase;
      result.bulbVertexChase = bulbs.vertexChase;
    }
  }
  if (
    !cachedBulbs &&
    result.bulbMesh &&
    result.bulbs &&
    result.bulbCenters &&
    result.bulbCenterHues &&
    result.bulbVertexHues &&
    result.bulbCenterChase &&
    result.bulbVertexChase
  ) {
    bulbSources.set(gltf.scene, {
      mesh: result.bulbMesh,
      material: result.bulbs,
      centers: result.bulbCenters,
      centerHues: result.bulbCenterHues,
      vertexHues: result.bulbVertexHues,
      centerChase: result.bulbCenterChase,
      vertexChase: result.bulbVertexChase,
    });
  }
  return result;
}

function TreeModel({
  color,
  treeType,
  lights,
  lightAnim,
  sceneLight = 'soft',
  lowPower = false,
}: {
  color: TreeColor;
  treeType: TreeType;
  lights: Lights;
  lightAnim: LightAnim;
  sceneLight?: SceneLight;
  lowPower?: boolean;
}) {
  const profile = getTreeProfile(treeType);
  const gltf = useLoader(GLTFLoader, TREE_URL, configureTreeLoader);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const rootRef = useRef<THREE.Group | null>(null);
  const bulbLightsRef = useRef<(THREE.PointLight | null)[]>([]);
  const tempColor = useMemo(() => new THREE.Color(), []);
  const startRef = useRef<number | null>(null);
  const lastBulbPaintRef = useRef({ t: -1, anim: '', lights: '' });

  const gl = useThree((s) => s.gl);
  const materials = useMemo(() => collectMaterials(gltf, Math.min(8, gl.capabilities.getMaxAnisotropy() || 4)), [gltf, gl]);
  const targetTint = useMemo(() => foliageTint(color), [color]);

  // Extra inner layers of the same needle mesh, rotated and tucked slightly
  // inside the outer crown. They cost almost nothing (the foliage mesh is only
  // ~2.7k triangles) and hide see-through gaps, so the fir reads full and plush.
  const needleLayers = useMemo(
    () => [
      { rotY: 1.72, sx: 0.93, sy: 0.992 },
      { rotY: 3.42, sx: 0.86, sy: 0.975 },
      ...(lowPower ? [] : [{ rotY: 5.05, sx: 0.8, sy: 0.955 }]),
    ],
    [lowPower],
  );

  // A distributed set of real lights sitting on actual bulbs so the string
  // genuinely illuminates needles, ornaments, gifts and table around it.
  const bulbAnchors = useMemo(() => {
    const centers = materials.bulbCenters;
    const hues = materials.bulbCenterHues;
    if (!centers || !hues) return [];
    return pickBulbAnchors(centers, hues, lowPower ? 4 : 6);
  }, [materials, lowPower]);

  // One soft additive halo per actual bulb, centred on that bulb.
  const glowGeometry = useMemo(() => {
    const centers = materials.bulbCenters;
    const hues = materials.bulbCenterHues;
    if (!centers || !hues) return null;
    const positions = centers.slice();
    const colors = new Float32Array(hues.length * 3);
    const c = new THREE.Color();
    for (let i = 0; i < hues.length; i += 1) {
      setBulbColor(c, hues[i]);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [materials]);
  useEffect(() => () => glowGeometry?.dispose(), [glowGeometry]);

  // Brighter bulbs: larger, stronger halos and hotter cores, plus stronger real
  // anchor lights so the string visibly washes its colour over needles and gifts.
  const glowNight = sceneLight === 'night';
  const haloSize = lights === 'colores' ? (glowNight ? 0.7 : 0.5) : glowNight ? 0.7 : 0.56;
  const coreSize = lights === 'colores' ? (glowNight ? 0.34 : 0.23) : glowNight ? 0.36 : 0.26;
  const haloOpacity = glowNight ? 0.96 : lights === 'colores' ? 0.88 : 0.84;
  const coreOpacity = 1;
  const anchorGain =
    sceneLight === 'night'
      ? 1.85
      : sceneLight === 'dusk'
        ? 1.4
        : sceneLight === 'golden'
          ? lights === 'colores'
            ? 0.9
            : 1.5
          : lights === 'colores'
            ? 0.52
            : 1.2;
  // Fewer lights, stronger each: 6 spread anchors (4 on low power) cover the
  // tree while cutting the fragment-shader cost of looping every point light.
  const anchorBase = (lights === 'colores' ? 1.55 : 1.5) * anchorGain * (lowPower ? 2.1 : 1.5);

  useLayoutEffect(() => {
    applyOrnaments(materials);
  }, [materials]);

  useLayoutEffect(() => {
    applyLights(materials, lights);
  }, [materials, lights]);

  // The GLTF scene is cached across page switches; restore its original bulb
  // material in a layout cleanup (before the next page's layout effects) so
  // the next TreeModel starts from a clean source.
  useLayoutEffect(
    () => () => {
      if (materials.bulbMesh && materials.bulbs) materials.bulbMesh.material = materials.bulbs;
    },
    [materials],
  );

  useLayoutEffect(() => {
    if (materials.needles) materials.needles.color.copy(targetTint);
  }, [materials, targetTint]);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    if (startRef.current === null) startRef.current = t;
    const local = t - startRef.current;
    const intro = reducedMotion ? 1 : clamp01((local - 0.04) / 0.95);
    const settle = reducedMotion ? 1 : easeOutBack(intro);
    const root = rootRef.current;
    if (root) {
      const s = Math.max(0.0001, settle);
      root.scale.set(profile.sx * s, profile.sy * s, profile.sz * s);
      root.position.y = profile.y + (1 - easeOutCubic(intro)) * -0.18;
      root.rotation.y = reducedMotion ? 0 : (1 - easeOutCubic(intro)) * -0.36 + Math.sin(t * 0.22) * 0.024;
      root.rotation.z = reducedMotion ? 0 : Math.sin(t * 0.18 + 1.2) * 0.004;
    }
    if (materials.needles) {
      const k = 1 - Math.exp(-delta * 5.5);
      materials.needles.color.lerp(targetTint, k);
    }
    // Reduced-motion visitors get calm, steady lights.
    const anim: LightAnim = reducedMotion ? 'steady' : lightAnim;
    const ramp = reducedMotion ? 1 : clamp01((local - 0.08) / 0.9);
    // Hue drift only while the lights are actually animating.
    const drift = (anim === 'twinkle' || anim === 'chase') && !reducedMotion ? t * 0.085 : 0;
    const bulbAttr = (materials.bulbMesh?.geometry as THREE.BufferGeometry | undefined)?.getAttribute('color') as
      | THREE.BufferAttribute
      | undefined;
    const bulbHues = materials.bulbVertexHues;
    const bulbChase = materials.bulbVertexChase;
    const glowAttr = glowGeometry?.getAttribute('color') as THREE.BufferAttribute | undefined;
    const glowHues = materials.bulbCenterHues;
    const glowChase = materials.bulbCenterChase;
    const c = tempColor;
    // The bulb mesh carries ~7k vertices; repainting that whole buffer every
    // frame is wasteful for slow twinkles. Halo centres (242) and the few
    // anchor lights still update every frame; the mesh repaints at ~30 Hz and
    // only when the animation or mode actually changes.
    const paint = lastBulbPaintRef.current;
    const paintDue =
      ramp < 1 ||
      local < 1.2 ||
      paint.anim !== anim ||
      paint.lights !== lights ||
      (anim !== 'steady' && t - paint.t >= 1 / 30);
    let painted = false;

    if (lights === 'calidas') {
      // Warm amber string: steady / twinkle / blink / chase, with real bulb
      // lights washing gold over the needles, gifts and table.
      if (bulbAttr && bulbHues && paintDue) {
        const arr = bulbAttr.array as Float32Array;
        for (let i = 0; i < bulbHues.length; i += 1) {
          const h = bulbHues[i];
          const pulse = ramp * lightPulse(anim, t, h, bulbChase ? bulbChase[i] : h);
          setWarmBulbColor(c, h, 0.6 + 0.06 * Math.min(1, pulse));
          if (i * 3 + 2 < arr.length) {
            arr[i * 3] = c.r * pulse;
            arr[i * 3 + 1] = c.g * pulse;
            arr[i * 3 + 2] = c.b * pulse;
          }
        }
        bulbAttr.needsUpdate = true;
        painted = true;
      }
      if (glowAttr && glowHues) {
        const garr = glowAttr.array as Float32Array;
        for (let i = 0; i < glowHues.length; i += 1) {
          const h = glowHues[i];
          const pulse = ramp * lightPulse(anim, t, h, glowChase ? glowChase[i] : h);
          setWarmBulbColor(c, h, 0.62);
          if (i * 3 + 2 < garr.length) {
            garr[i * 3] = c.r * pulse;
            garr[i * 3 + 1] = c.g * pulse;
            garr[i * 3 + 2] = c.b * pulse;
          }
        }
        glowAttr.needsUpdate = true;
      }
      for (let i = 0; i < bulbAnchors.length; i += 1) {
        const light = bulbLightsRef.current[i];
        const a = bulbAnchors[i];
        if (!light || !a) continue;
        setWarmBulbColor(c, a.hue, 0.58);
        light.color.copy(c);
        light.intensity = anchorBase * ramp * lightPulse(anim, t, a.hue, a.chase);
      }
    } else if (lights === 'colores') {
      // Colourful: hues drift slowly around the tree while each lamp follows the
      // selected animation; anchor lights sweep matching colour across needles,
      // glass baubles and gifts.
      if (bulbAttr && bulbHues && paintDue) {
        const arr = bulbAttr.array as Float32Array;
        for (let i = 0; i < bulbHues.length; i += 1) {
          const h = bulbHues[i];
          const hue = (h + drift) % 1;
          let pulse = lightPulse(anim, t, h, bulbChase ? bulbChase[i] : h);
          if (anim === 'twinkle') pulse += 0.14 * Math.pow(Math.max(0, Math.sin(t * 1.9 + h * 71)), 6);
          setBulbColor(c, hue);
          if (i * 3 + 2 < arr.length) {
            arr[i * 3] = c.r * pulse;
            arr[i * 3 + 1] = c.g * pulse;
            arr[i * 3 + 2] = c.b * pulse;
          }
        }
        bulbAttr.needsUpdate = true;
        painted = true;
      }
      // Halos have one colour entry per bulb center, so update them separately
      // from the per-vertex bulb mesh colours.
      if (glowAttr && glowHues) {
        const garr = glowAttr.array as Float32Array;
        for (let i = 0; i < glowHues.length; i += 1) {
          const h = glowHues[i];
          const hue = (h + drift) % 1;
          let pulse = lightPulse(anim, t, h, glowChase ? glowChase[i] : h);
          if (anim === 'twinkle') pulse += 0.14 * Math.pow(Math.max(0, Math.sin(t * 1.9 + h * 71)), 6);
          setBulbColor(c, hue);
          if (i * 3 + 2 < garr.length) {
            garr[i * 3] = c.r * pulse;
            garr[i * 3 + 1] = c.g * pulse;
            garr[i * 3 + 2] = c.b * pulse;
          }
        }
        glowAttr.needsUpdate = true;
      }
      for (let i = 0; i < bulbAnchors.length; i += 1) {
        const light = bulbLightsRef.current[i];
        const a = bulbAnchors[i];
        if (!light || !a) continue;
        const hue = (a.hue + drift) % 1;
        setBulbColor(c, hue);
        light.color.copy(c);
        light.intensity = anchorBase * ramp * lightPulse(anim, t, a.hue, a.chase);
      }
    }

    // Record the last mesh repaint (also covers steady mode once it settles).
    if (paintDue && (painted || !bulbAttr)) {
      paint.t = t;
      paint.anim = anim;
      paint.lights = lights;
    }
  });

  return (
    <group ref={rootRef} position={[0, profile.y, 0]} scale={[profile.sx, profile.sy, profile.sz]}>
      <primitive object={gltf.scene} />
      {materials.needleGeo &&
        materials.needles &&
        materials.needleTransform &&
        needleLayers.map((layer, i) => (
          <group key={`needle-layer-${i}`} rotation={[0, layer.rotY, 0]} scale={[layer.sx, layer.sy, layer.sx]}>
            <mesh
              geometry={materials.needleGeo!}
              material={materials.needles!}
              position={materials.needleTransform!.position}
              quaternion={materials.needleTransform!.quaternion}
              scale={materials.needleTransform!.scale}
              castShadow={false}
              receiveShadow={false}
              frustumCulled={false}
            />
          </group>
        ))}
      {lights !== 'ninguna' &&
        bulbAnchors.map((a, i) => (
          <pointLight
            key={`bulb-light-${i}`}
            ref={(el) => {
              bulbLightsRef.current[i] = el;
            }}
            position={[a.x, a.y, a.z]}
            color={lights === 'colores' ? '#ffd9ad' : '#ffae5c'}
            intensity={anchorBase}
            distance={3.7}
            decay={2}
          />
        ))}
      {glowGeometry && lights !== 'ninguna' && (
        <>
          {/* Soft aura per bulb. */}
          <points geometry={glowGeometry} frustumCulled={false} renderOrder={6}>
            <pointsMaterial
              map={softHaloTexture()}
              size={haloSize}
              sizeAttenuation
              transparent
              opacity={haloOpacity}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
              vertexColors
              color="#ffffff"
            />
          </points>
          {/* Bright hot core per bulb, so every bulb reads as its own tiny lamp. */}
          <points geometry={glowGeometry} frustumCulled={false} renderOrder={7}>
            <pointsMaterial
              map={softDotTexture()}
              size={coreSize}
              sizeAttenuation
              transparent
              opacity={coreOpacity}
              depthWrite={false}
              blending={THREE.AdditiveBlending}
              toneMapped={false}
              vertexColors
              color="#ffffff"
            />
          </points>
        </>
      )}
    </group>
  );
}

export function Tree({
  color,
  treeType = 'clasico',
  lights = 'calidas',
  lightAnim,
  blink = false,
  sceneLight = 'soft',
  lowPower = false,
}: {
  color: TreeColor;
  treeType?: TreeType;
  lights?: Lights;
  lightAnim?: LightAnim;
  /** Legacy flag: maps to lightAnim="blink" when lightAnim is not supplied. */
  blink?: boolean;
  sceneLight?: SceneLight;
  lowPower?: boolean;
}) {
  return (
    <TreeModel
      color={color}
      treeType={treeType ?? 'clasico'}
      lights={lights}
      lightAnim={lightAnim ?? (blink ? 'blink' : 'twinkle')}
      sceneLight={sceneLight}
      lowPower={lowPower}
    />
  );
}
