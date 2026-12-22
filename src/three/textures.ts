import * as THREE from 'three';

const cache = new Map<string, THREE.Texture>();

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function softDotTexture(): THREE.Texture {
  const key = 'soft-dot';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(128, 128);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.22, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.48, 'rgba(255,255,255,0.36)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function softHaloTexture(): THREE.Texture {
  const key = 'soft-halo';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(128, 128);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.45, 'rgba(255,255,255,0.16)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function plasterTexture(): THREE.Texture {
  const key = 'plaster';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(512, 512);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2ede4';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3200; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1.2 + Math.random() * 3.2;
    const dark = Math.random() > 0.5;
    ctx.fillStyle = dark ? 'rgba(120,112,96,0.07)' : 'rgba(255,255,255,0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  cache.set(key, tex);
  return tex;
}

export function woodTexture(): THREE.Texture {
  const key = 'wood';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(512, 512);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7a5539';
  ctx.fillRect(0, 0, 512, 512);
  for (let x = 0; x < 512; x += 1) {
    const wave = Math.sin(x * 0.055) * 12 + Math.sin(x * 0.019) * 24;
    ctx.strokeStyle = `rgba(${48 + Math.sin(x * 0.2) * 12}, ${30 + Math.sin(x * 0.13) * 8}, 18, ${0.08 + Math.abs(Math.sin(x * 0.07)) * 0.16})`;
    ctx.beginPath();
    for (let y = 0; y <= 512; y += 12) {
      const xx = x + wave * Math.sin((y / 512) * Math.PI) + Math.sin(y * 0.012 + x * 0.04) * 3;
      if (y === 0) ctx.moveTo(xx, y);
      else ctx.lineTo(xx, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  cache.set(key, tex);
  return tex;
}

export function grassTexture(): THREE.Texture {
  const key = 'grass';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(512, 512);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#33452f';
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i += 1) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 3 + Math.random() * 11;
    const a = Math.random() * 0.5 + 0.1;
    ctx.strokeStyle = `rgba(${90 + Math.random() * 70}, ${115 + Math.random() * 65}, ${60 + Math.random() * 30}, ${0.1 + Math.random() * 0.25})`;
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(a) * len * 0.4, y - len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  cache.set(key, tex);
  return tex;
}

export function snowTexture(): THREE.Texture {
  const key = 'snow';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(512, 512);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(256, 230, 20, 256, 256, 300);
  g.addColorStop(0, '#f4f7f9');
  g.addColorStop(1, '#d7e2e8');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1800; i += 1) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.6)' : 'rgba(160,185,200,0.16)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 512, Math.random() * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  cache.set(key, tex);
  return tex;
}

function mixHex(a: string, b: string, t: number) {
  const ca = new THREE.Color(a);
  const cb = new THREE.Color(b);
  return `#${ca.lerp(cb, t).getHexString()}`;
}

export function giftPatternTexture(material: string, colorHex: string, ribbonHex: string): THREE.Texture | null {
  const patterned = ['estampado', 'rayas', 'escoces', 'copos', 'kraft', 'madera', 'punto', 'botanico', 'marmol'];
  if (!patterned.includes(material)) return null;
  const key = `gift:${material}:${colorHex}:${ribbonHex}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(256, 256);
  const ctx = c.getContext('2d')!;
  let seed = 20261225 + material.length * 977 + colorHex.length * 31;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  const accent = mixHex(colorHex, '#fff7e6', 0.82);
  const accent2 = ribbonHex;

  if (material === 'kraft') {
    // Laid kraft paper: warm base, faint horizontal chain lines, fibre flecks.
    const base = mixHex(colorHex, '#b98b56', 0.24);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalAlpha = 0.1;
    ctx.fillStyle = mixHex(base, '#3c2a17', 0.5);
    for (let y = 0; y < 256; y += 6) ctx.fillRect(0, y, 256, 1);
    ctx.globalAlpha = 1;
    for (let i = 0; i < 340; i += 1) {
      const x = rnd() * 256;
      const y = rnd() * 256;
      const len = 1.5 + rnd() * 5;
      const a = rnd() * Math.PI;
      ctx.strokeStyle = rnd() > 0.45 ? mixHex(base, '#f3e2c2', 0.65) : mixHex(base, '#2a1b0d', 0.55);
      ctx.globalAlpha = 0.18 + rnd() * 0.22;
      ctx.lineWidth = 0.8 + rnd() * 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (material === 'madera') {
    // Carved wood: tinted base with flowing grain lines and a few knots.
    const base = mixHex(colorHex, '#8a5a32', 0.16);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 64; i += 1) {
      const x0 = (i / 64) * 256 + (rnd() - 0.5) * 4;
      const amp1 = 2 + rnd() * 5;
      const amp2 = 1 + rnd() * 3;
      const k1 = 1 + Math.floor(rnd() * 2);
      const k2 = 3 + Math.floor(rnd() * 3);
      const p1 = rnd() * Math.PI * 2;
      const p2 = rnd() * Math.PI * 2;
      const dark = rnd() > 0.5;
      ctx.strokeStyle = dark ? mixHex(base, '#2b1708', 0.55) : mixHex(base, '#ffe9c8', 0.45);
      ctx.globalAlpha = dark ? 0.14 + rnd() * 0.22 : 0.1 + rnd() * 0.14;
      ctx.lineWidth = 0.7 + rnd() * 2.1;
      ctx.beginPath();
      for (let s = 0; s <= 64; s += 1) {
        const y = (s / 64) * 256;
        const x = x0 + Math.sin((y / 256) * Math.PI * 2 * k1 + p1) * amp1 + Math.sin((y / 256) * Math.PI * 2 * k2 + p2) * amp2;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Two soft knots
    for (const [kx, ky] of [
      [72, 88],
      [188, 190],
    ] as const) {
      for (let r = 16; r > 2; r -= 3) {
        ctx.strokeStyle = mixHex(base, '#3a210f', 0.5);
        ctx.globalAlpha = 0.16;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(kx, ky, r * 0.72, r, 0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else if (material === 'punto') {
    // Chunky wool knit: rows of V stitches with a soft shadow under each one.
    const base = mixHex(colorHex, '#1c1611', 0.16);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    const stitch = mixHex(colorHex, '#fff3df', 0.36);
    const shade = mixHex(base, '#120c08', 0.45);
    const colW = 16;
    const rowH = 15;
    for (let row = -1; row < 19; row += 1) {
      for (let col = -1; col < 18; col += 1) {
        const cx = col * colW + (row % 2 === 0 ? 8 : 0);
        const cy = row * rowH;
        ctx.lineCap = 'round';
        // shadow V
        ctx.strokeStyle = shade;
        ctx.globalAlpha = 0.4;
        ctx.lineWidth = 4.4;
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 5);
        ctx.lineTo(cx, cy + 6);
        ctx.lineTo(cx + 6, cy - 5);
        ctx.stroke();
        // lit yarn V
        ctx.strokeStyle = stitch;
        ctx.globalAlpha = 0.78;
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 7);
        ctx.lineTo(cx, cy + 4);
        ctx.lineTo(cx + 6, cy - 7);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else if (material === 'botanico') {
    // Printed winter sprigs: olive-leaf branches with a few ribbon-coloured berries.
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, 256, 256);
    const leafA = mixHex(colorHex, '#f3ecd8', 0.78);
    const leafB = mixHex(colorHex, ribbonHex, 0.42);
    const berry = mixHex(ribbonHex, '#fff4dd', 0.28);
    const sprig = (cx: number, cy: number, len: number, rot: number, scale: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      // stem
      ctx.strokeStyle = leafA;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = 2.2 * scale;
      ctx.beginPath();
      ctx.moveTo(0, len * 0.5);
      ctx.quadraticCurveTo(len * 0.06, 0, 0, -len * 0.5);
      ctx.stroke();
      // paired leaves
      const pairs = 5;
      for (let i = 0; i < pairs; i += 1) {
        const t = -0.36 + (i / (pairs - 1)) * 0.74;
        const y = t * len;
        const lw = (15 - i * 1.2) * scale;
        const lh = (6.4 - i * 0.5) * scale;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(side * lw * 0.58, y);
          ctx.rotate(side * -0.58);
          ctx.fillStyle = i % 2 === 0 ? leafA : leafB;
          ctx.globalAlpha = 0.92;
          ctx.beginPath();
          ctx.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      // berries at the tip
      ctx.fillStyle = berry;
      ctx.globalAlpha = 0.95;
      for (const [bx, by] of [
        [0, -len * 0.54 - 4 * scale],
        [-6.5 * scale, -len * 0.48],
        [7 * scale, -len * 0.52],
      ] as const) {
        ctx.beginPath();
        ctx.arc(bx, by, 3.4 * scale, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    };
    const spots: [number, number, number, number, number][] = [
      [42, 48, 58, 0.5, 1.1],
      [130, 40, 54, -0.35, 1.0],
      [212, 58, 60, 0.8, 1.08],
      [82, 136, 62, 2.2, 1.1],
      [176, 126, 56, -1.05, 1.02],
      [38, 214, 56, -0.5, 1.05],
      [118, 220, 60, 1.0, 1.08],
      [202, 206, 58, 2.5, 1.05],
    ];
    for (const [x, y, len, rot, sc] of spots) sprig(x, y, len, rot, sc);
    ctx.globalAlpha = 1;
  } else if (material === 'marmol') {
    // Marbled paper: layered ink swirls over the chosen colour.
    ctx.fillStyle = colorHex;
    ctx.fillRect(0, 0, 256, 256);
    const inks = [mixHex(colorHex, '#fff6e4', 0.8), accent2, mixHex(colorHex, '#16121c', 0.35), mixHex(colorHex, '#fff6e4', 0.45)];
    for (let i = 0; i < 15; i += 1) {
      const baseY = (i / 15) * 256 + (rnd() - 0.5) * 10;
      const amp1 = 8 + rnd() * 18;
      const amp2 = 3 + rnd() * 8;
      const f1 = 1 + Math.floor(rnd() * 2);
      const f2 = 3 + Math.floor(rnd() * 3);
      const p1 = rnd() * Math.PI * 2;
      const p2 = rnd() * Math.PI * 2;
      ctx.strokeStyle = inks[i % inks.length];
      ctx.globalAlpha = 0.32 + rnd() * 0.3;
      ctx.lineWidth = 2 + rnd() * 7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let s = 0; s <= 48; s += 1) {
        const x = (s / 48) * 256;
        const y = baseY + Math.sin((x / 256) * Math.PI * 2 * f1 + p1) * amp1 + Math.sin((x / 256) * Math.PI * 2 * f2 + p2) * amp2;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // fine veins
    for (let i = 0; i < 22; i += 1) {
      const baseY = rnd() * 256;
      const amp = 5 + rnd() * 14;
      const f = 1 + Math.floor(rnd() * 3);
      const p = rnd() * Math.PI * 2;
      ctx.strokeStyle = i % 2 === 0 ? '#fff8ec' : '#1a1410';
      ctx.globalAlpha = 0.22 + rnd() * 0.18;
      ctx.lineWidth = 0.6 + rnd() * 1.1;
      ctx.beginPath();
      for (let s = 0; s <= 40; s += 1) {
        const x = (s / 40) * 256;
        const y = baseY + Math.sin((x / 256) * Math.PI * 2 * f + p) * amp;
        if (s === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (material === 'estampado') {
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        const px = x * 32 + (y % 2 === 0 ? 0 : 16);
        const py = y * 32 + 12;
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(px, py, 5.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (material === 'rayas') {
    ctx.save();
    ctx.translate(128, 128);
    ctx.rotate(-Math.PI / 4);
    for (let x = -360; x < 360; x += 48) {
      ctx.fillStyle = accent;
      ctx.fillRect(x, -360, 20, 720);
    }
    ctx.restore();
  } else if (material === 'escoces') {
    const bands: [number, number, string][] = [
      [24, 54, `${accent}`],
      [154, 54, `${accent}`],
    ];
    ctx.globalAlpha = 0.55;
    bands.forEach(([pos, width, fill]) => {
      ctx.fillStyle = fill;
      ctx.fillRect(pos, 0, width, 256);
      ctx.fillRect(0, pos, 256, width);
    });
    ctx.fillStyle = accent2;
    ctx.globalAlpha = 0.42;
    [40, 170].forEach((pos) => {
      ctx.fillRect(pos, 0, 5, 256);
      ctx.fillRect(0, pos, 256, 5);
    });
    ctx.globalAlpha = 0.28;
    [94, 224].forEach((pos) => {
      ctx.fillRect(pos, 0, 3, 256);
      ctx.fillRect(0, pos, 256, 3);
    });
    ctx.globalAlpha = 1;
  } else if (material === 'copos') {
    ctx.strokeStyle = accent;
    ctx.fillStyle = accent;
    ctx.lineCap = 'round';
    const drawFlake = (cx: number, cy: number, r: number, alpha: number) => {
      ctx.globalAlpha = alpha;
      ctx.lineWidth = Math.max(1.4, r * 0.14);
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
        ctx.stroke();
        for (const sign of [-1, 1]) {
          const bx = cx + Math.cos(a) * r * 0.58;
          const by = cy + Math.sin(a) * r * 0.58;
          const ba = a + sign * 0.75;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(ba) * r * 0.34, by + Math.sin(ba) * r * 0.34);
          ctx.stroke();
        }
      }
    };
    drawFlake(64, 64, 30, 0.9);
    drawFlake(192, 76, 22, 0.7);
    drawFlake(132, 168, 36, 0.82);
    drawFlake(232, 212, 17, 0.6);
    drawFlake(32, 204, 19, 0.65);
    ctx.globalAlpha = 1;
    ctx.fillStyle = accent;
    for (let i = 0; i < 26; i += 1) {
      ctx.globalAlpha = 0.35 + Math.random() * 0.35;
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 256, 1.2 + Math.random() * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function ceramicStripeTexture(a: string, b: string): THREE.Texture {
  const key = `ceramic:${a}:${b}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(256, 128);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = a;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = b;
  ctx.fillRect(0, 0, 256, 16);
  ctx.fillRect(0, 104, 256, 24);
  ctx.fillStyle = mixHex(a, '#ffffff', 0.6);
  for (let x = 8; x < 256; x += 22) {
    ctx.beginPath();
    ctx.arc(x, 64, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function candyStripeTexture(): THREE.Texture {
  const key = 'candy-stripe';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(128, 128);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fbf6ec';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#c6332d';
  ctx.lineWidth = 22;
  for (let x = -160; x < 256; x += 52) {
    ctx.beginPath();
    ctx.moveTo(x, -10);
    ctx.lineTo(x + 140, 138);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2.4);
  cache.set(key, tex);
  return tex;
}

export function gingerCookieTexture(): THREE.Texture {
  const key = 'ginger';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(128, 128);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#8a4e2b';
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 1400; i += 1) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,225,180,0.10)' : 'rgba(45,20,8,0.15)';
    ctx.beginPath();
    ctx.arc(Math.random() * 128, Math.random() * 128, Math.random() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function wallPlasterTexture(): THREE.Texture {
  const key = 'wall-plaster';
  const hit = cache.get(key);
  if (hit) return hit;
  const S = 512;
  const c = canvas(S, S);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f7f2e9';
  ctx.fillRect(0, 0, S, S);

  // Seamless limewash grain: every mark is repeated across the tile edges so
  // the 512 px texture wraps without a visible seam on the large wall plane.
  const wrapped = (x: number, y: number, reach: number, draw: (px: number, py: number) => void) => {
    for (const dx of [-S, 0, S]) {
      for (const dy of [-S, 0, S]) {
        const px = x + dx;
        const py = y + dy;
        if (px < -reach || px > S + reach || py < -reach || py > S + reach) continue;
        draw(px, py);
      }
    }
  };

  for (let i = 0; i < 2600; i += 1) {
    const x = Math.random() * S;
    const y = Math.random() * S;
    const r = 1.4 + Math.random() * 4.2;
    const dark = Math.random() > 0.52;
    ctx.fillStyle = dark
      ? `rgba(118,102,82,${0.018 + Math.random() * 0.035})`
      : `rgba(255,252,244,${0.03 + Math.random() * 0.055})`;
    wrapped(x, y, r + 1, (px, py) => {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Very quiet horizontal trowel sweeps, all wrapped so no start or end shows.
  for (let i = 0; i < 26; i += 1) {
    const y = Math.random() * S;
    const x0 = Math.random() * S;
    const len = 120 + Math.random() * 180;
    const bend = (Math.random() - 0.5) * 18;
    const alpha = 0.012 + Math.random() * 0.02;
    ctx.strokeStyle = `rgba(116,98,76,${alpha})`;
    ctx.lineWidth = 1.5 + Math.random() * 4.5;
    ctx.lineCap = 'round';
    for (const dx of [-S, 0, S]) {
      ctx.beginPath();
      ctx.moveTo(x0 + dx, y);
      ctx.bezierCurveTo(x0 + dx + len * 0.33, y + bend, x0 + dx + len * 0.66, y - bend, x0 + dx + len, y + bend * 0.3);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  cache.set(key, tex);
  return tex;
}

function seededRandom(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type WallMotif = 'star' | 'snowflake' | 'fir' | 'bauble' | 'dots';

/** Draw one hand-sketched wallpaper motif in white (tinted by material color). */
function drawWallMotif(
  ctx: CanvasRenderingContext2D,
  kind: WallMotif,
  x: number,
  y: number,
  r: number,
  rot: number,
  seed: number,
) {
  const rng = seededRandom(seed);
  const jit = (amp: number) => (rng() - 0.5) * 2 * amp;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.strokeStyle = '#ffffff';
  ctx.fillStyle = '#ffffff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (kind === 'star') {
    // Sketchy four-point compass sparkle: four long rays with pinched inner corners.
    ctx.lineWidth = Math.max(1.7, r * 0.08);
    ctx.beginPath();
    const pts: [number, number][] = [];
    for (let i = 0; i < 8; i += 1) {
      const a = (i * Math.PI) / 4 + rot * 0.15;
      const rad = (i % 2 === 0 ? r * (1 + jit(0.08)) : r * (0.24 + jit(0.03))) * 1.0;
      pts.push([Math.cos(a) * rad + jit(0.8), Math.sin(a) * rad + jit(0.8)]);
    }
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < 8; i += 1) {
      const [px, py] = pts[i];
      if (i % 2 === 1) {
        // Bow the inner corner slightly for a pen-drawn curve.
        ctx.quadraticCurveTo(px * 0.82, py * 0.82, px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    ctx.stroke();
    // Tiny centre tick.
    ctx.lineWidth = Math.max(1.2, r * 0.055);
    ctx.beginPath();
    ctx.arc(jit(0.6), jit(0.6), r * 0.11, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'snowflake') {
    // Six slightly irregular arms with small side branches.
    ctx.lineWidth = Math.max(1.6, r * 0.07);
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI) / 3 + rot * 0.2 + jit(0.035);
      const ca = Math.cos(a);
      const sa = Math.sin(a);
      const len = r * (0.95 + jit(0.07));
      ctx.beginPath();
      ctx.moveTo(jit(0.5), jit(0.5));
      ctx.quadraticCurveTo(ca * len * 0.5 + jit(0.9), sa * len * 0.5 + jit(0.9), ca * len, sa * len);
      ctx.stroke();
      // Two pairs of tick branches per arm.
      ctx.lineWidth = Math.max(1.3, r * 0.055);
      for (const t of [0.5, 0.76]) {
        const bx = ca * len * t;
        const by = sa * len * t;
        const bl = r * (t < 0.6 ? 0.27 : 0.19);
        for (const side of [-1, 1]) {
          const ba = a + side * 0.82 + jit(0.05);
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(bx + Math.cos(ba) * bl, by + Math.sin(ba) * bl);
          ctx.stroke();
        }
      }
      ctx.lineWidth = Math.max(1.6, r * 0.07);
    }
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.1, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === 'fir') {
    // Little engraved spruce: three scalloped tiers, a short trunk and two
    // inner bough strokes, drawn as a closed hand-wobbled outline.
    ctx.lineWidth = Math.max(1.7, r * 0.07);
    const top = -r * 0.95;
    const y1 = -r * 0.34;
    const y2 = r * 0.22;
    const y3 = r * 0.72;
    const w1 = r * 0.43;
    const w2 = r * 0.68;
    const w3 = r * 0.86;
    const in1 = r * 0.18;
    const in2 = r * 0.33;
    ctx.beginPath();
    ctx.moveTo(jit(0.5), top);
    // Right side, top to base.
    ctx.quadraticCurveTo(w1 * 0.5, top + r * 0.26, w1 + jit(1), y1);
    ctx.quadraticCurveTo(w1 * 0.7, y1 + r * 0.02, in1, y1 - r * 0.07);
    ctx.quadraticCurveTo(in1 + (w2 - in1) * 0.55, y2 - r * 0.25, w2 + jit(1), y2);
    ctx.quadraticCurveTo(w2 * 0.75, y2 + r * 0.02, in2, y2 - r * 0.07);
    ctx.quadraticCurveTo(in2 + (w3 - in2) * 0.55, y3 - r * 0.27, w3 + jit(1), y3);
    // Scalloped base.
    ctx.quadraticCurveTo(0, y3 + r * 0.09 + jit(1), -w3 + jit(1), y3);
    // Left side, base back to tip.
    ctx.quadraticCurveTo(-(in2 + (w3 - in2) * 0.55), y3 - r * 0.27, -in2, y2 - r * 0.07);
    ctx.quadraticCurveTo(-w2 * 0.75, y2 + r * 0.02, -w2 + jit(1), y2);
    ctx.quadraticCurveTo(-(in1 + (w2 - in1) * 0.55), y2 - r * 0.25, -in1, y1 - r * 0.07);
    ctx.quadraticCurveTo(-w1 * 0.7, y1 + r * 0.02, -w1 + jit(1), y1);
    ctx.quadraticCurveTo(-w1 * 0.5, top + r * 0.26, 0, top);
    ctx.stroke();
    // Trunk.
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, y3 + r * 0.03);
    ctx.lineTo(-r * 0.1, y3 + r * 0.29);
    ctx.moveTo(r * 0.1, y3 + r * 0.03);
    ctx.lineTo(r * 0.1, y3 + r * 0.29);
    ctx.stroke();
    // Two small inner bough flicks.
    ctx.lineWidth = Math.max(1.3, r * 0.055);
    for (const [yy, ww] of [
      [y1 + r * 0.1, w1 * 0.45],
      [y2 + r * 0.1, w2 * 0.42],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(-ww, yy + r * 0.04);
      ctx.quadraticCurveTo(jit(0.8), yy - r * 0.04, 0, yy - r * 0.1);
      ctx.quadraticCurveTo(-jit(0.8), yy - r * 0.04, ww, yy + r * 0.04);
      ctx.stroke();
    }
  } else if (kind === 'bauble') {
    // Hand-drawn Christmas bauble: round body, cap, hanging loop and a wavy stripe.
    ctx.lineWidth = Math.max(1.7, r * 0.07);
    const br = r * 0.56;
    const cy = r * 0.14;
    ctx.beginPath();
    ctx.arc(jit(0.5), cy + jit(0.5), br, 0, Math.PI * 2);
    ctx.stroke();
    // Metal cap.
    ctx.beginPath();
    ctx.moveTo(-br * 0.36, cy - br * 0.84);
    ctx.lineTo(-br * 0.28, cy - br * 1.14 + jit(0.5));
    ctx.quadraticCurveTo(0, cy - br * 1.26 + jit(0.5), br * 0.28, cy - br * 1.14 + jit(0.5));
    ctx.lineTo(br * 0.36, cy - br * 0.84);
    ctx.stroke();
    // Loop.
    ctx.beginPath();
    ctx.arc(jit(0.4), cy - br * 1.4, br * 0.17, 0, Math.PI * 2);
    ctx.stroke();
    // Painted wave stripe across the glass.
    ctx.lineWidth = Math.max(1.4, r * 0.055);
    ctx.beginPath();
    ctx.moveTo(-br * 0.8, cy - br * 0.1);
    ctx.quadraticCurveTo(-br * 0.32, cy - br * 0.46, 0, cy + br * 0.02);
    ctx.quadraticCurveTo(br * 0.34, cy + br * 0.48, br * 0.8, cy + br * 0.08);
    ctx.stroke();
  } else {
    // Scatter of tiny hand-inked dots and one ring.
    ctx.lineWidth = Math.max(1.4, r * 0.12);
    const offsets: [number, number][] = [
      [-0.7, -0.3],
      [0.15, -0.62],
      [0.72, 0.08],
      [-0.12, 0.32],
      [-0.84, 0.55],
      [0.48, 0.72],
    ];
    for (let i = 0; i < offsets.length; i += 1) {
      const [ox, oy] = offsets[i];
      const px = ox * r + jit(1.4);
      const py = oy * r + jit(1.4);
      ctx.beginPath();
      ctx.arc(px, py, r * (0.09 + (i % 3) * 0.025), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(jit(0.8), jit(0.8), r * 0.26, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Hand-drawn Nordic wallpaper: sketchy stars, snowflakes, tiny firs and
 * baubles in a half-drop repeat. Drawn in white with alpha so the wall
 * material tints it to suit the current wall tone / lighting preset.
 */
/** Soft ambient-occlusion falloff where the wall meets the table. */
export function wallBaseShadowTexture(): THREE.Texture {
  const key = 'wall-base-shadow';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(64, 256);
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 256, 0, 0);
  g.addColorStop(0, 'rgba(30,22,14,0.55)');
  g.addColorStop(0.18, 'rgba(30,22,14,0.32)');
  g.addColorStop(0.5, 'rgba(30,22,14,0.11)');
  g.addColorStop(1, 'rgba(30,22,14,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

export function wallPatternTexture(): THREE.Texture {
  const key = 'wall-pattern';
  const hit = cache.get(key);
  if (hit) return hit;
  const S = 512;
  const c = canvas(S, S);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, S, S);
  const cells = 4;
  const cell = S / cells;
  const layout: WallMotif[][] = [
    ['star', 'snowflake', 'fir', 'bauble'],
    ['snowflake', 'fir', 'star', 'dots'],
    ['fir', 'star', 'bauble', 'snowflake'],
    ['bauble', 'dots', 'snowflake', 'star'],
  ];
  const radius: Record<WallMotif, number> = {
    star: 25,
    snowflake: 27,
    fir: 26,
    bauble: 26,
    dots: 13,
  };
  for (let row = 0; row < cells; row += 1) {
    for (let col = 0; col < cells; col += 1) {
      const kind = layout[row][col];
      const seed = (row * 73856093) ^ (col * 19349663) ^ 0x5f3759df;
      const rng = seededRandom(seed);
      const r = radius[kind] * (0.9 + rng() * 0.2);
      const rot = kind === 'fir' ? (rng() - 0.5) * 0.26 : (rng() - 0.5) * 0.62;
      const offset = row % 2 === 1 ? cell * 0.5 : 0;
      const cx = col * cell + cell * 0.5 + offset;
      const cy = row * cell + cell * 0.5 + (rng() - 0.5) * 12;
      const reach = r + 8;
      // Wrap motifs across tile edges so the repeat is seamless.
      for (const dx of [-S, 0, S]) {
        for (const dy of [-S, 0, S]) {
          const px = cx + dx;
          const py = cy + dy;
          if (px < -reach || px > S + reach || py < -reach || py > S + reach) continue;
          drawWallMotif(ctx, kind, px, py, r, rot, seed + 17);
        }
      }
      // Small interstitial dot/plus accents.
      if ((row + col) % 2 === 0) {
        const ax = ((cx + cell * 0.5 + S) % S);
        const ay = ((cy + cell * 0.5 + S) % S);
        ctx.save();
        ctx.strokeStyle = '#ffffff';
        ctx.fillStyle = '#ffffff';
        ctx.lineWidth = 1.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(ax, ay, 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  // Square tile (3.56 world units) across the 32 x 14 wall plane.
  tex.repeat.set(9, 3.9375);
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function tableWoodTexture(): THREE.Texture {
  const key = 'table-wood';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(1024, 512);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#d6bd99';
  ctx.fillRect(0, 0, 1024, 512);
  // long oak grain
  for (let y = 0; y < 512; y += 1) {
    const n = Math.sin(y * 0.021) * 0.5 + Math.sin(y * 0.083 + 1.3) * 0.3 + Math.sin(y * 0.19) * 0.2;
    ctx.fillStyle = n > 0 ? `rgba(92,64,38,${0.02 + n * 0.055})` : `rgba(250,234,208,${0.025 + Math.abs(n) * 0.05})`;
    ctx.fillRect(0, y, 1024, 1);
  }
  for (let i = 0; i < 38; i += 1) {
    const y0 = Math.random() * 512;
    ctx.strokeStyle = `rgba(74,50,28,${0.05 + Math.random() * 0.1})`;
    ctx.lineWidth = 0.7 + Math.random() * 1.4;
    ctx.beginPath();
    for (let x = 0; x <= 1024; x += 32) {
      const yy = y0 + Math.sin(x * 0.006 + i) * 5 + Math.sin(x * 0.017 + i * 2) * 2;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // plank seams
  for (const y of [128, 256, 384]) {
    ctx.fillStyle = 'rgba(68,45,26,0.32)';
    ctx.fillRect(0, y, 1024, 1.5);
    ctx.fillStyle = 'rgba(244,228,202,0.25)';
    ctx.fillRect(0, y + 2, 1024, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.4, 2.4);
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function needleBumpTexture(): THREE.Texture {
  const key = 'needle-bump';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(256, 256);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5200; i += 1) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const len = 4 + Math.random() * 10;
    const angle = Math.PI * 0.5 + (Math.random() - 0.5) * 0.7;
    const bright = Math.random() > 0.5;
    ctx.strokeStyle = bright ? `rgba(235,235,235,${0.12 + Math.random() * 0.25})` : `rgba(35,35,35,${0.12 + Math.random() * 0.28})`;
    ctx.lineWidth = 0.7 + Math.random() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  cache.set(key, tex);
  return tex;
}

export function firBoughTexture(): THREE.Texture {
  const key = 'fir-bough';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(256, 512);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);
  let seed = 20261225;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // Soft twig core. Everything is drawn in neutral greys so the foliage
  // material and per-card tints decide the final tree colour.
  ctx.lineCap = 'round';
  ctx.strokeStyle = 'rgba(88,88,88,0.95)';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(128, 508);
  ctx.quadraticCurveTo(131, 280, 128, 24);
  ctx.stroke();

  const drawNeedles = (rows: number, width: number, shade: number, lenMul: number, alpha: number) => {
    for (let r = 0; r < rows; r += 1) {
      const t = 0.035 + (r / (rows - 1)) * 0.915 + (rand() - 0.5) * 0.014;
      const y = 504 - t * 468;
      const cx = 128 + Math.sin(t * 5.3) * 4;
      const env = Math.pow(Math.sin(Math.PI * Math.pow(t, 0.78)), 0.72);
      for (const side of [-1, 1]) {
        const n = rand() > 0.32 ? 2 : 1;
        for (let k = 0; k < n; k += 1) {
          const len = (13 + env * 70) * lenMul * (0.55 + rand() * 0.45);
          const ang = 0.58 + rand() * 0.42;
          const x0 = cx + side * (2 + rand() * 3);
          const y0 = y + (rand() - 0.5) * 8;
          const x1 = Math.max(8, Math.min(248, x0 + side * len * Math.cos(ang)));
          const y1 = Math.max(10, y0 - len * Math.sin(ang));
          const g = Math.round(Math.max(40, Math.min(246, shade + (rand() - 0.5) * 30)));
          ctx.strokeStyle = `rgba(${g},${g},${g},${alpha})`;
          ctx.lineWidth = width * (0.7 + rand() * 0.6);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.lineTo(x1, y1);
          ctx.stroke();
        }
      }
    }
  };

  drawNeedles(68, 4.6, 126, 1.07, 0.9);
  drawNeedles(74, 3.4, 184, 0.99, 0.94);
  drawNeedles(52, 2.3, 236, 0.82, 0.9);

  // Feathery tip tuft.
  for (let i = 0; i < 16; i += 1) {
    const a = -0.6 + rand() * 1.2;
    const len = 8 + rand() * 16;
    const g = 170 + Math.round(rand() * 70);
    ctx.strokeStyle = `rgba(${g},${g},${g},0.88)`;
    ctx.lineWidth = 1.8 + rand() * 0.9;
    ctx.beginPath();
    ctx.moveTo(128 + (rand() - 0.5) * 10, 28 + rand() * 16);
    ctx.lineTo(128 + Math.sin(a) * len, 26 - Math.cos(a) * len * 0.8);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  cache.set(key, tex);
  return tex;
}

export function tableRunnerTexture(): THREE.Texture {
  const key = 'table-runner';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(512, 512);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e6dac6';
  ctx.fillRect(0, 0, 512, 512);
  // Soft woven linen texture
  for (let i = 0; i < 220; i += 1) {
    const y = Math.random() * 512;
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,252,244,0.14)' : 'rgba(112,88,58,0.06)';
    ctx.fillRect(0, y, 512, 1 + Math.random() * 1.4);
  }
  for (let i = 0; i < 90; i += 1) {
    const x = Math.random() * 512;
    ctx.fillStyle = 'rgba(112,88,58,0.045)';
    ctx.fillRect(x, 0, 1, 512);
  }
  // Woven selvedge stripes along both long edges
  const bands: [number, number, string][] = [
    [0, 34, '#2f7455'],
    [40, 8, '#c39a4f'],
    [54, 12, '#b45a3f'],
    [512 - 34, 34, '#2f7455'],
    [512 - 48, 8, '#c39a4f'],
    [512 - 66, 12, '#b45a3f'],
  ];
  for (const [x, w, color] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(x, 0, w, 512);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function wallPosterTexture(): THREE.Texture {
  const key = 'wall-poster';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(512, 680);
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f6f1e5';
  ctx.fillRect(0, 0, 512, 680);
  // Paper grain
  for (let i = 0; i < 520; i += 1) {
    ctx.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(118,98,72,0.06)';
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 680, 0.6 + Math.random() * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#1b1b23';
  ctx.lineWidth = 3;
  ctx.strokeRect(26, 26, 460, 628);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#1b1b23';
  ctx.font = '800 44px "Red Hat Display Variable", "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('BeeWishes', 256, 120);
  ctx.fillStyle = '#706a5f';
  ctx.font = '600 13px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('A TREE YOUR FRIENDS FILL', 256, 160);

  // Centred geometric fir
  const cx = 256;
  const tier = (yTop: number, yBot: number, half: number) => {
    ctx.beginPath();
    ctx.moveTo(cx, yTop);
    ctx.lineTo(cx + half, yBot);
    ctx.quadraticCurveTo(cx, yBot - 8, cx - half, yBot);
    ctx.closePath();
    ctx.fill();
  };
  ctx.fillStyle = '#2f7455';
  tier(214, 282, 46);
  tier(262, 344, 68);
  tier(318, 412, 92);
  ctx.fillStyle = '#1b1b23';
  ctx.fillRect(cx - 9, 408, 18, 34);
  ctx.fillStyle = '#c39a4f';
  ctx.beginPath();
  ctx.moveTo(cx, 184);
  ctx.lineTo(cx + 17, 210);
  ctx.lineTo(cx, 236);
  ctx.lineTo(cx - 17, 210);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#1b1b23';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 488);
  ctx.lineTo(440, 488);
  ctx.stroke();

  ctx.fillStyle = '#1b1b23';
  ctx.font = '600 36px "Edu VIC WA NT Hand Variable", "Segoe Print", cursive';
  ctx.fillText('December 25', 256, 544);
  ctx.fillStyle = '#706a5f';
  ctx.font = '500 16px "Be Vietnam Pro", Arial, sans-serif';
  ctx.fillText('beewishes.app', 256, 602);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export function groundGlowTexture(): THREE.Texture {
  const key = 'ground-glow';
  const hit = cache.get(key);
  if (hit) return hit;
  const c = canvas(1024, 1024);
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(512, 512, 40, 512, 512, 512);
  g.addColorStop(0, 'rgba(60,102,80,0.55)');
  g.addColorStop(0.35, 'rgba(27,56,43,0.34)');
  g.addColorStop(0.68, 'rgba(9,22,17,0.12)');
  g.addColorStop(1, 'rgba(4,12,9,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1024, 1024);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}
