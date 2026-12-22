import type { Transition } from 'framer-motion';

/** Apple-like deceleration: quick response, long soft landing. */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const EASE_SPRING: [number, number, number, number] = [0.34, 1.56, 0.64, 1];

export const DUR = {
  micro: 0.16,
  quick: 0.24,
  base: 0.42,
  slow: 0.68,
  cinematic: 1.1,
};

export const springPanel: Transition = { type: 'spring', stiffness: 320, damping: 34, mass: 0.9 };
export const springSoft: Transition = { type: 'spring', stiffness: 190, damping: 26, mass: 0.9 };
export const springPop: Transition = { type: 'spring', stiffness: 420, damping: 22, mass: 0.6 };

export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0 },
};

export const stagger = (delay = 0, each = 0.07) => ({
  hidden: {},
  show: { transition: { delayChildren: delay, staggerChildren: each } },
});

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
