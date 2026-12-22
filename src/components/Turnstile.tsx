import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';

export type TurnstileStatus = 'loading' | 'ready' | 'verified' | 'expired' | 'error';

interface TurnstileApi {
  render: (
    container: HTMLElement,
    options: {
      sitekey: string;
      action?: string;
      theme?: 'light' | 'dark' | 'auto';
      size?: 'normal' | 'compact' | 'flexible';
      appearance?: 'always' | 'execute' | 'interaction-only';
      retry?: 'auto' | 'never';
      'refresh-expired'?: 'auto' | 'manual' | 'never';
      callback?: (token: string) => void;
      'expired-callback'?: () => void;
      'error-callback'?: () => void;
      'timeout-callback'?: () => void;
      'unsupported-callback'?: () => void;
    },
  ) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId?: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<void> | null = null;

function loadTurnstileScript(): Promise<void> {
  if (typeof window === 'undefined') return Promise.reject(new Error('no_window'));
  if (window.turnstile?.render) return Promise.resolve();
  if (scriptPromise) return scriptPromise;
  scriptPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-beewishes-turnstile]');
    if (existing) {
      const done = () => {
        if (window.turnstile?.render) resolve();
        else reject(new Error('turnstile_missing'));
      };
      if (window.turnstile?.render) resolve();
      else {
        existing.addEventListener('load', done, { once: true });
        existing.addEventListener('error', () => reject(new Error('turnstile_script')), { once: true });
      }
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.dataset.beewishesTurnstile = '1';
    script.addEventListener('load', () => resolve(), { once: true });
    script.addEventListener(
      'error',
      () => {
        scriptPromise = null;
        script.remove();
        reject(new Error('turnstile_script'));
      },
      { once: true },
    );
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export interface TurnstileHandle {
  reset: () => void;
}

interface TurnstileWidgetProps {
  siteKey: string;
  action: string;
  onToken: (token: string | null) => void;
  onStatus?: (status: TurnstileStatus) => void;
}

/**
 * Cloudflare Turnstile widget using explicit rendering. The script is only loaded
 * when a site key is configured, so local development without keys stays quiet.
 */
export const TurnstileWidget = forwardRef<TurnstileHandle, TurnstileWidgetProps>(function TurnstileWidget(
  { siteKey, action, onToken, onStatus },
  ref,
) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const onTokenRef = useRef(onToken);
  const onStatusRef = useRef(onStatus);
  const [status, setStatus] = useState<TurnstileStatus>('loading');
  onTokenRef.current = onToken;
  onStatusRef.current = onStatus;

  function updateStatus(next: TurnstileStatus) {
    setStatus(next);
    onStatusRef.current?.(next);
  }

  useImperativeHandle(
    ref,
    () => ({
      reset() {
        onTokenRef.current(null);
        const api = window.turnstile;
        if (api && widgetIdRef.current !== null) {
          try {
            api.reset(widgetIdRef.current);
            updateStatus('ready');
          } catch {
            /* widget may already be gone */
          }
        }
      },
    }),
    [],
  );

  useEffect(() => {
    if (!siteKey) return;
    let cancelled = false;
    onTokenRef.current(null);
    updateStatus('loading');
    loadTurnstileScript()
      .then(() => {
        if (cancelled || !containerRef.current || !window.turnstile) return;
        try {
          // The standard widget needs ~300px; very narrow phones get the compact one.
          const availableWidth = containerRef.current.getBoundingClientRect().width;
          widgetIdRef.current = window.turnstile.render(containerRef.current, {
            sitekey: siteKey,
            action,
            theme: 'light',
            size: availableWidth > 0 && availableWidth < 300 ? 'compact' : 'flexible',
            appearance: 'always',
            retry: 'auto',
            'refresh-expired': 'auto',
            callback: (token) => {
              if (cancelled) return;
              onTokenRef.current(token);
              updateStatus('verified');
            },
            'expired-callback': () => {
              if (cancelled) return;
              onTokenRef.current(null);
              updateStatus('expired');
            },
            'error-callback': () => {
              if (cancelled) return;
              onTokenRef.current(null);
              updateStatus('error');
            },
            'timeout-callback': () => {
              if (cancelled) return;
              onTokenRef.current(null);
              updateStatus('expired');
            },
            'unsupported-callback': () => {
              if (cancelled) return;
              onTokenRef.current(null);
              updateStatus('error');
            },
          });
          updateStatus('ready');
        } catch {
          if (!cancelled) {
            onTokenRef.current(null);
            updateStatus('error');
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          onTokenRef.current(null);
          updateStatus('error');
        }
      });

    return () => {
      cancelled = true;
      const api = window.turnstile;
      if (api && widgetIdRef.current !== null) {
        try {
          api.remove(widgetIdRef.current);
        } catch {
          /* ignore */
        }
      }
      widgetIdRef.current = null;
    };
  }, [siteKey, action]);

  return (
    <div className="turnstile-wrap" data-status={status}>
      <div ref={containerRef} className="turnstile-widget" />
    </div>
  );
});
