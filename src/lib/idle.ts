type IdleWindow = Window & {
  requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
  cancelIdleCallback?: (id: number) => void;
};

export function scheduleIdle(fn: () => void, timeout = 600): () => void {
  if (typeof window === 'undefined') return () => {};
  const win = window as IdleWindow;
  let idleId: number | undefined;
  let timer: number | undefined;
  if (win.requestIdleCallback) idleId = win.requestIdleCallback(fn, { timeout });
  else timer = window.setTimeout(fn, 16);
  return () => {
    if (idleId !== undefined) win.cancelIdleCallback?.(idleId);
    if (timer !== undefined) window.clearTimeout(timer);
  };
}

/**
 * Run a non-critical task only after the browser has actually painted its first
 * contentful frame, so heavy 3D code can never block or delay the first paint.
 */
export function afterFirstPaint(fn: () => void, delayMs = 180, idleTimeout = 700): () => void {
  if (typeof window === 'undefined') return () => {};
  let cancelled = false;
  let cleanup: () => void = () => {};

  const start = () => {
    if (cancelled) return;
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      cleanup = scheduleIdle(() => {
        if (!cancelled) fn();
      }, idleTimeout);
    }, delayMs);
    cleanup = () => window.clearTimeout(timer);
  };

  const hasPaint = () => {
    try {
      return performance.getEntriesByType('paint').some((e) => e.name === 'first-contentful-paint');
    } catch {
      return false;
    }
  };

  if (typeof PerformanceObserver !== 'undefined' && !hasPaint()) {
    let observer: PerformanceObserver | undefined;
    const fallback = window.setTimeout(start, 1400);
    try {
      observer = new PerformanceObserver((list) => {
        if (list.getEntries().some((e) => e.name === 'first-contentful-paint')) {
          observer?.disconnect();
          window.clearTimeout(fallback);
          start();
        }
      });
      observer.observe({ type: 'paint', buffered: true });
    } catch {
      start();
    }
    return () => {
      cancelled = true;
      observer?.disconnect();
      window.clearTimeout(fallback);
      cleanup();
    };
  }

  if (hasPaint()) {
    start();
  } else {
    const fallback = window.setTimeout(start, 300);
    cleanup = () => window.clearTimeout(fallback);
  }

  return () => {
    cancelled = true;
    cleanup();
  };
}
