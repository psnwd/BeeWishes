// @ts-nocheck
import { Resvg } from '@resvg/resvg-js';

const COLOR_HEX = {
  pino: '#1f3a2e',
  salvia: '#5e7a66',
  tinta: '#22304a',
  lacre: '#743029',
  marfil: '#d9d1bf',
  morado: '#4a3050',
  rosado: '#c08a8f',
  cian: '#3d7a80',
  lavanda: '#9890b8',
  esmeralda: '#23664a',
  nevado: '#cfd6d0',
  champan: '#b39a68',
  hielo: '#7fa2b5',
  carbon: '#262521',
  plata: '#9aa0a4',
};

const OCCASION_LABEL = {
  navidad: 'Christmas',
  cumple: 'Birthday',
  anonuevo: 'New Year',
  aniversario: 'Anniversary',
  porque: 'Just because',
};

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmtDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  try {
    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' });
  } catch {
    return '';
  }
}

/** Editorial paper poster (1200×630 PNG) used as the per-tree Open Graph image. */
export function renderTreeOgPng({ id, ownerName, giftCount = 0, unlockAt, look = {}, occasion = 'navidad', now = Date.now() }) {
  const W = 1200;
  const H = 630;
  const ink = '#1b1b23';
  const ink2 = '#34343f';
  const muted = '#706a5f';
  const paper = '#f4efe4';
  const rule = '#c9bfae';
  const accent = '#2f7455';
  const leaf = COLOR_HEX[look?.color] || COLOR_HEX.pino;
  const unlocked = now >= Date.parse(unlockAt || '');
  const occ = OCCASION_LABEL[occasion] || 'Christmas';
  const dateLabel = fmtDate(unlockAt);
  const giftsLabel = `${giftCount} ${giftCount === 1 ? 'gift' : 'gifts'} waiting`;
  const status = unlocked ? 'Open now' : `Opens ${dateLabel}`;
  const name = String(ownerName || 'A friend').slice(0, 28);

  // A simple lattice fir built from stacked tiers in the chosen foliage colour.
  const tiers = [
    { y: 196, w: 74, h: 88 },
    { y: 262, w: 112, h: 108 },
    { y: 348, w: 152, h: 128 },
    { y: 446, w: 196, h: 150 },
  ];
  const cx = 930;
  const treeTiers = tiers
    .map((t) => `<path d="M${cx} ${t.y} L${cx + t.w} ${t.y + t.h} H${cx - t.w} Z" fill="${leaf}" />`)
    .join('');

  // A few ornaments scattered deterministically on the tiers.
  const dots = [
    [cx - 24, 250, 9, '#b53a2f'],
    [cx + 30, 296, 8, '#d0a258'],
    [cx - 52, 356, 9, '#f0e7d4'],
    [cx + 18, 392, 9, '#b53a2f'],
    [cx + 62, 440, 8, '#d0a258'],
    [cx - 26, 478, 9, '#f0e7d4'],
    [cx - 84, 512, 8, '#b53a2f'],
    [cx + 44, 530, 8, '#d0a258'],
    [cx + 104, 520, 8, '#f0e7d4'],
  ]
    .map(([x, y, r, f]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" />`)
    .join('');
  const star = `<path d="M${cx} 118 l13 28 30 4 -22 22 6 31 -27 -15 -27 15 6 -31 -22 -22 30 -4 z" fill="#c99b4e" />`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <rect width="${W}" height="${H}" fill="${paper}" />
    <rect x="0" y="0" width="${W}" height="7" fill="${ink}" />
    <text x="64" y="92" font-family="Georgia, serif" font-weight="700" font-size="54" fill="${ink}">BeeWishes</text>
    <text x="${W - 64}" y="88" text-anchor="end" font-family="Georgia, serif" font-size="24" fill="${muted}">beewishes.app/a/${esc(id)}</text>
    <rect x="64" y="116" width="${W - 128}" height="3" fill="${ink}" />

    <circle cx="934" cy="576" r="118" fill="#e9e1d2" />
    <ellipse cx="${cx}" cy="580" rx="236" ry="26" fill="#e1d8c7" />
    <rect x="${cx - 10}" y="546" width="20" height="44" fill="#5b3d24" />
    ${treeTiers}
    ${dots}
    ${star}

    <text x="64" y="238" font-family="Georgia, serif" font-size="24" fill="${accent}" font-weight="700">${esc(occ.toUpperCase())}</text>
    <text x="64" y="338" font-family="Arial, Helvetica, sans-serif" font-weight="800" font-size="${name.length > 16 ? 66 : 82}" fill="${ink}">${esc(name)}'s tree</text>
    <text x="64" y="402" font-family="Georgia, serif" font-size="30" fill="${ink2}">${esc(giftsLabel)} · ${esc(status)}</text>
    <rect x="64" y="452" width="440" height="3" fill="${rule}" />
    <text x="64" y="506" font-family="Georgia, serif" font-size="25" fill="${ink2}">A tree your friends fill with gifts.</text>
    <text x="64" y="548" font-family="Georgia, serif" font-size="22" fill="${muted}">Leave a gift. It opens on ${esc(dateLabel || 'the day')}.</text>
  </svg>`;

  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: W },
    font: { loadSystemFonts: true, defaultFontFamily: 'Georgia' },
  });
  return resvg.render().asPng();
}

