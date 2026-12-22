import { drawStyledQr } from './qrDesign';

const W = 1080;
const H = 1920;

const PAPER = '#f4efe4';
const PAPER_2 = '#e9e1d2';
const INK = '#1b1b23';
const INK_2 = '#34343f';
const MUTED = '#706a5f';
const RULE = '#c9bfae';
const RULE_2 = '#9b917f';
const ACCENT = '#2f7455';
const GOLD = '#c39a4f';
const DISPLAY = '"Be Vietnam Pro", "Segoe UI", ui-sans-serif, Arial, sans-serif';
const HEADING = '"Red Hat Display Variable", "Red Hat Display", ui-sans-serif, Arial, sans-serif';
const BODY = '"Be Vietnam Pro", "Segoe UI", Georgia, sans-serif';
const HAND = '"Edu VIC WA NT Hand Variable", "Edu VIC WA NT Hand", "Segoe Print", cursive';

async function ensureCardFonts() {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.all([
      document.fonts.load('800 64px "Red Hat Display Variable"'),
      document.fonts.load('700 22px "Be Vietnam Pro"'),
      document.fonts.load('600 22px "Be Vietnam Pro"'),
      document.fonts.load('500 22px "Be Vietnam Pro"'),
      document.fonts.load('400 31px "Be Vietnam Pro"'),
      document.fonts.load('600 40px "Edu VIC WA NT Hand Variable"'),
    ]);
  } catch {
    // The canvas falls back to Segoe UI / Georgia if a face cannot load.
  }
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

function drawMasthead(ctx: CanvasRenderingContext2D, width: number, top = 68) {
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  ctx.font = `800 54px ${HEADING}`;
  ctx.fillText('BeeWishes', 76, top + 44);
  ctx.textAlign = 'right';
  ctx.fillStyle = MUTED;
  ctx.font = `500 22px ${DISPLAY}`;
  ctx.fillText('beewishes.app', width - 76, top + 42);
  rule(ctx, 76, top + 74, width - 76, 4, INK);
}

export async function generateStoryCard(opts: {
  treeName: string;
  link: string;
  daysLabel: string;
  title: string;
  subtitle: string;
  cta: string;
  snapshot?: string | null;
}): Promise<{ dataUrl: string; blob: Blob; filename: string }> {
  await ensureCardFonts();
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  drawMasthead(ctx, W, 64);

  // Small print line with the tree name and countdown
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  ctx.font = `500 23px ${DISPLAY}`;
  ctx.fillText(opts.daysLabel, 76, 214);
  ctx.textAlign = 'right';
  ctx.fillText(`${opts.treeName}'s tree`, W - 76, 214);

  // Tree still-life inside an ink-outlined plate
  const frameX = 76;
  const frameY = 250;
  const frameW = W - 152;
  const frameH = 780;
  try {
    if (opts.snapshot) {
      const img = await loadImage(opts.snapshot);
      ctx.save();
      ctx.beginPath();
      ctx.rect(frameX, frameY, frameW, frameH);
      ctx.clip();
      ctx.fillStyle = PAPER_2;
      ctx.fillRect(frameX, frameY, frameW, frameH);
      const srcW = img.width;
      const srcH = img.height;
      const targetAspect = frameW / frameH;
      let sw = srcW;
      let sh = srcW / targetAspect;
      if (sh > srcH) {
        sh = srcH;
        sw = srcH * targetAspect;
      }
      const sx = (srcW - sw) / 2;
      const sy = Math.max(0, (srcH - sh) * 0.45);
      ctx.drawImage(img, sx, sy, sw, sh, frameX, frameY, frameW, frameH);
      ctx.restore();
    }
  } catch {
    ctx.fillStyle = PAPER_2;
    ctx.fillRect(frameX, frameY, frameW, frameH);
  }
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(frameX + 1, frameY + 1, frameW - 2, frameH - 2);

  // Cover line
  ctx.textAlign = 'left';
  ctx.fillStyle = INK;
  const lines = opts.title.split('\n');
  let ty = 1166;
  ctx.font = `800 84px ${HEADING}`;
  for (const line of lines) {
    ctx.fillText(line, 76, ty);
    ty += 82;
  }
  ctx.fillStyle = INK_2;
  ctx.font = `400 31px ${BODY}`;
  ctx.fillText(opts.subtitle, 76, ty + 14);

  rule(ctx, 76, 1376, W - 76, 4, INK);

  // QR panel, square corners, ink outline, custom branded code
  const panelX = 76;
  const panelY = 1418;
  const panelSize = 330;
  ctx.fillStyle = PAPER;
  ctx.fillRect(panelX, panelY, panelSize, panelSize);
  drawStyledQr(ctx, opts.link, panelX + 14, panelY + 14, panelSize - 28, {
    paper: PAPER,
    ink: INK,
    accent: ACCENT,
    gold: GOLD,
  });
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(panelX + 1, panelY + 1, panelSize - 2, panelSize - 2);

  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT;
  ctx.font = `600 22px ${DISPLAY}`;
  ctx.fillText(opts.cta, panelX + panelSize + 42, panelY + 92);
  ctx.fillStyle = INK;
  ctx.font = `800 44px ${HEADING}`;
  ctx.fillText('Scan to leave', panelX + panelSize + 42, panelY + 158);
  ctx.fillText('a gift', panelX + panelSize + 42, panelY + 208);
  ctx.fillStyle = MUTED;
  ctx.font = `400 22px ${BODY}`;
  const prettyLink = opts.link.replace(/^https?:\/\//, '');
  ctx.fillText(prettyLink.length > 30 ? `${prettyLink.slice(0, 29)}…` : prettyLink, panelX + panelSize + 42, panelY + 272);

  rule(ctx, 76, 1818, W - 76, 2, RULE_2);
  ctx.fillStyle = MUTED;
  ctx.font = `500 21px ${DISPLAY}`;
  ctx.fillText('BeeWishes, a tree your friends fill with gifts', 76, 1862);

  const blob = await new Promise<Blob>((resolve, reject) => {
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('toBlob failed'))), 'image/jpeg', 0.93);
  });
  return { dataUrl: c.toDataURL('image/jpeg', 0.93), blob, filename: 'beewishes-story.jpg' };
}

/** Printable square-ish QR card, matching the story card's editorial system. */
export async function generateQrCard(opts: {
  link: string;
  kicker: string;
  title: string;
  subtitle: string;
  footnote: string;
}): Promise<{ dataUrl: string; blob: Blob; filename: string }> {
  await ensureCardFonts();
  const w = 1080;
  const h = 1350;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d')!;

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  drawMasthead(ctx, w, 56);

  ctx.textAlign = 'left';
  ctx.fillStyle = ACCENT;
  ctx.font = `600 24px ${DISPLAY}`;
  ctx.fillText(opts.kicker, 76, 216);

  ctx.fillStyle = INK;
  ctx.font = `800 74px ${HEADING}`;
  const lines = opts.title.split('\n');
  let ty = 310;
  for (const line of lines) {
    ctx.fillText(line, 76, ty);
    ty += 74;
  }
  ctx.fillStyle = INK_2;
  ctx.font = `400 29px ${BODY}`;
  ctx.fillText(opts.subtitle, 76, ty + 4);

  // Large custom QR in a hairline print frame
  const qx = 220;
  const qy = 526;
  const qs = 640;
  ctx.strokeStyle = RULE;
  ctx.lineWidth = 2;
  ctx.strokeRect(qx - 18, qy - 18, qs + 36, qs + 36);
  drawStyledQr(ctx, opts.link, qx, qy, qs, {
    paper: PAPER,
    ink: INK,
    accent: ACCENT,
    gold: GOLD,
  });

  rule(ctx, 76, 1246, w - 76, 2, RULE_2);
  ctx.fillStyle = MUTED;
  ctx.font = `500 22px ${DISPLAY}`;
  ctx.fillText(opts.footnote, 76, 1296);
  ctx.textAlign = 'right';
  ctx.fillText('beewishes.app', w - 76, 1296);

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
  ctx.fillText(opts.fromName ? `From ${opts.fromName}'s tree` : 'From BeeWishes', 76, 1090);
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
