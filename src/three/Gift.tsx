import { forwardRef, useEffect, useMemo, type ReactNode } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { GiftDraft } from '../types';
import { giftColorHex, ribbonHex } from '../lib/catalog';
import { giftPatternTexture } from './textures';

function RBox({
  size,
  radius,
  segments = 3,
  position,
  castShadow,
  receiveShadow,
  children,
}: {
  size: [number, number, number];
  radius: number;
  segments?: number;
  position?: [number, number, number];
  castShadow?: boolean;
  receiveShadow?: boolean;
  children?: ReactNode;
}) {
  const [w, h, d] = size;
  const geometry = useMemo(() => new RoundedBoxGeometry(w, h, d, segments, radius), [w, h, d, segments, radius]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  return (
    <mesh geometry={geometry} position={position} castShadow={castShadow} receiveShadow={receiveShadow}>
      {children}
    </mesh>
  );
}

function lighten(hex: string, amount: number) {
  const c = new THREE.Color(hex);
  c.lerp(new THREE.Color('#fffaf0'), amount);
  return c;
}

function makeBodyMaterial(gift: GiftDraft) {
  const color = new THREE.Color(giftColorHex(gift.color));
  const map = giftPatternTexture(gift.material, giftColorHex(gift.color), ribbonHex(gift.ribbon));
  const mat = new THREE.MeshPhysicalMaterial({
    color: map ? '#ffffff' : color,
    map: map ?? null,
    roughness: 0.5,
    metalness: 0,
    clearcoat: 0,
    envMapIntensity: 1,
  });
  switch (gift.material) {
    case 'terciopelo':
      mat.roughness = 0.88;
      mat.sheen = 1;
      mat.sheenRoughness = 0.62;
      mat.sheenColor = lighten(giftColorHex(gift.color), 0.3);
      break;
    case 'ceramica':
      mat.roughness = 0.16;
      mat.clearcoat = 1;
      mat.clearcoatRoughness = 0.06;
      mat.envMapIntensity = 1.25;
      break;
    case 'laton':
      mat.metalness = 0.92;
      mat.roughness = 0.22;
      mat.clearcoat = 0.3;
      mat.clearcoatRoughness = 0.12;
      mat.envMapIntensity = 1.7;
      break;
    case 'kraft':
      mat.roughness = 0.88;
      mat.sheen = 0.25;
      mat.sheenRoughness = 0.75;
      mat.sheenColor = lighten(giftColorHex(gift.color), 0.3);
      mat.envMapIntensity = 0.55;
      break;
    case 'madera':
      mat.roughness = 0.56;
      mat.clearcoat = 0.24;
      mat.clearcoatRoughness = 0.32;
      mat.envMapIntensity = 0.72;
      break;
    case 'punto':
      mat.roughness = 0.94;
      mat.sheen = 0.8;
      mat.sheenRoughness = 0.85;
      mat.sheenColor = lighten(giftColorHex(gift.color), 0.34);
      mat.envMapIntensity = 0.4;
      break;
    case 'botanico':
      mat.roughness = 0.64;
      mat.clearcoat = 0.12;
      mat.clearcoatRoughness = 0.4;
      mat.envMapIntensity = 0.6;
      break;
    case 'marmol':
      mat.roughness = 0.34;
      mat.clearcoat = 0.55;
      mat.clearcoatRoughness = 0.2;
      mat.envMapIntensity = 0.9;
      break;
    case 'holografico':
      mat.roughness = 0.16;
      mat.metalness = 0.35;
      mat.clearcoat = 1;
      mat.clearcoatRoughness = 0.05;
      mat.envMapIntensity = 1.5;
      mat.iridescence = 1;
      mat.iridescenceIOR = 1.45;
      mat.iridescenceThicknessRange = [120, 620];
      break;
    case 'estampado':
    case 'rayas':
    case 'escoces':
    case 'copos':
      mat.roughness = 0.52;
      mat.clearcoat = 0.28;
      mat.clearcoatRoughness = 0.28;
      break;
  }
  return mat;
}

function makeRibbonMaterial(gift: GiftDraft) {
  const hex = ribbonHex(gift.ribbon);
  const metal = gift.ribbon === 'laton' || gift.ribbon === 'plata';
  return new THREE.MeshPhysicalMaterial({
    color: hex,
    roughness: metal ? 0.24 : 0.34,
    metalness: metal ? 0.78 : 0.04,
    sheen: metal ? 0 : 0.9,
    sheenColor: lighten(hex, 0.35),
    sheenRoughness: 0.45,
    clearcoat: 0.35,
    clearcoatRoughness: 0.2,
    envMapIntensity: metal ? 1.5 : 1.05,
  });
}

function Bow({ material, position, scale = 1 }: { material: THREE.Material; position?: [number, number, number]; scale?: number }) {
  return (
    <group position={position} scale={scale}>
      {[-1, 1].map((s) => (
        <mesh key={`loop${s}`} position={[0.102 * s, 0.055, 0]} rotation={[0.1, 0.62 * s, -0.24 * s]} scale={[1.25, 0.72, 0.54]} castShadow>
          <torusGeometry args={[0.082, 0.025, 12, 28]} />
          <primitive object={material} attach="material" />
        </mesh>
      ))}
      <mesh castShadow>
        <sphereGeometry args={[0.046, 16, 12]} />
        <primitive object={material} attach="material" />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`tail${s}`} position={[0.105 * s, -0.01, 0.055]} rotation={[0.5, 0.22 * s, -0.46 * s]} castShadow>
          <boxGeometry args={[0.08, 0.015, 0.19]} />
          <primitive object={material} attach="material" />
        </mesh>
      ))}
    </group>
  );
}

export interface GiftBoxProps {
  gift: GiftDraft;
}

/**
 * A wrapped present built from soft-edged primitives: box or hatbox, satin ribbon bands,
 * a top bow and the chosen wrapping finish. Its origin sits at the bottom center so
 * dropping onto the plinth is exact.
 */
export const GiftBox = forwardRef<THREE.Group, GiftBoxProps>(function GiftBox({ gift }, ref) {
  const bodyMat = useMemo(() => makeBodyMaterial(gift), [gift.material, gift.color, gift.ribbon]);
  const ribbonMat = useMemo(() => makeRibbonMaterial(gift), [gift.ribbon]);
  const stringMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: ribbonMat.color, roughness: 0.5, metalness: gift.ribbon === 'laton' || gift.ribbon === 'plata' ? 0.5 : 0.05 }),
    [ribbonMat, gift.ribbon],
  );
  const tissueMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: lighten(giftColorHex(gift.color), 0.62),
        roughness: 0.88,
        metalness: 0,
        side: THREE.DoubleSide,
      }),
    [gift.color],
  );
  // Envelope flap (triangle prism) and the tapered bag shell (flat faces).
  const flapGeo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.315, 0);
    s.lineTo(0.315, 0);
    s.lineTo(0, 0.27);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.007, bevelSize: 0.007, bevelSegments: 3, curveSegments: 1 });
  }, []);
  const bagGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.31, 0.262, 0.44, 4, 1).toNonIndexed();
    g.rotateY(Math.PI / 4);
    g.computeVertexNormals();
    return g;
  }, []);
  const bagCuffGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(0.332, 0.316, 0.062, 4, 1).toNonIndexed();
    g.rotateY(Math.PI / 4);
    g.computeVertexNormals();
    return g;
  }, []);

  useEffect(() => {
    return () => {
      bodyMat.dispose();
      ribbonMat.dispose();
      stringMat.dispose();
      tissueMat.dispose();
      flapGeo.dispose();
      bagGeo.dispose();
      bagCuffGeo.dispose();
    };
  }, [bodyMat, ribbonMat, stringMat, tissueMat, flapGeo, bagGeo, bagCuffGeo]);

  const materialKey = `${gift.material}|${gift.color}|${gift.ribbon}`;

  if (gift.shape === 'sobre') {
    return (
      <group ref={ref} key={materialKey}>
        {/* Envelope lying flat, flap tucked under a sealing-wax stamp */}
        <RBox size={[0.62, 0.07, 0.44]} radius={0.018} segments={2} position={[0, 0.035, 0]} castShadow receiveShadow>
          <primitive object={bodyMat} attach="material" />
        </RBox>
        <mesh geometry={flapGeo} position={[0, 0.09, -0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
          <primitive object={bodyMat} attach="material" />
        </mesh>
        {/* Lower fold lines */}
        <mesh position={[0, 0.073, 0.165]} rotation={[-0.32, 0, 0]} castShadow>
          <boxGeometry args={[0.56, 0.006, 0.014]} />
          <primitive object={bodyMat} attach="material" />
        </mesh>
        {/* Wax seal */}
        <mesh position={[0, 0.098, 0.035]} castShadow>
          <cylinderGeometry args={[0.058, 0.066, 0.024, 28]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <mesh position={[0, 0.112, 0.035]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.036, 0.008, 10, 28]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <mesh position={[0, 0.111, 0.035]}>
          <sphereGeometry args={[0.014, 14, 10]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
      </group>
    );
  }

  if (gift.shape === 'petardo') {
    const cy = 0.148;
    return (
      <group ref={ref} key={materialKey}>
        {/* Christmas cracker lying on its side: barrel body, pleated ends, ribbon bands, bow */}
        <mesh position={[0, cy, 0]} rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow>
          <cylinderGeometry args={[0.148, 0.148, 0.34, 32]} />
          <primitive object={bodyMat} attach="material" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`cone${s}`} position={[0.248 * s, cy, 0]} rotation={[0, 0, (Math.PI / 2) * s]} castShadow receiveShadow>
            <cylinderGeometry args={[0.102, 0.148, 0.15, 28]} />
            <primitive object={bodyMat} attach="material" />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`tip${s}`} position={[0.335 * s, cy, 0]} castShadow>
            <sphereGeometry args={[0.05, 18, 12]} />
            <primitive object={ribbonMat} attach="material" />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`band${s}`} position={[0.176 * s, cy, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.155, 0.155, 0.048, 32, 1, true]} />
            <primitive object={ribbonMat} attach="material" />
          </mesh>
        ))}
        <mesh position={[0, cy, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.152, 0.152, 0.034, 32, 1, true]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <Bow material={ribbonMat} position={[0, cy + 0.14, 0]} scale={0.66} />
      </group>
    );
  }

  if (gift.shape === 'bolsa') {
    return (
      <group ref={ref} key={materialKey}>
        {/* Tapered paper gift bag with a folded cuff, ribbon handles and tissue puffs */}
        <mesh geometry={bagGeo} position={[0, 0.22, 0]} castShadow receiveShadow>
          <primitive object={bodyMat} attach="material" />
        </mesh>
        <mesh geometry={bagCuffGeo} position={[0, 0.455, 0]} castShadow receiveShadow>
          <primitive object={bodyMat} attach="material" />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={`handle${s}`} position={[0, 0.492, 0.105 * s]} castShadow>
            <torusGeometry args={[0.105, 0.013, 8, 26, Math.PI]} />
            <primitive object={ribbonMat} attach="material" />
          </mesh>
        ))}
        {/* Tissue paper puffs */}
        {[
          { x: -0.085, z: -0.04, ry: 0.4, rz: 0.28, h: 0.19 },
          { x: 0.09, z: 0.05, ry: 1.3, rz: -0.34, h: 0.17 },
          { x: 0.01, z: -0.07, ry: 2.2, rz: 0.1, h: 0.205 },
        ].map((p, i) => (
          <mesh key={`tissue${i}`} position={[p.x, 0.505 + p.h * 0.34, p.z]} rotation={[0.16, p.ry, p.rz]} castShadow>
            <coneGeometry args={[0.1, p.h, 5, 1, true]} />
            <primitive object={tissueMat} attach="material" />
          </mesh>
        ))}
        {/* Front fold seam + small ribbon tab */}
        <mesh position={[0, 0.1, 0.2]} castShadow>
          <boxGeometry args={[0.34, 0.012, 0.012]} />
          <primitive object={bodyMat} attach="material" />
        </mesh>
        <Bow material={ribbonMat} position={[0, 0.3, 0.212]} scale={0.5} />
      </group>
    );
  }

  if (gift.shape === 'sombrerera') {
    const r = 0.3;
    const h = 0.4;
    const bodyH = h * 0.78;
    const lidH = h * 0.24;
    const lidY = bodyH + lidH / 2 - 0.005;
    return (
      <group ref={ref} key={materialKey}>
        <mesh position={[0, bodyH / 2, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[r, r * 1.015, bodyH, 48]} />
          <primitive object={bodyMat} attach="material" />
        </mesh>
        <mesh position={[0, lidY, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[r * 1.075, r * 1.06, lidH, 48]} />
          <primitive object={bodyMat} attach="material" />
        </mesh>
        <mesh position={[0, lidY + lidH / 2 - 0.008, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <torusGeometry args={[r * 1.065, 0.014, 10, 56]} />
          <primitive object={bodyMat} attach="material" />
        </mesh>
        {/* Ribbon band around the hatbox (a sash, so the wrapping finish still shows) */}
        <mesh position={[0, bodyH * 0.5, 0]} castShadow>
          <cylinderGeometry args={[r * 1.022, r * 1.022, bodyH * 0.36, 48, 1, true]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <mesh position={[0, bodyH * 0.11, 0]} castShadow>
          <cylinderGeometry args={[r * 1.016, r * 1.016, 0.03, 48, 1, true]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <mesh position={[0, bodyH * 0.89, 0]} castShadow>
          <cylinderGeometry args={[r * 1.01, r * 1.01, 0.03, 48, 1, true]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        {/* Crossed ribbons over the lid */}
        <mesh position={[0, lidY + lidH / 2 + 0.004, 0]} castShadow>
          <boxGeometry args={[r * 2.17, 0.018, 0.09]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <mesh position={[0, lidY + lidH / 2 + 0.006, 0]} rotation={[0, Math.PI / 2, 0]} castShadow>
          <boxGeometry args={[r * 2.17, 0.018, 0.09]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <group position={[0, lidY + lidH / 2 + 0.022, 0]} scale={0.94}>
          <mesh position={[-0.105, 0.06, 0]} rotation={[0.15, -0.55, 0.28]} scale={[1.25, 0.72, 0.52]} castShadow>
            <torusGeometry args={[0.085, 0.026, 12, 28]} />
            <primitive object={ribbonMat} attach="material" />
          </mesh>
          <mesh position={[0.105, 0.06, 0]} rotation={[0.15, 0.55, -0.28]} scale={[1.25, 0.72, 0.52]} castShadow>
            <torusGeometry args={[0.085, 0.026, 12, 28]} />
            <primitive object={ribbonMat} attach="material" />
          </mesh>
          <mesh castShadow>
            <sphereGeometry args={[0.048, 16, 12]} />
            <primitive object={ribbonMat} attach="material" />
          </mesh>
          <mesh position={[-0.11, -0.005, 0.07]} rotation={[0.45, -0.2, 0.5]} castShadow>
            <boxGeometry args={[0.085, 0.015, 0.2]} />
            <primitive object={ribbonMat} attach="material" />
          </mesh>
          <mesh position={[0.11, -0.005, 0.07]} rotation={[0.45, 0.2, -0.5]} castShadow>
            <boxGeometry args={[0.085, 0.015, 0.2]} />
            <primitive object={ribbonMat} attach="material" />
          </mesh>
        </group>
      </group>
    );
  }

  const dims =
    gift.shape === 'alta'
      ? { w: 0.35, h: 0.66, d: 0.35 }
      : gift.shape === 'plana'
        ? { w: 0.68, h: 0.27, d: 0.48 }
        : { w: 0.52, h: 0.46, d: 0.52 };
  const { w, h, d } = dims;
  const lidH = Math.min(0.13, h * 0.24);

  return (
    <group ref={ref} key={materialKey}>
      <RBox size={[w, h, d]} radius={0.045} segments={3} position={[0, h / 2, 0]} castShadow receiveShadow>
        <primitive object={bodyMat} attach="material" />
      </RBox>
      <RBox size={[w * 1.055, lidH, d * 1.055]} radius={0.026} segments={3} position={[0, h - lidH / 2 + 0.012, 0]} castShadow receiveShadow>
        <primitive object={bodyMat} attach="material" />
      </RBox>
      {/* Ribbon bands wrapping front/back and sides */}
      <mesh position={[0, h / 2 + 0.006, 0]} castShadow>
        <boxGeometry args={[w * 0.165, h + 0.02, d * 1.07]} />
        <primitive object={ribbonMat} attach="material" />
      </mesh>
      <mesh position={[0, h / 2 + 0.006, 0]} castShadow>
        <boxGeometry args={[w * 1.07, h + 0.02, d * 0.165]} />
        <primitive object={ribbonMat} attach="material" />
      </mesh>
      {/* Ribbon ring around the lid */}
      <mesh position={[0, h - lidH / 2 + 0.006, 0]} castShadow>
        <boxGeometry args={[w * 1.085, 0.052, d * 1.085]} />
        <primitive object={ribbonMat} attach="material" />
      </mesh>
      <mesh position={[0, h - lidH / 2 + 0.006, 0]} castShadow>
        <boxGeometry args={[w * 0.172, 0.06, d * 1.1]} />
        <primitive object={ribbonMat} attach="material" />
      </mesh>
      <mesh position={[0, h - lidH / 2 + 0.006, 0]} castShadow>
        <boxGeometry args={[w * 1.1, 0.06, d * 0.172]} />
        <primitive object={ribbonMat} attach="material" />
      </mesh>
      {/* Bow */}
      <group position={[0, h + 0.028, 0]} scale={0.98}>
        <mesh position={[-0.102, 0.055, 0]} rotation={[0.1, -0.62, 0.24]} scale={[1.25, 0.72, 0.54]} castShadow>
          <torusGeometry args={[0.082, 0.025, 12, 28]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <mesh position={[0.102, 0.055, 0]} rotation={[0.1, 0.62, -0.24]} scale={[1.25, 0.72, 0.54]} castShadow>
          <torusGeometry args={[0.082, 0.025, 12, 28]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <mesh castShadow>
          <sphereGeometry args={[0.046, 16, 12]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <mesh position={[-0.105, -0.01, 0.055]} rotation={[0.5, -0.22, 0.46]} castShadow>
          <boxGeometry args={[0.08, 0.015, 0.19]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
        <mesh position={[0.105, -0.01, 0.055]} rotation={[0.5, 0.22, -0.46]} castShadow>
          <boxGeometry args={[0.08, 0.015, 0.19]} />
          <primitive object={ribbonMat} attach="material" />
        </mesh>
      </group>
      {/* tiny tag thread, a nice close-up detail */}
      <mesh position={[w * 0.34, h * 0.42, d * 0.54]} castShadow>
        <boxGeometry args={[0.004, 0.11, 0.004]} />
        <primitive object={stringMat} attach="material" />
      </mesh>
    </group>
  );
});

export const GIFT_FOOTPRINT: Record<GiftDraft['shape'], number> = {
  cubo: 0.56,
  alta: 0.4,
  sobre: 0.68,
  sombrerera: 0.64,
  petardo: 0.78,
  bolsa: 0.56,
  plana: 0.72,
};
