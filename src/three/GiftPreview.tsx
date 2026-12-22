import { useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import type { GiftDraft } from '../types';
import { GiftBox } from './Gift';
import { applyProceduralEnvironment } from './environment';
import { softHaloTexture } from './textures';
import { quietThreeDeprecations } from './quietThreeDeprecations';

quietThreeDeprecations();

function Spinner({ gift }: { gift: GiftDraft }) {
  const ref = useRef<THREE.Group | null>(null);
  useFrame((state) => {
    if (!ref.current) return;
    const t = state.clock.elapsedTime;
    ref.current.rotation.y = 0.55 + Math.sin(t * 0.55) * 0.42;
    ref.current.position.y = -0.42 + Math.sin(t * 0.9) * 0.012;
  });
  return (
    <group ref={ref} position={[0, -0.42, 0]} scale={1.55}>
      <GiftBox gift={gift} />
    </group>
  );
}

export function GiftPreview({ gift, compact = false }: { gift: GiftDraft; compact?: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.5]}
      // "percentage" = THREE.PCFShadowMap (three r188 removed PCFSoftShadowMap).
      shadows="percentage"
      gl={{ antialias: true, alpha: true }}
      camera={{ position: compact ? [1.9, 1.25, 2.9] : [1.55, 1.05, 2.55], fov: 30 }}
      onCreated={({ camera, gl, scene }) => {
        camera.lookAt(0, compact ? -0.04 : -0.02, 0);
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
        applyProceduralEnvironment(gl, scene);
        scene.environmentIntensity = 0.6;
      }}
    >
      <ambientLight intensity={0.75} color="#fff4e4" />
      <directionalLight position={[3.2, 5, 4]} intensity={2.3} color="#ffe6c8" castShadow shadow-mapSize={[512, 512]} />
      <directionalLight position={[-4, 2.5, -2.5]} intensity={0.7} color="#d5e4f1" />
      <Spinner gift={gift} />
      {/* soft contact shadow on the paper */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.565, 0]}>
        <planeGeometry args={[1.15, 1.15]} />
        <meshBasicMaterial map={softHaloTexture()} color="#3c2b1c" transparent opacity={0.34} depthWrite={false} />
      </mesh>
    </Canvas>
  );
}
