/**
 * Single source of truth for the "Lighting the tree" loader artwork.
 *
 * The same geometry feeds:
 *  - the static SVG poster (first paint, before the dotLottie player loads), and
 *  - the dotLottie animation built by scripts/build-loader-lottie.mjs (frame 0
 *    matches the poster exactly, so the hand-off from poster to player is
 *    invisible: the tree simply starts lighting up).
 *
 * Coordinates are in a 220 × 280 viewBox. Keep this file free of non-erasable
 * TypeScript so the Node build script can import it directly.
 */

export const LOADER_SCENE = {
  width: 220,
  height: 280,
  /** 30 fps, 180 frames = a 6 s loop. */
  frameRate: 30,
  duration: 180,
  colors: {
    plinth: '#e3ddd2',
    trunk: '#6a4a2f',
    pine: '#1f3a2e',
    pineAlt: '#27493a',
    gold: '#c99b4e',
    red: '#b53a2f',
    cream: '#f0e7d4',
    light: '#f4c453',
  },
  plinth: { cx: 110, cy: 248, rx: 62, ry: 7 },
  trunk: [
    [103, 220],
    [117, 220],
    [117, 246],
    [103, 246],
  ],
  /** Bottom tier first (largest), top tier last. */
  tiers: [
    {
      points: [
        [110, 120],
        [176, 224],
        [44, 224],
      ],
      pivot: [110, 224],
      fill: 'pine',
    },
    {
      points: [
        [110, 98],
        [162, 186],
        [58, 186],
      ],
      pivot: [110, 186],
      fill: 'pineAlt',
    },
    {
      points: [
        [110, 78],
        [148, 150],
        [72, 150],
      ],
      pivot: [110, 150],
      fill: 'pine',
    },
    {
      points: [
        [110, 60],
        [134, 114],
        [86, 114],
      ],
      pivot: [110, 114],
      fill: 'pineAlt',
    },
    {
      points: [
        [110, 42],
        [124, 78],
        [96, 78],
      ],
      pivot: [110, 78],
      fill: 'pine',
    },
  ],
  star: { cx: 110, cy: 30, outer: 15, inner: 6.4, highlightW: 3.6, highlightH: 6.2 },
  baubles: [
    { x: 72, y: 202, r: 5, fill: 'red' },
    { x: 148, y: 194, r: 4.6, fill: 'gold' },
    { x: 94, y: 174, r: 4.6, fill: 'cream' },
    { x: 134, y: 164, r: 4, fill: 'red' },
    { x: 82, y: 146, r: 4, fill: 'gold' },
    { x: 126, y: 126, r: 4, fill: 'red' },
    { x: 98, y: 110, r: 3.6, fill: 'cream' },
    { x: 118, y: 88, r: 3.4, fill: 'gold' },
  ],
  /** Fairy lights in chase order: bottom → top, zig-zagging left / right. */
  lights: [
    { x: 60, y: 214 },
    { x: 160, y: 210 },
    { x: 112, y: 200 },
    { x: 86, y: 190 },
    { x: 136, y: 186 },
    { x: 78, y: 164 },
    { x: 142, y: 158 },
    { x: 96, y: 138 },
    { x: 128, y: 132 },
    { x: 100, y: 106 },
    { x: 120, y: 100 },
    { x: 108, y: 82 },
  ],
  lightRadius: 2.3,
  /** Opacity of a light / star highlight at rest (frame 0 = the poster). */
  restLightOpacity: 0.16,
  restHighlightOpacity: 0.35,
  /** Frame of the fully lit tableau used for prefers-reduced-motion. */
  litFrame: 92,
} as const;

export type LoaderScene = typeof LOADER_SCENE;
export type LoaderColor = keyof LoaderScene['colors'];

/** 5-point star vertices, clockwise from the top tip. */
export function starPoints(
  cx: number,
  cy: number,
  outer: number,
  inner: number,
): [number, number][] {
  const points: [number, number][] = [];
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = (-90 + i * 36) * (Math.PI / 180);
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  return points;
}

/** Inner cream diamond that sits on the star. */
export function starHighlightPoints(): [number, number][] {
  const { cx, cy, highlightW: w, highlightH: h } = LOADER_SCENE.star;
  return [
    [cx, cy - h],
    [cx + w, cy],
    [cx, cy + h],
    [cx - w, cy],
  ];
}
