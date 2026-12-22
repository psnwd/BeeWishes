import { useEffect, useRef, useState } from 'react';

/** Open overlays, innermost last. Escape closes only the top-most one. */
const escapeStack: symbol[] = [];

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => (typeof window !== 'undefined' ? window.matchMedia(query).matches : false));
  useEffect(() => {
    const mq = window.matchMedia(query);
    const apply = () => setMatches(mq.matches);
    apply();
    mq.addEventListener?.('change', apply);
    return () => mq.removeEventListener?.('change', apply);
  }, [query]);
  return matches;
}

export function useIsDesktop(): boolean {
  // Wide screens, plus phones in landscape where a side panel fits better than a bottom sheet.
  return useMediaQuery('(min-width: 900px), (min-width: 680px) and (max-height: 500px) and (orientation: landscape)');
}

/** Lock page scrolling while an overlay is open. */
export function useScrollLock(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [active]);
}

export function useEscape(active: boolean, onEscape: () => void) {
  const callback = useRef(onEscape);
  callback.current = onEscape;
  useEffect(() => {
    if (!active) return;
    const token = Symbol('overlay');
    escapeStack.push(token);
    const handler = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // A popup opened on top of a panel gets Escape first, so the panel stays open.
      if (escapeStack[escapeStack.length - 1] !== token) return;
      e.stopPropagation();
      callback.current?.();
    };
    window.addEventListener('keydown', handler);
    return () => {
      window.removeEventListener('keydown', handler);
      const index = escapeStack.indexOf(token);
      if (index >= 0) escapeStack.splice(index, 1);
    };
  }, [active]);
}
