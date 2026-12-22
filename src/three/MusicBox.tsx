import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { useSceneStore } from '../store/scene';
import { MUSIC_BAND_COUNT, readMusicAnalysis } from '../lib/musicAnalyser';

/**
 * BeeWishes Sound Box — a little party speaker that sits beside the tree whenever
 * the tree has background music. Cream enamel cabinet, ink baffle, brass trim,
 * a pulsing LED ring around the woofer, a tweeter ring, a bouncing equalizer
 * light bar and a woofer cone that pumps to the beat while music plays.
 *
 * It is inspired by the idea of a party speaker with a light show, but built in
 * BeeWishes's own paper / ink / brass still-life language instead of black plastic.
 */

const POSITION: [number, number, number] = [-2.66, -0.231, 1.66];
const YAW = 0.5;
const SCALE = 1.14;

const WOOFER: [number, number] = [-0.155, 0.268];
const TWEETER: [number, number] = [0.225, 0.33];
const BAR_COUNT = 6;
// The baffle spans x ∈ [-0.35, 0.35], y ∈ [0.086, 0.446]. The 6 bars (width 0.028)
// are laid out so the row ends at 0.328 — safely inside the ink panel — and their
// maximum height stops below the tweeter ring (bottom ≈ 0.252).
const BAR_BASE_X = 0.116;
const BAR_STEP = 0.0395;
const BAR_BOTTOM = 0.118;
const BAR_MAX_HEIGHT = 0.1;
const BPM = 96;

/** Vivid bulb-style colour: HSL evaluated in sRGB so hues stay saturated. */
function setVivid(color: THREE.Color, hue: number, lightness = 0.54) {
  color.setHSL(((hue % 1) + 1) % 1, 1, lightness, THREE.SRGBColorSpace);
  return color;
}

export function MusicBox({ playing, lowPower = false }: { playing: boolean; lowPower?: boolean }) {
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const energyRef = useRef(0);
  const bassRef = useRef(0);
  const punchRef = useRef(0);
  const midRef = useRef(0);
  const trebleRef = useRef(0);
  const hueRef = useRef(0.075);
  const barValsRef = useRef(new Float32Array(MUSIC_BAND_COUNT));
  const tempColor = useMemo(() => new THREE.Color(), []);
  const tempColor2 = useMemo(() => new THREE.Color(), []);

  const mainRingRef = useRef<THREE.Mesh | null>(null);
  const secondRingRef = useRef<THREE.Mesh | null>(null);
  const wooferRef = useRef<THREE.Group | null>(null);
  const barsRef = useRef<THREE.InstancedMesh | null>(null);
  const lightRef = useRef<THREE.PointLight | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  const parts = useMemo(() => {
    const cabinetGeo = new RoundedBoxGeometry(0.8, 0.46, 0.36, 4, 0.06);
    const baffleGeo = new RoundedBoxGeometry(0.7, 0.36, 0.028, 3, 0.035);
    const handleBarGeo = new RoundedBoxGeometry(0.5, 0.052, 0.062, 3, 0.022);
    const footGeo = new THREE.CylinderGeometry(0.03, 0.032, 0.036, 16);
    const postGeo = new THREE.CylinderGeometry(0.017, 0.019, 0.06, 12);
    const rivetGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.014, 12);
    const rimGeo = new THREE.TorusGeometry(0.118, 0.012, 12, 44);
    const ringGeo = new THREE.TorusGeometry(0.141, 0.0095, 10, 56);
    const smallRimGeo = new THREE.TorusGeometry(0.05, 0.008, 10, 36);
    const smallRingGeo = new THREE.TorusGeometry(0.066, 0.007, 10, 40);
    const coneGeo = new THREE.CylinderGeometry(0.104, 0.036, 0.05, 36, 1, true);
    coneGeo.rotateX(Math.PI / 2);
    const capGeo = new THREE.SphereGeometry(0.036, 20, 14);
    capGeo.scale(1, 1, 0.55);
    const domeGeo = new THREE.SphereGeometry(0.043, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    domeGeo.rotateX(Math.PI / 2);
    // Unit bar with its base at y = 0 so scaling y grows it upward.
    const barGeo = new THREE.BoxGeometry(0.028, 1, 0.016);
    barGeo.translate(0, 0.5, 0);

    const cabinetMat = new THREE.MeshStandardMaterial({ color: '#efe4cf', roughness: 0.58, metalness: 0.02, envMapIntensity: 0.45 });
    const baffleMat = new THREE.MeshStandardMaterial({ color: '#22232d', roughness: 0.46, metalness: 0.22, envMapIntensity: 0.55 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#c9a15c', roughness: 0.26, metalness: 0.88, envMapIntensity: 1.25 });
    const inkMat = new THREE.MeshStandardMaterial({ color: '#1e1f28', roughness: 0.62, metalness: 0.1 });
    const coneMat = new THREE.MeshStandardMaterial({ color: '#2c2e3a', roughness: 0.52, metalness: 0.2, side: THREE.DoubleSide });
    const domeMat = new THREE.MeshStandardMaterial({ color: '#bfc3d2', roughness: 0.2, metalness: 0.55, envMapIntensity: 1.1 });
    const mainRingMat = new THREE.MeshBasicMaterial({ color: '#ffb347', toneMapped: false });
    const secondRingMat = new THREE.MeshBasicMaterial({ color: '#5fd7b6', toneMapped: false });
    const barMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });

    return {
      geometries: { cabinetGeo, baffleGeo, handleBarGeo, footGeo, postGeo, rivetGeo, rimGeo, ringGeo, smallRimGeo, smallRingGeo, coneGeo, capGeo, domeGeo, barGeo },
      materials: { cabinetMat, baffleMat, brassMat, inkMat, coneMat, domeMat, mainRingMat, secondRingMat, barMat },
    };
  }, []);

  useEffect(
    () => () => {
      Object.values(parts.geometries).forEach((g) => g.dispose());
      Object.values(parts.materials).forEach((m) => m.dispose());
    },
    [parts],
  );

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const m = parts.materials;

    // Real audio spectrum from the playing song (bass / mids / highs + 6 bands).
    // On the home hero there is no audio element, so it reports inactive and the
    // box falls back to the synthetic tempo animation below.
    const audio = readMusicAnalysis();
    const live = playing && !reducedMotion && audio.active;
    const follow = (cur: number, goal: number, up: number, down: number) =>
      cur + (goal - cur) * (1 - Math.exp(-delta * (goal > cur ? up : down)));
    const bassFollow = follow(bassRef.current, live ? audio.bass : 0, 30, 9);
    // Bass "punch": the attack envelope from low-band flux (kicks / bass notes).
    const punchFollow = follow(punchRef.current, live ? audio.punch : 0, 80, 11);
    const midFollow = follow(midRef.current, live ? audio.mid : 0, 16, 5);
    const trebleFollow = follow(trebleRef.current, live ? audio.treble : 0, 26, 9);
    bassRef.current = bassFollow;
    punchRef.current = punchFollow;
    midRef.current = midFollow;
    trebleRef.current = trebleFollow;
    const barVals = barValsRef.current;
    for (let i = 0; i < BAR_COUNT; i += 1) barVals[i] = follow(barVals[i], live ? audio.bars[i] : 0, 30, 9);

    // Smooth "power" envelope: ramps up while music plays, settles when paused.
    const target = playing ? 1 : 0;
    if (reducedMotion) energyRef.current = playing ? 0.85 : 0.2;
    else energyRef.current += (target - energyRef.current) * (1 - Math.exp(-delta * (playing ? 7 : 3.5)));
    const energy = energyRef.current;

    // Beat drivers: the song's real bass / highs when audio is analysed, or the
    // synthetic 96 BPM kick on the home hero showcase and while a track loads.
    const beat = (t * BPM) / 60;
    const phase = beat % 1;
    let kick: number;
    let off: number;
    if (reducedMotion) {
      kick = 0.35;
      off = 0;
    } else if (live) {
      // Sustained bass energy holds the cone out; each kick / bass-note attack
      // adds a punch that drives it hard, so the woofer pumps ON the beat
      // instead of sitting pinned at maximum.
      kick = Math.min(1, bassFollow * 0.85 + punchFollow * 1.1);
      // Highs carry less energy in most songs, so use a square-root curve plus
      // the top two spectrum bands to keep the tweeter ring lively.
      off = Math.min(1, Math.sqrt(trebleFollow) * 1.3 + barVals[4] * 0.9 + barVals[5] * 1.2);
    } else {
      kick = Math.pow(1 - phase, 2.2);
      off = Math.pow(1 - ((beat + 0.5) % 1), 3);
    }

    // Slow colour drift through festive hues; mid energy nudges the drift speed.
    hueRef.current = (hueRef.current + delta * (0.055 + 0.035 * midFollow)) % 1;
    const hue = reducedMotion ? 0.09 : hueRef.current;

    // Woofer LED ring follows the bass; tweeter ring follows the highs.
    const brightness = 0.16 + energy * (0.58 + 0.64 * kick + 0.28 * off);
    setVivid(tempColor, hue);
    m.mainRingMat.color.copy(tempColor).multiplyScalar(brightness);
    setVivid(tempColor2, hue + 0.37);
    m.secondRingMat.color.copy(tempColor2).multiplyScalar(0.16 + energy * (0.52 + 0.52 * off + 0.3 * kick));

    const pulse = 1 + energy * 0.08 * kick;
    if (mainRingRef.current) mainRingRef.current.scale.setScalar(pulse);
    if (secondRingRef.current) secondRingRef.current.scale.setScalar(1 + energy * 0.11 * off);

    // Woofer cone pumps with the bass.
    const woofer = wooferRef.current;
    if (woofer) {
      const pump = energy * (0.004 + 0.034 * kick);
      woofer.position.z = 0.196 + pump;
      woofer.scale.z = 1 + energy * 0.46 * kick;
    }

    // Equalizer light bars on the right of the baffle: when live, each bar
    // follows its own frequency band (bar 0 = bass … bar 5 = highs).
    const bars = barsRef.current;
    if (bars) {
      for (let i = 0; i < BAR_COUNT; i += 1) {
        let level: number;
        if (reducedMotion) {
          const wobble = 0.45 + 0.1 * Math.sin(i * 1.7);
          level = 0.06 + energy * 0.94 * Math.max(0.08, wobble);
        } else if (live) {
          // RMS band energy mapped with a gentle curve: bass bars are tall,
          // quiet highs still show as short lit bars, and bars move with the mix.
          level = energy * Math.min(1, 0.04 + Math.pow(Math.max(0, barVals[i]), 0.85) * 1.25);
        } else {
          const wobble =
            Math.abs(Math.sin(t * (4.6 + i * 0.55) + i * 1.9)) * (0.55 + 0.45 * Math.sin(t * (1.7 + i * 0.21) + i * 0.8));
          level = 0.06 + energy * 0.94 * Math.max(0.08, wobble);
        }
        const h = 0.022 + BAR_MAX_HEIGHT * level;
        dummy.position.set(BAR_BASE_X + i * BAR_STEP, BAR_BOTTOM, 0.201);
        dummy.scale.set(1, h, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bars.setMatrixAt(i, dummy.matrix);
        setVivid(tempColor2, hue + 0.14 + i * 0.075, 0.56);
        tempColor2.multiplyScalar(0.28 + energy * (0.5 + 0.72 * level) + 0.18 * (1 - energy));
        bars.setColorAt(i, tempColor2);
      }
      bars.instanceMatrix.needsUpdate = true;
      if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    }

    // A little coloured wash on the table in front of the box, pulsing with the bass.
    if (lightRef.current) {
      lightRef.current.color.copy(tempColor);
      const wash = live ? 0.25 + 0.8 * bassFollow + 0.5 * punchFollow + 0.3 * midFollow : 0.35 + 0.7 * kick + 0.2 * off;
      lightRef.current.intensity = energy * wash * (lowPower ? 0.7 : 1);
    }
  });

  const { geometries: g, materials: m } = parts;

  return (
    <group position={POSITION} rotation={[0, YAW, 0]} scale={SCALE}>
      {/* Feet */}
      {[[-0.3, 0.11], [0.3, 0.11], [-0.3, -0.11], [0.3, -0.11]].map(([x, z], i) => (
        <mesh key={i} geometry={g.footGeo} material={m.inkMat} position={[x, 0.018, z]} castShadow />
      ))}

      {/* Cream enamel cabinet */}
      <mesh geometry={g.cabinetGeo} material={m.cabinetMat} position={[0, 0.266, 0]} castShadow receiveShadow />

      {/* Ink front baffle with brass corner rivets */}
      <mesh geometry={g.baffleGeo} material={m.baffleMat} position={[0, 0.266, 0.188]} castShadow receiveShadow />
      {[[-0.312, 0.418], [0.312, 0.418], [-0.312, 0.114], [0.312, 0.114]].map(([x, y], i) => (
        <mesh key={i} geometry={g.rivetGeo} material={m.brassMat} position={[x, y, 0.2]} rotation={[Math.PI / 2, 0, 0]} />
      ))}

      {/* Woofer: brass rim, animated LED ring, pumping cone + dust cap */}
      <mesh geometry={g.rimGeo} material={m.brassMat} position={[WOOFER[0], WOOFER[1], 0.2]} />
      <mesh ref={mainRingRef} geometry={g.ringGeo} material={m.mainRingMat} position={[WOOFER[0], WOOFER[1], 0.206]} />
      <group ref={wooferRef} position={[WOOFER[0], WOOFER[1], 0.196]}>
        <mesh geometry={g.coneGeo} material={m.coneMat} />
        <mesh geometry={g.capGeo} material={m.brassMat} position={[0, 0, 0.028]} />
      </group>

      {/* Tweeter: small brass rim, second LED ring, metal dome */}
      <mesh geometry={g.smallRimGeo} material={m.brassMat} position={[TWEETER[0], TWEETER[1], 0.2]} />
      <mesh ref={secondRingRef} geometry={g.smallRingGeo} material={m.secondRingMat} position={[TWEETER[0], TWEETER[1], 0.205]} />
      <mesh geometry={g.domeGeo} material={m.domeMat} position={[TWEETER[0], TWEETER[1], 0.2]} />

      {/* Equalizer light bar */}
      <instancedMesh ref={barsRef} args={[g.barGeo, m.barMat, BAR_COUNT]} frustumCulled={false} />

      {/* Brass posts + ink carry handle on top */}
      <mesh geometry={g.postGeo} material={m.brassMat} position={[-0.22, 0.52, 0]} castShadow />
      <mesh geometry={g.postGeo} material={m.brassMat} position={[0.22, 0.52, 0]} castShadow />
      <mesh geometry={g.handleBarGeo} material={m.inkMat} position={[0, 0.555, 0]} castShadow />

      {/* Coloured light wash while playing */}
      <pointLight ref={lightRef} position={[0, 0.3, 0.48]} color="#ffb347" intensity={0} distance={2.4} decay={2} />
    </group>
  );
}
