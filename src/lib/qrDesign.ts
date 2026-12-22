import * as QRCode from 'qrcode';

export interface QrPalette {
  paper: string;
  ink: string;
  accent: string;
  gold: string;
}

export const QR_PAPER: QrPalette = {
  paper: '#f4efe4',
  ink: '#1b1b23',
  accent: '#2f7455',
  gold: '#c39a4f',
};

function rr(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawFinder(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, p: QrPalette) {
  const outer = cell * 7;
  rr(ctx, x, y, outer, outer, cell * 1.65);
  ctx.fillStyle = p.ink;
  ctx.fill();

  const inner = cell * 5;
  rr(ctx, x + cell, y + cell, inner, inner, cell * 1.15);
  ctx.fillStyle = p.paper;
  ctx.fill();

  const core = cell * 3;
  rr(ctx, x + cell * 2, y + cell * 2, core, core, cell * 0.82);
  ctx.fillStyle = p.accent;
  ctx.fill();
}

function drawFirBadge(ctx: CanvasRenderingContext2D, cx: number, cy: number, span: number, cell: number, p: QrPalette) {
  // Badge circle
  const r = span * 0.46;
  rr(ctx, cx - span * 0.52, cy - span * 0.52, span * 1.04, span * 1.04, span * 0.26);
  ctx.fillStyle = p.paper;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = p.paper;
  ctx.fill();
  ctx.lineWidth = Math.max(1, cell * 0.32);
  ctx.strokeStyle = p.ink;
  ctx.stroke();

  // Tiny geometric fir: three stepped tiers, a trunk and a gold diamond
  const h = span * 0.58;
  const baseY = cy + h * 0.4;
  const topY = cy - h * 0.44;
  ctx.fillStyle = p.accent;
  const tier = (yTop: number, yBottom: number, halfW: number) => {
    ctx.beginPath();
    ctx.moveTo(cx, yTop);
    ctx.lineTo(cx + halfW, yBottom);
    ctx.quadraticCurveTo(cx, yBottom - cell * 0.5, cx - halfW, yBottom);
    ctx.closePath();
    ctx.fill();
  };
  const w = span * 0.34;
  tier(topY + h * 0.04, topY + h * 0.36, w * 0.56);
  tier(topY + h * 0.26, topY + h * 0.63, w * 0.82);
  tier(topY + h * 0.5, baseY, w);

  // Trunk
  ctx.fillStyle = p.ink;
  rr(ctx, cx - span * 0.045, baseY - cell * 0.1, span * 0.09, h * 0.22, span * 0.025);
  ctx.fill();

  // Gold diamond star
  const starY = topY - h * 0.12;
  const sr = span * 0.1;
  ctx.beginPath();
  ctx.moveTo(cx, starY - sr);
  ctx.lineTo(cx + sr * 0.75, starY);
  ctx.lineTo(cx, starY + sr);
  ctx.lineTo(cx - sr * 0.75, starY);
  ctx.closePath();
  ctx.fillStyle = p.gold;
  ctx.fill();
}

/**
 * Draw a bespoke but scannable QR code: rounded ink modules, pine-green
 * finder cores, generous quiet zone and a centered fir badge. Error
 * correction H leaves plenty of room for the badge.
 */
export function drawStyledQr(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  size: number,
  palette: Partial<QrPalette> = {},
) {
  const p = { ...QR_PAPER, ...palette };
  const qr = QRCode.create(text, { errorCorrectionLevel: 'H' });
  const matrix = qr.modules as unknown as { size: number; data: Uint8Array };
  const n = matrix.size;
  const quiet = 4;
  const cell = size / (n + quiet * 2);
  const ox = x + quiet * cell;
  const oy = y + quiet * cell;

  ctx.save();
  ctx.fillStyle = p.paper;
  ctx.fillRect(x, y, size, size);

  // Reserve an odd-sized square in the middle for the badge, plus one quiet
  // module of breathing room around it.
  let badgeCells = Math.max(5, Math.round(n * 0.2));
  if (badgeCells % 2 === 0) badgeCells -= 1;
  const badgeStart = Math.floor((n - badgeCells) / 2);

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= n - 7) || (r >= n - 7 && c < 7);
  const inBadge = (r: number, c: number) =>
    r >= badgeStart - 1 && r < badgeStart + badgeCells + 1 && c >= badgeStart - 1 && c < badgeStart + badgeCells + 1;

  // Rounded data modules
  ctx.fillStyle = p.ink;
  const inset = cell * 0.055;
  const modSize = cell - inset * 2;
  const modRadius = cell * 0.28;
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (!matrix.data[r * n + c]) continue;
      if (isFinder(r, c) || inBadge(r, c)) continue;
      rr(ctx, ox + c * cell + inset, oy + r * cell + inset, modSize, modSize, modRadius);
      ctx.fill();
    }
  }

  // Custom rounded finder "eyes"
  drawFinder(ctx, ox, oy, cell, p);
  drawFinder(ctx, ox + (n - 7) * cell, oy, cell, p);
  drawFinder(ctx, ox, oy + (n - 7) * cell, cell, p);

  // Centre fir badge
  const badgeCX = ox + (badgeStart + badgeCells / 2) * cell;
  const badgeCY = oy + (badgeStart + badgeCells / 2) * cell;
  drawFirBadge(ctx, badgeCX, badgeCY, badgeCells * cell + cell * 0.6, cell, p);
  ctx.restore();
}

/** Rasterize the custom QR to a PNG data URL for previews. */
export function styledQrDataUrl(text: string, pixelSize = 640, palette: Partial<QrPalette> = {}): string {
  const c = document.createElement('canvas');
  c.width = pixelSize;
  c.height = pixelSize;
  const ctx = c.getContext('2d')!;
  drawStyledQr(ctx, text, 0, 0, pixelSize, palette);
  return c.toDataURL('image/png');
}
