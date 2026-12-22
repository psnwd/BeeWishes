import { LOADER_SCENE, starHighlightPoints, starPoints } from '../lib/loaderScene';

/**
 * Static frame 0 of the loader animation: the tree is drawn, the fairy lights
 * are at rest. It paints with the first HTML/CSS response (no JS, no WASM) and
 * matches the dotLottie player's first frame exactly, so the player can fade in
 * over it without a visible swap — the tree simply begins to light up.
 */
export function LoadingTreePoster({ className = '' }: { className?: string }) {
  const s = LOADER_SCENE;
  const c = s.colors;
  const toPoints = (points: ReadonlyArray<ReadonlyArray<number>>) =>
    points.map(([x, y]) => `${x},${y}`).join(' ');

  return (
    <svg
      className={`ltree-poster ${className}`.trim()}
      viewBox={`0 0 ${s.width} ${s.height}`}
      aria-hidden="true"
      focusable="false"
      role="presentation"
    >
      <ellipse cx={s.plinth.cx} cy={s.plinth.cy} rx={s.plinth.rx} ry={s.plinth.ry} fill={c.plinth} />
      <polygon points={toPoints(s.trunk)} fill={c.trunk} />
      {s.tiers.map((tier, i) => (
        <polygon key={i} points={toPoints(tier.points)} fill={c[tier.fill]} />
      ))}
      <polygon points={toPoints(starPoints(s.star.cx, s.star.cy, s.star.outer, s.star.inner))} fill={c.gold} />
      <polygon points={toPoints(starHighlightPoints())} fill={c.cream} opacity={s.restHighlightOpacity} />
      {s.baubles.map((b, i) => (
        <circle key={i} cx={b.x} cy={b.y} r={b.r} fill={c[b.fill]} />
      ))}
      {s.lights.map((l, i) => (
        <circle key={i} cx={l.x} cy={l.y} r={s.lightRadius} fill={c.light} opacity={s.restLightOpacity} />
      ))}
    </svg>
  );
}
