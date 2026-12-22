import * as THREE from 'three';

/**
 * Procedural warm studio environment map: a big window on the left, soft
 * daylight overhead, a cool bounce on the right. No HDR download needed.
 */
export function applyProceduralEnvironment(gl: THREE.WebGLRenderer, scene: THREE.Scene): void {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const sky = ctx.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#fffaf0');
  sky.addColorStop(0.5, '#e9dfcf');
  sky.addColorStop(0.62, '#c8b7a1');
  sky.addColorStop(1, '#6f5c48');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 256, 128);

  const addGlow = (x: number, y: number, r: number, color: string, alpha: number) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha = alpha;
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  };
  addGlow(42, 44, 58, '#fff6e8', 1);
  addGlow(208, 52, 42, '#d7e5f2', 0.75);
  addGlow(128, 16, 54, '#ffffff', 0.85);
  addGlow(150, 86, 34, '#d7b98f', 0.35);

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  const generator = new THREE.PMREMGenerator(gl);
  const env = generator.fromEquirectangular(texture).texture;
  generator.dispose();
  texture.dispose();
  scene.environment = env;
}
