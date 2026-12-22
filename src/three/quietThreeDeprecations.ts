/**
 * three r183+ deprecated `THREE.Clock` in favour of `THREE.Timer`, but
 * @react-three/fiber 9.8.2 (the latest stable release) still creates
 * `new THREE.Clock()` internally for its frame clock (`state.clock`), so every
 * `<Canvas>` logs a deprecation notice that cannot be fixed from app code.
 *
 * Filter only that exact upstream notice; every other console warning keeps
 * passing through unchanged.
 */
const CLOCK_NOTICE = 'THREE.Clock: This module has been deprecated. Please use THREE.Timer instead.';

let installed = false;

export function quietThreeDeprecations() {
  if (installed || typeof console === 'undefined') return;
  installed = true;
  const original = console.warn;
  console.warn = (...args: unknown[]) => {
    if (typeof args[0] === 'string' && args[0].startsWith(CLOCK_NOTICE)) return;
    original.apply(console, args);
  };
}
