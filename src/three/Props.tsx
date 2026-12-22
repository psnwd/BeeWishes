import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame } from '@react-three/fiber';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { tableRunnerTexture, wallPosterTexture } from './textures';
import { useSceneStore } from '../store/scene';

const TABLE_Y = -0.235;

/** Woven cream-and-pine table runner that anchors the plinth. */
export function TableRunner() {
  const geometry = useMemo(() => new THREE.PlaneGeometry(5.8, 6.8), []);
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#efe5d6',
        map: tableRunnerTexture(),
        bumpMap: tableRunnerTexture(),
        bumpScale: 0.018,
        roughness: 0.96,
        metalness: 0,
        envMapIntensity: 0.16,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  return (
    <mesh
      geometry={geometry}
      material={material}
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, TABLE_Y + 0.004, 0.95]}
      receiveShadow
    />
  );
}

/** Small editorial print on the back wall, balancing the tree on the right. */
export function WallPoster() {
  const artGeo = useMemo(() => new THREE.PlaneGeometry(1.34, 1.78), []);
  const frameGeo = useMemo(() => new THREE.BoxGeometry(1.46, 1.9, 0.055), []);
  const artMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: wallPosterTexture(),
        roughness: 0.93,
        metalness: 0,
        envMapIntensity: 0.25,
      }),
    [],
  );
  const frameMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#2b2721', roughness: 0.62, metalness: 0.08 }),
    [],
  );
  useEffect(
    () => () => {
      artGeo.dispose();
      frameGeo.dispose();
      artMat.dispose();
      frameMat.dispose();
    },
    [artGeo, frameGeo, artMat, frameMat],
  );
  return (
    <group position={[3.24, 3.82, -5.74]} scale={1.22}>
      <mesh geometry={frameGeo} material={frameMat} receiveShadow />
      <mesh geometry={artGeo} material={artMat} position={[0, 0, 0.031]} receiveShadow />
    </group>
  );
}

/**
 * Table still-life: letters on the left, taper candle with spare baubles on the right.
 * The letters only appear once the tree has been gifted (`showLetters`), so an
 * empty shared tree stays clean until someone leaves a gift.
 */
export function StillLifeProps({ showLetters = true }: { showLetters?: boolean }) {
  const reducedMotion = useSceneStore((s) => s.reducedMotion);
  const flameOuter = useRef<THREE.Mesh | null>(null);
  const flameInner = useRef<THREE.Mesh | null>(null);
  const flameLight = useRef<THREE.PointLight | null>(null);

  const resources = useMemo(() => {
    const envGeo = new RoundedBoxGeometry(0.66, 0.045, 0.45, 3, 0.018);
    const sphereGeo = new THREE.SphereGeometry(1, 22, 16);
    const paperMat = new THREE.MeshStandardMaterial({ color: '#f3eadb', roughness: 0.88, metalness: 0 });
    const paperMat2 = new THREE.MeshStandardMaterial({ color: '#e9dfce', roughness: 0.9, metalness: 0 });
    const sealMat = new THREE.MeshStandardMaterial({ color: '#9e3326', roughness: 0.42, metalness: 0.05 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#b98e50', roughness: 0.32, metalness: 0.82, envMapIntensity: 1.15 });
    const waxMat = new THREE.MeshStandardMaterial({ color: '#f3ead8', roughness: 0.62, metalness: 0 });
    const wickMat = new THREE.MeshStandardMaterial({ color: '#2a2620', roughness: 0.9 });
    const flameOuterMat = new THREE.MeshBasicMaterial({
      color: '#ffb553',
      transparent: true,
      opacity: 0.92,
      toneMapped: false,
      depthWrite: false,
    });
    const flameInnerMat = new THREE.MeshBasicMaterial({ color: '#fff0bf', toneMapped: false });
    const redMat = new THREE.MeshPhysicalMaterial({
      color: '#b5362c',
      roughness: 0.07,
      metalness: 0.18,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.7,
    });
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: '#d8b26a',
      roughness: 0.1,
      metalness: 0.62,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.5,
    });
    return {
      envGeo,
      sphereGeo,
      paperMat,
      paperMat2,
      sealMat,
      brassMat,
      waxMat,
      wickMat,
      flameOuterMat,
      flameInnerMat,
      redMat,
      goldMat,
    };
  }, []);

  useEffect(
    () => () => {
      resources.envGeo.dispose();
      resources.sphereGeo.dispose();
      resources.paperMat.dispose();
      resources.paperMat2.dispose();
      resources.sealMat.dispose();
      resources.brassMat.dispose();
      resources.waxMat.dispose();
      resources.wickMat.dispose();
      resources.flameOuterMat.dispose();
      resources.flameInnerMat.dispose();
      resources.redMat.dispose();
      resources.goldMat.dispose();
    },
    [resources],
  );

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const flicker = reducedMotion
      ? 1
      : 0.88 + Math.sin(t * 11.7) * 0.07 + Math.sin(t * 17.3 + 1.1) * 0.045 + Math.sin(t * 5.3) * 0.03;
    if (flameOuter.current) {
      flameOuter.current.scale.set(0.05 * (0.9 + (flicker - 1) * 0.6), 0.108 * flicker, 0.05);
      flameOuter.current.rotation.z = reducedMotion ? 0 : Math.sin(t * 7.2) * 0.08;
    }
    if (flameInner.current) {
      flameInner.current.scale.set(0.026, 0.056 * flicker, 0.026);
    }
    if (flameLight.current) {
      flameLight.current.intensity = 1.25 * flicker;
    }
  });

  return (
    <group>
      {/* Letters stacked on the table, left of the plinth — only once gifted */}
      {showLetters && (
        <group position={[-2.96, TABLE_Y + 0.002, 0.64]} rotation={[0, 0.24, 0]} scale={1.14}>
          <mesh
            geometry={resources.envGeo}
            material={resources.paperMat2}
            position={[0.025, 0.023, 0.012]}
            rotation={[0, 0.15, 0.025]}
            castShadow
            receiveShadow
          />
          <mesh
            geometry={resources.envGeo}
            material={resources.paperMat}
            position={[-0.015, 0.067, -0.014]}
            rotation={[0, -0.11, -0.016]}
            castShadow
            receiveShadow
          />
          <group position={[0.012, 0.114, 0.006]} rotation={[0, 0.07, 0.018]}>
            <mesh geometry={resources.envGeo} material={resources.paperMat} castShadow receiveShadow />
            <mesh material={resources.sealMat} position={[0.04, 0.03, 0.02]} castShadow>
              <cylinderGeometry args={[0.055, 0.055, 0.015, 24]} />
            </mesh>
          </group>
        </group>
      )}

      {/* Brass taper candle and spare baubles, right of the plinth */}
      <group position={[3.05, TABLE_Y + 0.002, 0.6]}>
        <mesh material={resources.brassMat} position={[0, 0.018, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.15, 0.17, 0.036, 28]} />
        </mesh>
        <mesh material={resources.brassMat} position={[0, 0.12, 0]} castShadow>
          <cylinderGeometry args={[0.034, 0.05, 0.17, 18]} />
        </mesh>
        <mesh material={resources.brassMat} position={[0, 0.222, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.075, 0.055, 28]} />
        </mesh>
        <mesh material={resources.waxMat} position={[0, 0.462, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.058, 0.062, 0.42, 24]} />
        </mesh>
        <mesh material={resources.wickMat} position={[0, 0.688, 0]}>
          <cylinderGeometry args={[0.006, 0.006, 0.036, 6]} />
        </mesh>
        <mesh ref={flameOuter} geometry={resources.sphereGeo} material={resources.flameOuterMat} position={[0, 0.78, 0]} scale={[0.05, 0.108, 0.05]} />
        <mesh ref={flameInner} geometry={resources.sphereGeo} material={resources.flameInnerMat} position={[0, 0.758, 0]} scale={[0.026, 0.056, 0.026]} />
        <pointLight ref={flameLight} position={[0, 0.8, 0.06]} color="#ffbe78" intensity={1.15} distance={2.6} decay={2} />

        {/* Spare glass baubles resting on the table */}
        <group position={[0.46, 0.122, 0.24]}>
          <mesh geometry={resources.sphereGeo} material={resources.goldMat} scale={[0.122, 0.128, 0.122]} castShadow receiveShadow />
          <mesh material={resources.brassMat} position={[0, 0.142, 0]} castShadow>
            <cylinderGeometry args={[0.022, 0.03, 0.038, 14]} />
          </mesh>
        </group>
        <group position={[-0.31, 0.1, 0.31]}>
          <mesh geometry={resources.sphereGeo} material={resources.redMat} scale={[0.1, 0.105, 0.1]} castShadow receiveShadow />
          <mesh material={resources.brassMat} position={[0, 0.118, 0]} castShadow>
            <cylinderGeometry args={[0.019, 0.026, 0.034, 14]} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
