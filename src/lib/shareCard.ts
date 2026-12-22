import { drawStyledQr } from './qrDesign';

const W = 1080;
const H = 1920;

// Brand palette (brand/logo/final/brand-guidelines.md).
const PAPER = '#f5f1e8';
const PAPER_2 = '#ece5d7';
const PAPER_3 = '#e2dacb';
const CARD_WHITE = '#fbf8f1';
const INK = '#1b1b23';
const INK_2 = '#34343f';
const MUTED = '#6e685d';
const RULE = '#d6cdbb';
const RULE_2 = '#9b917f';
const ACCENT = '#2f7455';
const GOLD = '#c39a4f';
const DISPLAY = '"Be Vietnam Pro", "Segoe UI", ui-sans-serif, Arial, sans-serif';
const HEADING = '"Red Hat Display Variable", "Red Hat Display", ui-sans-serif, Arial, sans-serif';
const BODY = '"Be Vietnam Pro", "Segoe UI", Georgia, sans-serif';
const HAND = '"Edu VIC WA NT Hand Variable", "Edu VIC WA NT Hand", "Segoe Print", cursive';

// Official BeeWishes horizontal lockup, copied into public/ for canvas drawing.
const BRAND_LOGO_SRC = '/brand/bee-wishes-logo.svg';
let brandLogo: HTMLImageElement | null = null;
let brandLogoPromise: Promise<HTMLImageElement | null> | null = null;

function ensureBrandLogo(): Promise<HTMLImageElement | null> {
  if (typeof document === 'undefined') return Promise.resolve(null);
  if (brandLogo) return Promise.resolve(brandLogo);
  if (!brandLogoPromise) {
    brandLogoPromise = loadImage(BRAND_LOGO_SRC)
      .then((img) => {
        brandLogo = img;
        return img;
      })
      .catch(() => {
        brandLogoPromise = null;
        return null;
      });
  }
  return brandLogoPromise;
}

async function ensureCardFonts() {
  const jobs: Promise<unknown>[] = [ensureBrandLogo()];
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      jobs.push(
        document.fonts.load('800 64px "Red Hat Display Variable"'),
        document.fonts.load('700 64px "Red Hat Display Variable"'),
        document.fonts.load('700 22px "Be Vietnam Pro"'),
        document.fonts.load('600 22px "Be Vietnam Pro"'),
        document.fonts.load('500 22px "Be Vietnam Pro"'),
        document.fonts.load('400 31px "Be Vietnam Pro"'),
        document.fonts.load('600 40px "Edu VIC WA NT Hand Variable"'),
      );
    } catch {
      // The canvas falls back to Segoe UI / Georgia if a face cannot load.
    }
  }
  await Promise.allSettled(jobs);
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function rule(ctx: CanvasRenderingContext2D, x1: number, y: number, x2: number, width = 2, color = INK) {
  ctx.fillStyle = color;
  ctx.fillRect(x1, y, x2 - x1, width);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });
}

export function captureTreeSnapshot(): string | null {
  try {
    const canvas = document.getElementById('scene-canvas') as HTMLCanvasElement | null;
    if (!canvas) return null;
    return canvas.toDataURL('image/png');
  } catch {
    return null;
  }
}

function setFont(ctx: CanvasRenderingContext2D, weight: number, size: number, family: string) {
  ctx.font = `${weight} ${size}px ${family}`;
}

/** Brand lockup + site URL + heavy editorial rule. */
function drawBrandHeader(
  ctx: CanvasRenderingContext2D,
  width: number,
  opts: { margin?: number; logoTop?: number; logoHeight?: number; ruleY?: number; ruleWidth?: number } = {},
) {
  const margin = opts.margin ?? 76;
  const logoTop = opts.logoTop ?? 70;
  const logoHeight = opts.logoHeight ?? 54;
  const ruleY = opts.ruleY ?? logoTop + logoHeight + 10;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  if (brandLogo) {
    const logoWidth = logoHeight * (brandLogo.width / brandLogo.height);
    ctx.drawImage(brandLogo, margin, logoTop, logoWidth, logoHeight);
  } else {
    // Fallback only if the lockup asset cannot load.
    ctx.fillStyle = INK;
    setFont(ctx, 800, Math.round(logoHeight * 0.9), HEADING);
    ctx.fillText('BeeWishes', margin, logoTop + logoHeight * 0.82);
  }
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  setFont(ctx, 500, Math.max(18, Math.round(logoHeight * 0.4)), DISPLAY);
  ctx.fillText('beewishes.app', width - margin, logoTop + logoHeight * 0.64);
  ctx.restore();
  rule(ctx, margin, ruleY, width - margin, opts.ruleWidth ?? 3, INK);
}

function drawMasthead(ctx: CanvasRenderingContext2D, width: number, top = 68) {
  drawBrandHeader(ctx, width, { margin: 76, logoTop: top + 2, logoHeight: 54, ruleY: top + 74, ruleWidth: 4 });
}

/** Warm paper with a soft top-left glow, lower vignette and deterministic grain. */
function paintPaperBackground(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.save();
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.18, -h * 0.04, 0, w * 0.18, -h * 0.04, h * 0.85);
  glow.addColorStop(0, 'rgba(255, 253, 247, 0.85)');
  glow.addColorStop(0.5, 'rgba(255, 253, 247, 0.28)');
  glow.addColorStop(1, 'rgba(255, 253, 247, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const shade = ctx.createLinearGradient(0, h * 0.55, 0, h);
  shade.addColorStop(0, 'rgba(94, 74, 44, 0)');
  shade.addColorStop(1, 'rgba(94, 74, 44, 0.075)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);

  // Fine paper grain, deterministic so every export is identical.
  let seed = 0x9e3779b9;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 3200; i += 1) {
    const x = rand() * w;
    const y = rand() * h;
    const s = 1 + rand() * 1.3;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(27, 27, 35, 0.026)' : 'rgba(255, 255, 255, 0.055)';
    ctx.fillRect(x, y, s, s);
  }

  // Slim pine top edge: a quiet nod to the evergreen accent.
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, 0, w, 12);
  ctx.restore();
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

/** Brass four-point wish star (the shape used in the BeeWishes symbol). */
function drawWishStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.14, cy - r * 0.14, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.14, cy + r * 0.14, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.14, cy + r * 0.14, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.14, cy - r * 0.14, cx, cy - r);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function drawOrnamentRule(ctx: CanvasRenderingContext2D, cx: number, y: number, width: number, color = RULE_2) {
  const half = width / 2;
  const gap = 24;
  ctx.fillStyle = color;
  ctx.fillRect(cx - half, y, half - gap, 2);
  ctx.fillRect(cx + gap, y, half - gap, 2);
  drawWishStar(ctx, cx, y + 1, 10, GOLD);
}

function fitFontSize(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  weight: number,
  maxSize: number,
  minSize: number,
  maxWidth: number,
) {
  let size = maxSize;
  for (; size > minSize; size -= 1) {
    setFont(ctx, weight, size, family);
    if (ctx.measureText(text).width <= maxWidth) break;
  }
  setFont(ctx, weight, size, family);
  return size;
}

function fitTitleSize(
  ctx: CanvasRenderingContext2D,
  lines: string[],
  family: string,
  weight: number,
  maxSize: number,
  minSize: number,
  maxWidth: number,
) {
  let size = maxSize;
  for (; size > minSize; size -= 1) {
    setFont(ctx, weight, size, family);
    if (lines.every((line) => ctx.measureText(line).width <= maxWidth)) break;
  }
  setFont(ctx, weight, size, family);
  return size;
}

function wrapWords(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = String(text).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return [''];
  // Scripts without spaces (CJK) wrap character by character.
  if (words.length === 1 && ctx.measureText(words[0]).width > maxWidth) {
    const chars = Array.from(words[0]);
    const out: string[] = [];
    let cur = '';
    for (const ch of chars) {
      const test = cur + ch;
      if (cur && ctx.measureText(test).width > maxWidth) {
        out.push(cur);
        cur = ch;
      } else {
        cur = test;
      }
    }
    if (cur) out.push(cur);
    return out;
  }
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(test).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function fitWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  family: string,
  weight: number,
  maxSize: number,
  minSize: number,
  maxWidth: number,
  maxLines: number,
) {
  let size = maxSize;
  let lines = [String(text)];
  for (; size > minSize; size -= 1) {
    setFont(ctx, weight, size, family);
    lines = wrapWords(ctx, text, maxWidth);
    if (lines.length <= maxLines) break;
  }
  setFont(ctx, weight, size, family);
  return { size, lines };
}

/**
 * Fits a display headline inside `maxWidth`, keeping every export inside the
 * card in all 14 languages (long German or Devanagari lines wrap if needed).
 */
function layoutHeadline(
  ctx: CanvasRenderingContext2D,
  title: string,
  family: string,
  weight: number,
  maxSize: number,
  minSize: number,
  maxWidth: number,
) {
  let lines = title
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (!lines.length) lines = [''];
  let size = fitTitleSize(ctx, lines, family, weight, maxSize, minSize, maxWidth);
  setFont(ctx, weight, size, family);
  const overflows = lines.some((line) => ctx.measureText(line).width > maxWidth);
  if (overflows) {
    setFont(ctx, weight, minSize, family);
    const wrapped: string[] = [];
    for (const line of lines) {
      if (ctx.measureText(line).width <= maxWidth) wrapped.push(line);
      else wrapped.push(...wrapWords(ctx, line, maxWidth));
    }
    lines = wrapped;
    size = fitTitleSize(ctx, lines, family, weight, maxSize, minSize, maxWidth);
  }
  setFont(ctx, weight, size, family);
  return { size, lines };
}

/** Framed print plate: paper mat + soft shadow + rounded tree snapshot. */
function drawPhotoPlate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  img: HTMLImageElement | null,
  mat: number,
) {
  ctx.save();
  ctx.shadowColor = 'rgba(27, 27, 35, 0.22)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 18;
  roundRectPath(ctx, x, y, w, h, radius);
  ctx.fillStyle = PAPER;
  ctx.fill();
  ctx.restore();

  const ix = x + mat;
  const iy = y + mat;
  const iw = w - mat * 2;
  const ih = h - mat * 2;
  const ir = Math.max(4, radius - mat);

  ctx.save();
  roundRectPath(ctx, ix, iy, iw, ih, ir);
  ctx.clip();
  ctx.fillStyle = PAPER_2;
  ctx.fillRect(ix, iy, iw, ih);
  if (img && img.width > 0 && img.height > 0) {
    const targetAspect = iw / ih;
    let sw = img.width;
    let sh = img.width / targetAspect;
    if (sh > img.height) {
      sh = img.height;
      sw = img.height * targetAspect;
    }
    const sx = (img.width - sw) / 2;
    const sy = Math.max(0, (img.height - sh) * 0.42);
    ctx.drawImage(img, sx, sy, sw, sh, ix, iy, iw, ih);
  } else {
    const glow = ctx.createRadialGradient(ix + iw / 2, iy + ih / 2, 0, ix + iw / 2, iy + ih / 2, Math.max(iw, ih) * 0.55);
    glow.addColorStop(0, 'rgba(255, 253, 247, 0.85)');
    glow.addColorStop(1, 'rgba(255, 253, 247, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(ix, iy, iw, ih);
    drawWishStar(ctx, ix + iw / 2, iy + ih / 2, Math.min(iw, ih) * 0.13, GOLD);
  }
  roundRectPath(ctx, ix + 1, iy + 1, iw - 2, ih - 2, Math.max(1, ir - 1));
  ctx.strokeStyle = 'rgba(27, 27, 35, 0.16)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();

  roundRectPath(ctx, x + 0.75, y + 0.75, w - 1.5, h - 1.5, Math.max(1, radius - 0.75));
  ctx.strokeStyle = 'rgba(27, 27, 35, 0.88)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** Brass wish-star seal, used once per card as a small festive flourish. */
function drawSeal(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.save();
  ctx.shadowColor = 'rgba(27, 27, 35, 0.22)';
  ctx.shadowBlur = r * 0.75;
  ctx.shadowOffsetY = r * 0.22;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = CARD_WHITE;
  ctx.fill();
  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, r - 1.25, 0, Math.PI * 2);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawWishStar(ctx, cx, cy, r * 0.5, GOLD);
}

/** Custom branded QR in a softly shadowed paper tile. */
function drawQrTile(ctx: CanvasRenderingContext2D, link: string, x: number, y: number, size: number, radius: number) {
  ctx.save();
  ctx.shadowColor = 'rgba(27, 27, 35, 0.18)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 14;
  roundRectPath(ctx, x, y, size, size, radius);
  ctx.fillStyle = CARD_WHITE;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, x, y, size, size, radius);
  ctx.clip();
  drawStyledQr(ctx, link, x, y, size, { paper: CARD_WHITE, ink: INK, accent: ACCENT, gold: GOLD });
  ctx.restore();

  roundRectPath(ctx, x + 1, y + 1, size - 2, size - 2, Math.max(2, radius - 1));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawLinkPill(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  height = 42,
  minFont = 15,
  maxFont = 19,
) {
  const size = fitFontSize(ctx, text, DISPLAY, 500, maxFont, minFont, maxWidth - 36);
  const textW = ctx.measureText(text).width;
  const w = Math.min(maxWidth, Math.ceil(textW + 36));
  roundRectPath(ctx, x, y, w, height, height / 2);
  ctx.fillStyle = 'rgba(255, 253, 247, 0.5)';
  ctx.fill();
  ctx.strokeStyle = RULE_2;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.save();
  ctx.fillStyle = MUTED;
  setFont(ctx, 500, size, DISPLAY);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + w / 2, y + height / 2 + 1);
  ctx.restore();
  return w;
}

function prettyLink(link: string) {
  const clean = link.replace(/^https?:\/\//i, '').replace(/\/$/, '');
  return clean.length > 36 ? `${clean.slice(0, 35)}…` : clean;
}

async function loadOptionalImage(src?: string | null): Promise<HTMLImageElement | null> {
  if (!src) return null;
  try {
    return await loadImage(src);
  } catch {
    return null;
  }
}

export async function generateStoryCard(opts: {
  treeName: string;
  link: string;
  daysLabel: string;
  title: string;
  subtitle: string;
  cta: string;
  scanLabel?: string;
  footnote?: string;
  snapshot?: string | null;
}): Promise<{ dataUrl: string; blob: Blob; filename: string }> {
  await ensureCardFonts();
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d')!;
  const m = 72;
  const contentW = W - m * 2;
  const snap = await loadOptionalImage(opts.snapshot);

  paintPaperBackground(ctx, W, H);
  drawBrandHeader(ctx, W, { margin: m, logoTop: 68, logoHeight: 62, ruleY: 156, ruleWidth: 3 });

  // Countdown pill + tree name
  const pillY = 190;
  const pillH = 46;
  setFont(ctx, 600, 22, DISPLAY);
  const pillText = opts.daysLabel || '';
  const pillW = Math.max(pillH, ctx.measureText(pillText).width + 44);
  roundRectPath(ctx, m, pillY, pillW, pillH, pillH / 2);
  ctx.fillStyle = ACCENT;
  ctx.fill();
  ctx.save();
  ctx.fillStyle = PAPER;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, m + 22, pillY + pillH / 2 + 1);
  ctx.restore();

  const treeLabel = `${opts.treeName}'s tree`;
  ctx.save();
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = INK;
  fitFontSize(ctx, treeLabel, HEADING, 700, 26, 17, contentW - pillW - 28);
  ctx.fillText(treeLabel, W - m, pillY + pillH / 2 + 1);
  ctx.restore();

  // Hero snapshot in a paper-matted plate with a brass seal
  const plateY = 268;
  const plateH = 806;
  drawPhotoPlate(ctx, m, plateY, contentW, plateH, 30, snap, 12);
  drawSeal(ctx, m + contentW - 34, plateY + 34, 27);

  // Display headline, auto-fitted to the content width
  const headline = layoutHeadline(ctx, opts.title, HEADING, 800, 92, 54, contentW);
  const lineH = Math.round(headline.size * 0.97);
  const lastBaseline = 1316;
  const firstBaseline = lastBaseline - (headline.lines.length - 1) * lineH;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  setFont(ctx, 800, headline.size, HEADING);
  headline.lines.forEach((line, i) => ctx.fillText(line, m, firstBaseline + i * lineH));

  ctx.fillStyle = INK_2;
  fitFontSize(ctx, opts.subtitle, BODY, 400, 30, 21, contentW);
  ctx.fillText(opts.subtitle, m, 1368);
  ctx.restore();

  drawOrnamentRule(ctx, W / 2, 1410, contentW);

  // Scan block: branded QR tile + localized call to action
  const qrSize = 322;
  const qrX = m;
  const qrY = 1452;
  drawQrTile(ctx, opts.link, qrX, qrY, qrSize, 28);

  const colX = qrX + qrSize + 42;
  const colW = W - m - colX;
  const scanLabel = opts.scanLabel || 'Scan to leave a gift';
  const footnote = opts.footnote || 'Point your camera at the code.';
  const linkText = prettyLink(opts.link);
  const ctaSize = fitFontSize(ctx, opts.cta, DISPLAY, 600, 22, 15, colW);
  const scan = fitWrappedText(ctx, scanLabel, HEADING, 800, 44, 27, colW, 2);
  const foot = fitWrappedText(ctx, footnote, BODY, 400, 21, 16, colW, 2);
  const scanLH = Math.round(scan.size * 1.06);
  const footLH = Math.round(foot.size * 1.42);
  const ctaH = Math.round(ctaSize * 1.28);
  const scanH = scan.lines.length * scanLH;
  const footH = foot.lines.length * footLH;
  const pillH2 = 42;
  const stackH = ctaH + 10 + scanH + 10 + footH + 16 + pillH2;
  let sy = qrY + (qrSize - stackH) / 2;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = ACCENT;
  setFont(ctx, 600, ctaSize, DISPLAY);
  ctx.fillText(opts.cta, colX, sy + 2);
  sy += ctaH + 10;

  ctx.fillStyle = INK;
  setFont(ctx, 800, scan.size, HEADING);
  for (const line of scan.lines) {
    ctx.fillText(line, colX, sy);
    sy += scanLH;
  }
  sy += 10;

  ctx.fillStyle = MUTED;
  setFont(ctx, 400, foot.size, BODY);
  for (const line of foot.lines) {
    ctx.fillText(line, colX, sy + 2);
    sy += footLH;
  }
  sy += 16;
  ctx.restore();
  drawLinkPill(ctx, linkText, colX, sy, colW, pillH2);

  // Footer
  rule(ctx, m, 1826, W - m, 2, RULE_2);
  ctx.save();
  ctx.fillStyle = MUTED;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  setFont(ctx, 500, 20, DISPLAY);
  ctx.fillText('beewishes.app', m, 1868);
  ctx.textAlign = 'right';
  setFont(ctx, 500, 19, DISPLAY);
  ctx.fillText('A tree your friends fill with gifts', W - m, 1868);
  ctx.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.95);
  });
  return { dataUrl: c.toDataURL('image/jpeg', 0.95), blob, filename: 'beewishes-story.jpg' };
}

/** Printable 4:5 QR card (rendered at 1440 x 1800 for crisp printing). */
export async function generateQrCard(opts: {
  link: string;
  title: string;
  subtitle: string;
  scanLabel?: string;
  footnote?: string;
  treeName?: string;
  daysLabel?: string;
  snapshot?: string | null;
}): Promise<{ dataUrl: string; blob: Blob; filename: string }> {
  await ensureCardFonts();
  const logicalW = 1080;
  const logicalH = 1350;
  const scale = 4 / 3;
  const c = makeCanvas(Math.round(logicalW * scale), Math.round(logicalH * scale));
  const ctx = c.getContext('2d')!;
  ctx.scale(scale, scale);
  const w = logicalW;
  const h = logicalH;
  const m = 72;
  const contentW = w - m * 2;
  const snap = await loadOptionalImage(opts.snapshot);

  paintPaperBackground(ctx, w, h);
  drawBrandHeader(ctx, w, { margin: m, logoTop: 50, logoHeight: 56, ruleY: 126, ruleWidth: 3 });

  // Hero: text on the left, framed tree on the right
  const snapX = w - m - 288;
  const snapY = 162;
  const snapW = 288;
  const snapH = 366;
  const textW = snapX - m - 36;
  drawPhotoPlate(ctx, snapX, snapY, snapW, snapH, 26, snap, 9);
  drawSeal(ctx, snapX + 24, snapY + snapH - 24, 21);

  // Lay out the text block, then centre it vertically alongside the snapshot.
  const eyebrow = opts.treeName ? `${opts.treeName}'s tree` : '';
  const days = opts.daysLabel || '';
  const headline = layoutHeadline(ctx, opts.title, HEADING, 800, 76, 44, textW);
  const lineH = Math.round(headline.size * 0.98);
  const baseEyebrowY = 188;
  const baseTitleFirst = 238 + headline.size * 0.82;
  const baseLastTitle = baseTitleFirst + (headline.lines.length - 1) * lineH;
  const subtitleSize = fitFontSize(ctx, opts.subtitle, BODY, 400, 28, 19, textW);
  const baseSubBaseline = Math.min(baseLastTitle + 46, snapY + snapH - 6);
  const blockTop = baseEyebrowY - 18;
  const blockBottom = baseSubBaseline + 6;
  let shift = snapY + snapH / 2 - (blockTop + blockBottom) / 2;
  if (blockTop + shift < 150) shift = 150 - blockTop;
  const eyebrowY = baseEyebrowY + shift;
  const firstBaseline = baseTitleFirst + shift;
  const subBaseline = baseSubBaseline + shift;

  ctx.save();
  if (eyebrow) {
    ctx.textAlign = 'left';
    ctx.fillStyle = ACCENT;
    fitFontSize(ctx, eyebrow, DISPLAY, 600, 22, 15, textW * 0.62);
    ctx.fillText(eyebrow, m, eyebrowY);
  }
  if (days) {
    ctx.textAlign = 'right';
    ctx.fillStyle = MUTED;
    fitFontSize(ctx, days, DISPLAY, 500, 21, 14, textW * 0.34);
    ctx.fillText(days, m + textW, eyebrowY);
  }
  ctx.restore();

  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = INK;
  setFont(ctx, 800, headline.size, HEADING);
  headline.lines.forEach((line, i) => ctx.fillText(line, m, firstBaseline + i * lineH));
  ctx.fillStyle = INK_2;
  setFont(ctx, 400, subtitleSize, BODY);
  ctx.fillText(opts.subtitle, m, subBaseline);
  ctx.restore();

  drawOrnamentRule(ctx, w / 2, 596, contentW);

  // Scan area: large QR tile + localized instructions
  const qrSize = 500;
  const qrX = m;
  const qrY = 648;
  drawQrTile(ctx, opts.link, qrX, qrY, qrSize, 32);

  const colX = qrX + qrSize + 42;
  const colW = w - m - colX;
  const scanLabel = opts.scanLabel || 'Scan to leave a gift';
  const footnote = opts.footnote || 'Point your camera at the code.';
  const linkText = prettyLink(opts.link);
  const scan = fitWrappedText(ctx, scanLabel, HEADING, 800, 46, 27, colW, 2);
  const foot = fitWrappedText(ctx, footnote, BODY, 400, 21, 16, colW, 2);
  const scanLH = Math.round(scan.size * 1.08);
  const footLH = Math.round(foot.size * 1.42);
  const scanH = scan.lines.length * scanLH;
  const footH = foot.lines.length * footLH;
  const pillH = 42;
  const starBlock = 26;
  const stackH = starBlock + 14 + scanH + 14 + footH + 18 + pillH;
  let sy = qrY + (qrSize - stackH) / 2 + 2;

  drawWishStar(ctx, colX + 12, sy + 12, 12, GOLD);
  sy += starBlock + 14;
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = INK;
  setFont(ctx, 800, scan.size, HEADING);
  for (const line of scan.lines) {
    ctx.fillText(line, colX, sy);
    sy += scanLH;
  }
  sy += 14;
  ctx.fillStyle = MUTED;
  setFont(ctx, 400, foot.size, BODY);
  for (const line of foot.lines) {
    ctx.fillText(line, colX, sy + 2);
    sy += footLH;
  }
  ctx.restore();
  sy += 18;
  drawLinkPill(ctx, linkText, colX, sy, colW, pillH);

  // Footer
  rule(ctx, m, 1256, w - m, 2, RULE_2);
  ctx.save();
  ctx.fillStyle = MUTED;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  setFont(ctx, 500, 20, DISPLAY);
  ctx.fillText('beewishes.app', m, 1300);
  ctx.textAlign = 'right';
  setFont(ctx, 500, 19, DISPLAY);
  ctx.fillText('A tree your friends fill with gifts', w - m, 1300);
  ctx.restore();

  const blob = await new Promise<Blob>((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/png');
  });
  return { dataUrl: c.toDataURL('image/png'), blob, filename: 'beewishes-tree-qr.png' };
}

export async function generateKeyCard(opts: {
  treeCode: string;
  ownerKey: string;
  link: string;
  name: string;
  labels: {
    title: string;
    privateLabel: string;
    publicLabel: string;
    secretLabel: string;
    linkLabel: string;
    warning: string;
    publicHint: string;
  };
}): Promise<{ dataUrl: string; blob: Blob; filename: string }> {
  await ensureCardFonts();
  const w = 1080;
  const h = 1350;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  drawMasthead(ctx, w, 50);

  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT;
  ctx.font = `600 22px ${DISPLAY}`;
  ctx.fillText(opts.labels.privateLabel, 76, 204);
  ctx.fillStyle = INK;
  ctx.font = `800 60px ${HEADING}`;
  ctx.fillText(opts.name ? `${opts.name}'s tree` : 'Your tree', 76, 286);
  ctx.fillStyle = INK_2;
  ctx.font = `400 27px ${BODY}`;
  ctx.fillText(opts.labels.title, 76, 332);

  rule(ctx, 76, 372, w - 76, 4, INK);

  ctx.fillStyle = MUTED;
  ctx.font = `500 22px ${DISPLAY}`;
  ctx.fillText(opts.labels.secretLabel, 76, 430);
  ctx.fillStyle = INK;
  ctx.font = `700 96px ${DISPLAY}`;
  ctx.fillText(opts.ownerKey, 76, 560);
  ctx.fillStyle = INK_2;
  ctx.font = `400 25px ${BODY}`;
  wrapText(ctx, opts.labels.warning, 76, 618, 860, 35);

  rule(ctx, 76, 704, w - 76, 2, RULE_2);

  ctx.fillStyle = MUTED;
  ctx.font = `500 22px ${DISPLAY}`;
  ctx.fillText(opts.labels.publicLabel, 76, 766);
  ctx.fillStyle = INK;
  ctx.font = `800 58px ${HEADING}`;
  ctx.fillText(opts.treeCode, 76, 842);

  rule(ctx, 76, 902, w - 76, 2, RULE_2);

  ctx.fillStyle = MUTED;
  ctx.font = `500 22px ${DISPLAY}`;
  ctx.fillText(opts.labels.linkLabel, 76, 966);
  ctx.fillStyle = INK;
  ctx.font = `500 31px ${DISPLAY}`;
  ctx.fillText(opts.link.length > 48 ? `${opts.link.slice(0, 47)}…` : opts.link, 76, 1016);

  rule(ctx, 76, 1188, w - 76, 2, RULE_2);
  ctx.fillStyle = INK_2;
  ctx.font = `400 24px ${BODY}`;
  wrapText(ctx, opts.labels.publicHint, 76, 1236, 900, 33);
  ctx.fillStyle = MUTED;
  ctx.font = `400 21px ${BODY}`;
  ctx.fillText('BeeWishes, beewishes.app', 76, 1294);

  const blob = await new Promise<Blob>((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.93);
  });
  return { dataUrl: c.toDataURL('image/jpeg', 0.93), blob, filename: 'beewishes-my-code.jpg' };
}

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth: number, lineHeight: number) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineHeight;
    } else {
      line = test;
    }
  }
  if (line) ctx.fillText(line, x, yy);
}

export async function generatePoster(opts: {
  treeName: string;
  link: string;
  title: string;
  subtitle: string;
  kicker: string;
  snapshot?: string | null;
}): Promise<{ dataUrl: string; blob: Blob; filename: string }> {
  await ensureCardFonts();
  const w = 1240;
  const h = 1754;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  drawMasthead(ctx, w, 54);

  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `500 23px ${DISPLAY}`;
  ctx.fillText('A tree your friends fill with gifts', 74, 200);

  // Plate with the live tree snapshot
  const px = 74;
  const py = 232;
  const pw = w - 148;
  const ph = 1010;
  ctx.fillStyle = PAPER_2;
  ctx.fillRect(px, py, pw, ph);
  if (opts.snapshot) {
    try {
      const img = await loadImage(opts.snapshot);
      const targetAspect = pw / ph;
      let sw = img.width;
      let sh = img.width / targetAspect;
      if (sh > img.height) {
        sh = img.height;
        sw = img.height * targetAspect;
      }
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.drawImage(img, (img.width - sw) / 2, Math.max(0, (img.height - sh) * 0.4), sw, sh, px, py, pw, ph);
      ctx.restore();
    } catch {
      /* keep paper plate */
    }
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  ctx.strokeRect(px + 1.5, py + 1.5, pw - 3, ph - 3);

  // Cover lines
  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT;
  ctx.font = `600 24px ${DISPLAY}`;
  ctx.fillText(opts.kicker, 74, py + ph + 68);
  ctx.fillStyle = INK;
  ctx.font = `800 80px ${HEADING}`;
  const lines = opts.title.split('\n');
  let ty = py + ph + 178;
  for (const line of lines) {
    ctx.fillText(line, 74, ty);
    ty += 80;
  }
  ctx.fillStyle = INK_2;
  ctx.font = `400 32px ${BODY}`;
  ctx.fillText(opts.subtitle, 74, ty + 8);

  // QR + footer
  try {
    const QRCode = (await import('qrcode')).default;
    const qr = await QRCode.toDataURL(opts.link, { margin: 1, width: 420, color: { dark: INK, light: PAPER } });
    const img = await loadImage(qr);
    const qs = 190;
    const qx = w - 74 - qs;
    const qy = h - 74 - qs - 54;
    ctx.drawImage(img, qx, qy, qs, qs);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(qx + 1, qy + 1, qs - 2, qs - 2);
    ctx.fillStyle = MUTED;
    ctx.font = `400 21px ${BODY}`;
    ctx.fillText(opts.link.replace(/^https?:\/\//, ''), 74, qy + qs - 8);
  } catch {
    /* poster still works without QR */
  }
  rule(ctx, 74, h - 54, w - 74, 2, RULE_2);
  ctx.fillStyle = MUTED;
  ctx.font = `500 21px ${DISPLAY}`;
  ctx.fillText('BeeWishes, a tree your friends fill with gifts', 74, h - 22);

  const blob = await new Promise<Blob>((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.93);
  });
  return { dataUrl: c.toDataURL('image/jpeg', 0.93), blob, filename: 'beewishes-poster.jpg' };
}

export async function generateThanksCard(opts: {
  treeName: string;
  fromName: string;
  message: string;
}): Promise<{ dataUrl: string; blob: Blob; filename: string }> {
  await ensureCardFonts();
  const w = 1080;
  const h = 1350;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  drawMasthead(ctx, w, 54);

  ctx.fillStyle = ACCENT;
  ctx.font = `600 24px ${DISPLAY}`;
  ctx.fillText('A thank-you note', 76, 208);
  rule(ctx, 76, 238, w - 76, 4, INK);

  // Message in large serif
  ctx.fillStyle = INK;
  ctx.font = `400 58px ${BODY}`;
  const words = opts.message.split(/\s+/);
  let line = '';
  let ty = 348;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > w - 152 && line) {
      ctx.fillText(line, 76, ty);
      line = word;
      ty += 78;
      if (ty > 930) break;
    } else {
      line = test;
    }
  }
  if (line && ty <= 930) ctx.fillText(line, 76, ty);

  ctx.fillStyle = MUTED;
  ctx.font = `500 24px ${DISPLAY}`;
  ctx.fillText(opts.treeName ? `From ${opts.treeName}'s tree` : 'From BeeWishes', 76, 1090);
  ctx.fillStyle = INK_2;
  ctx.font = `400 23px ${BODY}`;
  ctx.fillText('Thank you for being part of the tree.', 76, 1132);

  rule(ctx, 76, 1230, w - 76, 2, RULE_2);
  ctx.fillStyle = MUTED;
  ctx.font = `500 21px ${DISPLAY}`;
  ctx.fillText('BeeWishes, a tree your friends fill with gifts', 76, 1280);

  const blob = await new Promise<Blob>((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.93);
  });
  return { dataUrl: c.toDataURL('image/jpeg', 0.93), blob, filename: 'beewishes-thank-you.jpg' };
}

/** Calendar invite (.ics) for the tree's opening time — no backend needed. */
export function generateIcs(opts: { title: string; description: string; startIso: string; url: string }): { blob: Blob; filename: string } {
  const stamp = (d: Date) => `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}T${String(d.getUTCHours()).padStart(2, '0')}${String(d.getUTCMinutes()).padStart(2, '0')}${String(d.getUTCSeconds()).padStart(2, '0')}Z`;
  const start = new Date(opts.startIso);
  const safeStart = Number.isNaN(start.getTime()) ? new Date() : start;
  const end = new Date(safeStart.getTime() + 30 * 60 * 1000);
  const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//BeeWishes//Tree//EN',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:beewishes-${Date.now()}@beewishes.app`,
    `DTSTAMP:${stamp(new Date())}`,
    `DTSTART:${stamp(safeStart)}`,
    `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(opts.title)}`,
    `DESCRIPTION:${esc(`${opts.description} ${opts.url}`)}`,
    `URL:${opts.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return { blob: new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }), filename: 'beewishes-open-the-tree.ics' };
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function downloadDataUrl(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

export async function shareFileOrLink(opts: { title?: string; text?: string; url?: string; file?: File }) {
  const nav = navigator as Navigator & { canShare?: (data: { files?: File[]; url?: string; text?: string; title?: string }) => boolean };
  if (typeof navigator.share !== 'function') return false;
  try {
    if (opts.file && nav.canShare?.({ files: [opts.file] })) {
      await navigator.share({ files: [opts.file], title: opts.title, text: opts.text });
      return true;
    }
    if (opts.url) {
      await navigator.share({ title: opts.title, text: opts.text, url: opts.url });
      return true;
    }
  } catch {
    return false;
  }
  return false;
}
