import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { Lights, SceneLight, TreeLook, WallTone } from '../types';
import { useSceneStore } from '../store/scene';
import { getTreeProfile, Tree } from './Tree';
import { Topper } from './Topper';
import { Garland, Ornaments } from './Decorations';
import { Floor } from './Floor';
import { Gifts } from './Gifts';
import { StillLifeProps, TableRunner, WallPoster } from './Props';
import { Pet } from './Pets';
import { NameTag } from './NameTag';
import { MusicBox } from './MusicBox';
import type { PlacedGift } from '../lib/giftLayout';
import { DustMotes, Snow, SparkleBurst } from './Particles';
import { applyProceduralEnvironment } from './environment';
import { softHaloTexture, wallBaseShadowTexture, wallPatternTexture, wallPlasterTexture } from './textures';
import { normalizeSpinSpeed, wallHex } from '../lib/catalog';
import { quietThreeDeprecations } from './quietThreeDeprecations';

quietThreeDeprecations();

const FOV = 32;

interface LightPreset {
  key: number;
  keyColor: string;
  ambient: number;
  ambientColor: string;
  hemi: number;
  hemiSky: string;
  hemiGround: string;
  fill: number;
  fillColor: string;
  rim: number;
  rimColor: string;
  /** Overhead directional light: models the topper, gift lids and plinth top. */
  top: number;
  topColor: string;
  /** Second back/kicker light from behind-left: separates the left silhouette. */
  back: number;
  backColor: string;
  /** Low front bounce: soft table bounce that lifts undersides and gift fronts. */
  bounce: number;
  bounceColor: string;
  point: number;
  pointColor: string;
  env: number;
  exposure: number;
  bgMul: number;
  bgSat: number;
  bgHue: number;
}

/** Main-light presets. `soft` is the default so the still-life reads calm, not blown out. */
const LIGHT_PRESETS: Record<SceneLight, LightPreset> = {
  bright: {
    key: 2.15,
    keyColor: '#fff1df',
    ambient: 0.32,
    ambientColor: '#fff4e3',
    hemi: 0.42,
    hemiSky: '#fff8ee',
    hemiGround: '#c9b593',
    fill: 0.34,
    fillColor: '#d8e6f4',
    rim: 0.34,
    rimColor: '#ffe6c6',
    top: 0.24,
    topColor: '#fff8ee',
    back: 0.26,
    backColor: '#fff0dc',
    bounce: 0.12,
    bounceColor: '#ffe6c4',
    point: 1.25,
    pointColor: '#ffddb0',
    env: 0.36,
    exposure: 0.9,
    bgMul: 0.94,
    bgSat: 0.6,
    bgHue: 0,
  },
  soft: {
    key: 1.42,
    keyColor: '#fff0dc',
    ambient: 0.23,
    ambientColor: '#f8eddb',
    hemi: 0.31,
    hemiSky: '#f8f0e4',
    hemiGround: '#bfa987',
    fill: 0.23,
    fillColor: '#cfdcea',
    rim: 0.28,
    rimColor: '#ffe4c4',
    top: 0.18,
    topColor: '#fff4e6',
    back: 0.21,
    backColor: '#ffe6ca',
    bounce: 0.09,
    bounceColor: '#f7dfc2',
    point: 1.0,
    pointColor: '#ffd8a8',
    env: 0.28,
    exposure: 0.86,
    bgMul: 0.9,
    bgSat: 0.56,
    bgHue: 0,
  },
  golden: {
    key: 1.55,
    keyColor: '#ffc27f',
    ambient: 0.22,
    ambientColor: '#ffe7cc',
    hemi: 0.29,
    hemiSky: '#ffe9c8',
    hemiGround: '#b3946d',
    fill: 0.2,
    fillColor: '#e9b9a0',
    rim: 0.32,
    rimColor: '#ffd39a',
    top: 0.17,
    topColor: '#ffd9a6',
    back: 0.24,
    backColor: '#ffc98c',
    bounce: 0.09,
    bounceColor: '#ffd2a3',
    point: 1.05,
    pointColor: '#ffc982',
    env: 0.29,
    exposure: 0.87,
    bgMul: 0.9,
    bgSat: 0.92,
    bgHue: -0.018,
  },
  dusk: {
    key: 1.26,
    keyColor: '#ffc78a',
    ambient: 0.24,
    ambientColor: '#ffe4c8',
    hemi: 0.3,
    hemiSky: '#ffe6c2',
    hemiGround: '#9b7c62',
    fill: 0.23,
    fillColor: '#a8bfda',
    rim: 0.38,
    rimColor: '#ffc48c',
    top: 0.2,
    topColor: '#ffd8b4',
    back: 0.28,
    backColor: '#ffbe88',
    bounce: 0.11,
    bounceColor: '#ffc89a',
    point: 1.65,
    pointColor: '#ffc27a',
    env: 0.3,
    exposure: 0.9,
    bgMul: 0.86,
    bgSat: 0.62,
    bgHue: -0.01,
  },
  night: {
    key: 0.8,
    keyColor: '#b6c9f2',
    ambient: 0.2,
    ambientColor: '#a9bce6',
    hemi: 0.3,
    hemiSky: '#9cb5e6',
    hemiGround: '#30344a',
    fill: 0.15,
    fillColor: '#8199ca',
    rim: 0.62,
    rimColor: '#b5ccf8',
    top: 0.16,
    topColor: '#b4c8f2',
    back: 0.4,
    backColor: '#9fb7ea',
    bounce: 0.09,
    bounceColor: '#7d8fb4',
    point: 1.15,
    pointColor: '#ffb45f',
    env: 0.27,
    exposure: 0.98,
    bgMul: 1,
    bgSat: 1,
    bgHue: 0,
  },
};
function atmosphereHex(wall: WallTone, light: SceneLight): string {
  if (light === 'night') {
    const c = new THREE.Color(wallHex(wall));
    const hsl = { h: 0, s: 0, l: 0 };
    c.getHSL(hsl);
    c.setHSL(0.615 + (hsl.h - 0.09) * 0.12, 0.36, 0.09 + hsl.l * 0.015);
    return `#${c.getHexString()}`;
  }
  const p = LIGHT_PRESETS[light];
  const c = new THREE.Color(wallHex(wall));
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(
    (hsl.h + p.bgHue + 1) % 1,
    THREE.MathUtils.clamp(hsl.s * p.bgSat, 0, 0.6),
    THREE.MathUtils.clamp(hsl.l * p.bgMul, 0.12, 0.94),
  );
  return `#${c.getHexString()}`;
}

/** Wall paint colour for the current light preset: navy plaster at night. */
function wallDisplayColor(wall: WallTone, light: SceneLight): THREE.Color {
  const c = new THREE.Color(wallHex(wall));
  if (light === 'night') return c.lerp(new THREE.Color('#182338'), 0.86);
  return c.lerp(new THREE.Color('#f7f1e6'), 0.62);
}

function CameraRig({ frameW, frameH, centerY }: { frameW: number; frameH: number; centerY: number }) {
  const { camera, size, pointer } = useThree();
  const insets = useSceneStore((s) => s.insets);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const posRef = useRef<THREE.Vector3 | null>(null);
  const targetRef = useRef<THREE.Vector3 | null>(null);
  const desiredPos = useMemo(() => new THREE.Vector3(), []);
  const desiredTarget = useMemo(() => new THREE.Vector3(), []);

  useFrame((state, delta) => {
    const W = Math.max(1, size.width);
    const H = Math.max(1, size.height);
    const availW = Math.max(120, W - insets.left - insets.right);
    const availH = Math.max(120, H - insets.top - insets.bottom);
    const aspect = W / H;
    const tanHalf = Math.tan((FOV * Math.PI) / 360);
    const reqH = Math.max(frameH * (H / availH), (frameW * (W / availW)) / aspect);
    const dist = Math.min(34, Math.max(9.8, reqH / (2 * tanHalf)));
    const visibleHeight = 2 * dist * tanHalf;

    const cx = insets.left + availW / 2;
    const cy = insets.top + availH / 2;
    const shiftX = ((W / 2 - cx) * visibleHeight) / W;
    const shiftY = ((cy - H / 2) * visibleHeight) / H;

    const t = state.clock.elapsedTime;
    const parX = reducedMotion ? 0 : pointer.x * (dist / 20) * 0.5;
    const parY = reducedMotion ? 0 : pointer.y * (dist / 20) * 0.2;
    const breatheX = reducedMotion ? 0 : Math.sin(t * 0.17) * 0.08;
    const breatheY = reducedMotion ? 0 : Math.sin(t * 0.24) * 0.03;
    const orbitX = reducedMotion ? 0 : Math.sin(t * 0.105) * (dist / 18) * 0.35;

    desiredTarget.set(shiftX + parX + breatheX + orbitX * 0.35, centerY + shiftY + parY + breatheY, 0);
    desiredPos.set(shiftX + parX * 0.75 + breatheX + orbitX, centerY + 0.82 + shiftY + parY * 0.5 + breatheY, dist);

    if (!posRef.current || !targetRef.current) {
      posRef.current = desiredPos.clone();
      targetRef.current = desiredTarget.clone();
    } else {
      const k = 1 - Math.exp(-delta * (reducedMotion ? 14 : 4.6));
      posRef.current.lerp(desiredPos, k);
      targetRef.current.lerp(desiredTarget, k);
    }
    camera.position.copy(posRef.current);
    camera.lookAt(targetRef.current);
  });
  return null;
}

function Lighting({ light, lowPower }: { light: SceneLight; lowPower: boolean }) {
  const p = LIGHT_PRESETS[light];
  // The shadows here are wide, soft and low-contrast, so a 1024 map is
  // indistinguishable from 2048 while costing a fraction of the refresh pass.
  const shadowSize = lowPower ? 1024 : 2048;
  return (
    <>
      <ambientLight intensity={p.ambient} color={p.ambientColor} />
      <hemisphereLight args={[p.hemiSky, p.hemiGround, p.hemi]} />
      <directionalLight
        position={[-5.6, 8.4, 6.2]}
        intensity={p.key}
        color={p.keyColor}
        castShadow
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-bias={-0.00025}
        shadow-normalBias={0.025}
        shadow-radius={3}
        shadow-camera-left={-7}
        shadow-camera-right={8}
        shadow-camera-top={9}
        shadow-camera-bottom={-4}
        shadow-camera-near={1}
        shadow-camera-far={30}
      />
      <directionalLight position={[6.4, 5.2, 3.4]} intensity={p.fill} color={p.fillColor} />
      <directionalLight position={[1.5, 4.5, -6]} intensity={p.rim} color={p.rimColor} />
      {/* Extra modelling lights: overhead top light, second back/kicker from the
          left, and a soft low bounce off the table. None cast shadows, so the
          key light stays the single shadow source and performance is unaffected. */}
      <directionalLight position={[0.9, 10.8, 2.2]} intensity={p.top} color={p.topColor} />
      <directionalLight position={[-2.8, 4.2, -5.4]} intensity={p.back} color={p.backColor} />
      <directionalLight position={[0.3, -2.4, 4.6]} intensity={p.bounce} color={p.bounceColor} />
      <pointLight position={[-2.8, 1.4, 4.4]} intensity={p.point} distance={7} decay={2} color={p.pointColor} />
    </>
  );
}

/** Keeps exposure, environment intensity, background and fog in sync with the look. */
function SceneAtmosphere({ light, wall }: { light: SceneLight; wall: WallTone }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const bg = useMemo(() => atmosphereHex(wall, light), [wall, light]);

  useEffect(() => {
    const p = LIGHT_PRESETS[light];
    gl.toneMappingExposure = p.exposure;
    scene.environmentIntensity = p.env;
    const color = new THREE.Color(bg);
    if (scene.background instanceof THREE.Color) scene.background.copy(color);
    else scene.background = color;
    let fog = scene.fog as THREE.Fog | null;
    if (!fog || !(fog as THREE.Fog).isFog) {
      fog = new THREE.Fog(color, 26, 62);
      scene.fog = fog;
    } else {
      fog.color.copy(color);
    }
  }, [gl, scene, light, bg]);

  return null;
}

/** Tone-on-tone hand-drawn Nordic wallpaper motif over the plaster wall. */
function WallPattern({ light }: { light: SceneLight }) {
  const geometry = useMemo(() => new THREE.PlaneGeometry(32, 14), []);
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: wallPatternTexture(),
        color: '#7d6c58',
        transparent: true,
        opacity: 0.17,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  useEffect(() => {
    if (light === 'night') {
      material.color.set('#93a6c4');
      material.opacity = 0.1;
    } else {
      material.color.set(light === 'golden' ? '#806346' : '#7d6c58');
      material.opacity = light === 'golden' ? 0.15 : 0.13;
    }
  }, [material, light]);
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <mesh geometry={geometry} material={material} position={[0, 6.3, -5.788]} renderOrder={-2} />
  );
}

function StudioWall({ wall, light }: { wall: WallTone; light: SceneLight }) {
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: wallDisplayColor(wall, light),
        map: wallPlasterTexture(),
        bumpMap: wallPlasterTexture(),
        bumpScale: 0.045,
        roughness: 0.92,
        metalness: 0,
        envMapIntensity: 0.22,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const trimMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#f4ede0',
        roughness: 0.74,
        metalness: 0,
        envMapIntensity: 0.3,
      }),
    [],
  );
  useEffect(() => {
    material.color.copy(wallDisplayColor(wall, light));
    const trim = wallDisplayColor(wall, light).lerp(new THREE.Color('#fffaf1'), light === 'night' ? 0.16 : 0.44);
    trimMaterial.color.copy(trim);
  }, [material, trimMaterial, wall, light]);
  useEffect(
    () => () => {
      material.dispose();
      trimMaterial.dispose();
    },
    [material, trimMaterial],
  );
  const stiles = [-13.2, -9.9, -6.6, -3.3, 0, 3.3, 6.6, 9.9, 13.2];
  return (
    <>
      <mesh position={[0, 6.3, -5.8]} material={material} receiveShadow>
        <planeGeometry args={[32, 14]} />
      </mesh>
      <WallPattern light={light} />
      {/* Soft cast shadow pooling on the plaster behind the tree. */}
      <mesh position={[1.15, 2.15, -5.758]} renderOrder={-1}>
        <planeGeometry args={[11.5, 7.6]} />
        <meshBasicMaterial map={softHaloTexture()} color="#261a0e" transparent opacity={0.24} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Darker plaster near the tabletop for contact depth. */}
      <mesh position={[0, 0.815, -5.752]} renderOrder={-1}>
        <planeGeometry args={[32, 2.1]} />
        <meshBasicMaterial map={wallBaseShadowTexture()} transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* Lower-wall panel moulding: chair rail, base rail and vertical stiles. */}
      <group position={[0, 0, -5.71]}>
        <mesh position={[0, 1.04, 0]} material={trimMaterial} castShadow receiveShadow>
          <boxGeometry args={[32, 0.12, 0.11]} />
        </mesh>
        <mesh position={[0, 0.955, -0.005]} material={trimMaterial} receiveShadow>
          <boxGeometry args={[32, 0.035, 0.075]} />
        </mesh>
        <mesh position={[0, -0.185, 0]} material={trimMaterial} castShadow receiveShadow>
          <boxGeometry args={[32, 0.1, 0.1]} />
        </mesh>
        {stiles.map((x) => (
          <mesh key={x} position={[x, 0.42, 0]} material={trimMaterial} castShadow receiveShadow>
            <boxGeometry args={[0.06, 1.24, 0.07]} />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** Soft warm falloff on the plaster wall behind the tree for depth. */
function WallGlow({ light }: { light: SceneLight }) {
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: softHaloTexture(),
        color: '#ffe8c7',
        transparent: true,
        opacity: 0.38,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  useEffect(() => {
    if (light === 'golden') {
      material.color.set('#ffd6a0');
      material.opacity = 0.42;
    } else if (light === 'dusk') {
      material.color.set('#ffe0b4');
      material.opacity = 0.52;
    } else if (light === 'bright') {
      material.color.set('#fff4e2');
      material.opacity = 0.32;
    } else {
      material.color.set('#fff0d8');
      material.opacity = 0.38;
    }
  }, [material, light]);
  useEffect(() => () => material.dispose(), [material]);
  return (
    <mesh position={[0.35, 3.15, -5.72]} material={material} renderOrder={-1}>
      <planeGeometry args={[17, 11.5]} />
    </mesh>
  );
}

/** Animated wash of tree-light on the wall so the night scene feels alive. */
function NightAura({ lights }: { lights: Lights }) {
  const material = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: softHaloTexture(),
        color: '#ffae5c',
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );
  const tint = useMemo(() => new THREE.Color(), []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const breath = 0.5 + 0.5 * Math.sin(t * 1.15);
    if (lights === 'colores') {
      tint.setHSL((0.74 + t * 0.03) % 1, 0.72, 0.58, THREE.SRGBColorSpace);
      material.color.copy(tint);
      material.opacity = 0.12 + 0.06 * breath;
    } else if (lights === 'calidas') {
      material.color.set('#ffae5c');
      material.opacity = 0.15 + 0.055 * breath;
    } else {
      material.color.set('#8299c9');
      material.opacity = 0.09 + 0.025 * breath;
    }
  });
  return (
    <mesh position={[2.3, 3.05, -5.735]} material={material} renderOrder={-1}>
      <planeGeometry args={[18.5, 12.5]} />
    </mesh>
  );
}

function ReadySignal({ onReady }: { onReady?: () => void }) {
  const fired = useRef(false);
  useFrame(() => {
    if (fired.current || !onReady) return;
    fired.current = true;
    onReady();
  });
  return null;
}

/**
 * The scene is a still life: render the soft shadow maps during the entrance and
 * for a short window after any look / gift change, then freeze them completely.
 * A spinning tree keeps one steady contact shadow instead of stepping between
 * periodic refreshes, which used to read as a laggy, stuttering shadow.
 */
function ShadowScheduler({ signature, introMs = 1200, boostMs = 1600 }: { signature: string; introMs?: number; boostMs?: number }) {
  const gl = useThree((s) => s.gl);
  const firstRef = useRef<number | null>(null);
  const boostUntilRef = useRef(0);
  const frameRef = useRef(0);

  useEffect(() => {
    const now = performance.now();
    boostUntilRef.current = Math.max(boostUntilRef.current, now + boostMs);
    gl.shadowMap.needsUpdate = true;
  }, [signature, gl, boostMs]);

  useFrame(() => {
    const now = performance.now();
    if (firstRef.current === null) firstRef.current = now;
    frameRef.current += 1;
    const elapsed = now - firstRef.current;
    if (elapsed < introMs || now < boostUntilRef.current) {
      // Full-rate shadow updates only for the first 300ms; after that every other
      // frame keeps the settling shadow smooth without doubling the frame cost.
      if (elapsed < 300 || frameRef.current % 2 === 0) gl.shadowMap.needsUpdate = true;
    }
  });
  return null;
}

/**
 * Watches real frame pacing and steps the render resolution down if a device
 * can't hold ~45 fps. Each step waits for a fresh measurement window.
 */
function PerformanceGuard({ maxDpr, onDpr }: { maxDpr: number; onDpr: (dpr: number) => void }) {
  const gl = useThree((s) => s.gl);
  const state = useRef({ time: 0, acc: 0, frames: 0, steps: 0, ups: 0, healthy: 0, lowered: false, nextCheck: 3.2 });
  useFrame((_state, delta) => {
    const st = state.current;
    if (delta > 0.25 || (typeof document !== 'undefined' && document.hidden)) {
      // Tab switch / long main-thread stall: restart the sample window.
      st.acc = 0;
      st.frames = 0;
      st.nextCheck = st.time + 1.6;
      return;
    }
    st.time += delta;
    if (st.time < st.nextCheck) return;
    st.acc += delta;
    st.frames += 1;
    if (st.acc < 2.0) return;
    const fps = st.frames / st.acc;
    st.acc = 0;
    st.frames = 0;
    const cur = gl.getPixelRatio();
    if (fps < 50 && st.steps < 3) {
      const next = cur > 1.15 ? Math.max(1, cur - 0.25) : cur > 0.9 ? 0.85 : 0.75;
      if (next < cur - 0.05) {
        st.healthy = 0;
        st.steps += 1;
        st.lowered = true;
        st.nextCheck = st.time + 1.8;
        onDpr(next);
        return;
      }
    }
    // Crispness on capable devices: step the resolution up only after two
    // consecutive genuinely healthy windows (>= 58 fps), never past the cap.
    // Once lowered, stay lowered.
    if (!st.lowered && fps >= 58 && cur < maxDpr - 0.05 && st.ups < 2) {
      st.healthy += 1;
      if (st.healthy >= 2) {
        st.healthy = 0;
        st.ups += 1;
        st.nextCheck = st.time + 2.4;
        onDpr(Math.min(maxDpr, cur + 0.25));
        return;
      }
    } else {
      st.healthy = 0;
    }
    st.nextCheck = st.time + 1.4;
  });
  return null;
}

/** Slowly rotates the tree, its garland and topper together like a display stand. */
function SpinningStage({ spin, speed = 1, children }: { spin: boolean; speed?: number; children: ReactNode }) {
  const ref = useRef<THREE.Group | null>(null);
  const currentSpeed = useRef(speed);
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  useFrame((_state, delta) => {
    const group = ref.current;
    if (!group) return;
    if (spin && !reducedMotion) {
      // Ease toward the selected speed so dragging the slider never jerks the tree.
      currentSpeed.current += (speed - currentSpeed.current) * Math.min(1, delta * 7);
      // One calm revolution roughly every 20 seconds at 1×.
      group.rotation.y = (group.rotation.y + delta * 0.32 * currentSpeed.current) % (Math.PI * 2);
    } else {
      currentSpeed.current = speed;
    }
  });
  return <group ref={ref}>{children}</group>;
}

export interface SceneProps {
  look: TreeLook;
  gifts: PlacedGift[];
  interactiveGifts?: boolean;
  onSelectGift?: (item: PlacedGift) => void;
  onReady?: () => void;
  /** Show the animated sound box beside the tree (tree has chosen music). */
  showMusicBox?: boolean;
  /** Whether that music is currently playing (drives the box light show). */
  musicPlaying?: boolean;
  /** Owner's name: draws a small initial name card in front of the plinth. */
  nameTag?: string;
}

export function Scene({
  look,
  gifts,
  interactiveGifts = false,
  onSelectGift,
  onReady,
  showMusicBox = false,
  musicPlaying = false,
  nameTag,
}: SceneProps) {
  const setReducedMotion = useSceneStore((s) => s.setReducedMotion);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReducedMotion(mq.matches);
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [setReducedMotion]);

  const lowPower = useMemo(
    () =>
      typeof window !== 'undefined' &&
      (window.innerWidth < 700 ||
        (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) ||
        ((navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8) <= 4),
    [],
  );
  // Render at up to the device's real pixel density (capped at 2x) so high-DPI
  // screens stay crisp; PerformanceGuard steps down automatically if fps drops,
  // and steps up on fast devices.
  const dprInfo = useMemo(() => {
    const device = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const max = Math.max(1, Math.min(device, lowPower ? 1.75 : 2));
    // Start at a safe 1.5x; fast devices step up to the cap after proving 58+ fps.
    const start = Math.min(max, 1.5);
    return { max, start };
  }, [lowPower]);
  const [perfDpr, setPerfDpr] = useState<number | null>(null);
  const resolvedDpr = perfDpr ?? dprInfo.start;
  const handleDpr = useCallback((next: number) => setPerfDpr(next), []);

  const initialBg = useMemo(() => atmosphereHex(look.wall, look.light), []); // eslint-disable-line react-hooks/exhaustive-deps
  const treeProfile = useMemo(() => getTreeProfile(look.treeType), [look.treeType]);
  const spinOn = look.spin ?? true;
  const spinSpeed = normalizeSpinSpeed(look.spinSpeed ?? 1);
  const lightAnim = look.lightAnim ?? (look.blink ? 'blink' : 'twinkle');
  const shadowSignature = [
    look.color,
    look.treeType,
    look.pet ?? 'ninguna',
    look.topper,
    look.topperSize,
    look.lights,
    look.ornaments,
    look.floor,
    look.garland,
    look.light,
    look.wall,
    look.snow ? 'snow' : 'dry',
    lightAnim,
    spinOn ? 'spin' : 'still',
    showMusicBox ? 'box' : 'nobox',
    gifts.map((g) => g.id).join(','),
  ].join('|');

  return (
    <Canvas
      // "percentage" maps to THREE.PCFShadowMap; three r188 removed PCFSoftShadowMap
      // (which R3F's "soft" / boolean shorthand still selects).
      shadows="percentage"
      dpr={resolvedDpr}
      gl={{
        antialias: true,
        alpha: false,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      }}
      camera={{ fov: FOV, near: 0.1, far: 90, position: [0, 4.2, 14] }}
      onCreated={({ gl, scene }) => {
        gl.domElement.id = 'scene-canvas';
        gl.debug.checkShaderErrors = false;
        gl.shadowMap.autoUpdate = false;
        gl.shadowMap.needsUpdate = true;
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = LIGHT_PRESETS[look.light].exposure;
        gl.outputColorSpace = THREE.SRGBColorSpace;
        applyProceduralEnvironment(gl, scene);
        scene.environmentIntensity = LIGHT_PRESETS[look.light].env;
        scene.background = new THREE.Color(initialBg);
        scene.fog = new THREE.Fog(initialBg, 26, 62);
      }}
    >
      <SceneAtmosphere light={look.light} wall={look.wall} />
      <PerformanceGuard maxDpr={dprInfo.max} onDpr={handleDpr} />
      <ShadowScheduler signature={shadowSignature} introMs={gifts.length ? 2000 : 1100} boostMs={1600} />
      <CameraRig frameW={treeProfile.frameW} frameH={treeProfile.frameH} centerY={treeProfile.centerY} />
      <Lighting light={look.light} lowPower={lowPower} />
      <StudioWall wall={look.wall} light={look.light} />
      {look.light !== 'night' && <WallGlow light={look.light} />}
      {look.light === 'night' && <NightAura lights={look.lights} />}
      <WallPoster />
      <SpinningStage spin={spinOn} speed={spinSpeed}>
        <Suspense fallback={null}>
          <Tree
            color={look.color}
            treeType={look.treeType}
            lights={look.lights}
            lightAnim={lightAnim}
            sceneLight={look.light}
            lowPower={lowPower}
          />
          <Garland garland={look.garland} treeType={look.treeType} />
          <Ornaments
            ornaments={look.ornaments}
            treeType={look.treeType}
            lights={look.lights}
            lightAnim={lightAnim}
            sceneLight={look.light}
          />
          <ReadySignal onReady={onReady} />
        </Suspense>
        <Topper topper={look.topper} topperSize={look.topperSize} topY={treeProfile.top} />
      </SpinningStage>
      <TableRunner />
      <Floor floor={look.floor} />
      {nameTag && <NameTag name={nameTag} />}
      {/* Table letters are a gift signal: no letters on an empty tree; they
          appear as soon as the first gift is left (Home always has its gifts). */}
      <StillLifeProps showLetters={gifts.length > 0} />
      <Pet pet={look.pet ?? 'ninguna'} />
      {/* Sound box beside the tree whenever the tree has music chosen. */}
      {showMusicBox && <MusicBox playing={musicPlaying} lowPower={lowPower} />}
      <Gifts items={gifts} interactive={interactiveGifts} onSelect={onSelectGift} />
      {look.snow && (
        <>
          <Snow />
          <DustMotes />
        </>
      )}
      <SparkleBurst />
    </Canvas>
  );
}

export default Scene;
