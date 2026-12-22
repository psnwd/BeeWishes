import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';

export interface AppLocation {
  pathname: string;
  search: string;
  hash: string;
  state: unknown;
}

interface NavigateOptions {
  replace?: boolean;
  state?: unknown;
}

interface RouterValue {
  location: AppLocation;
  navigate: (to: string | number, opts?: NavigateOptions) => void;
}

const RouterContext = createContext<RouterValue | null>(null);

function normalizePath(pathname: string): string {
  if (!pathname || pathname === '/') return '/';
  const trimmed = pathname.replace(/\/+$/, '');
  return trimmed || '/';
}

function readLocation(): AppLocation {
  const l = window.location;
  return {
    pathname: normalizePath(l.pathname),
    search: l.search,
    hash: l.hash,
    state: window.history.state ?? null,
  };
}

/** Tiny History API router — enough for the four routes in this app. */
export function RouterProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<AppLocation>(() => readLocation());

  useEffect(() => {
    const onPop = () => setLocation(readLocation());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // Let the i18n provider (which sits above the router) react to route changes.
  useEffect(() => {
    window.dispatchEvent(new Event('beewishes:location'));
  }, [location]);

  const navigate = useCallback((to: string | number, opts?: NavigateOptions) => {
    if (typeof to === 'number') {
      window.history.go(to);
      return;
    }
    let url: URL;
    try {
      url = new URL(to, window.location.href);
    } catch {
      return;
    }
    if (url.origin !== window.location.origin) {
      window.location.assign(url.href);
      return;
    }
    const next = normalizePath(url.pathname);
    const href = `${next}${url.search}${url.hash}`;
    const state = opts?.state ?? null;
    if (opts?.replace) window.history.replaceState(state, '', href);
    else window.history.pushState(state, '', href);
    setLocation(readLocation());
  }, []);

  const value = useMemo(() => ({ location, navigate }), [location, navigate]);
  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

function useRouter(): RouterValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('Router hooks must be used inside RouterProvider');
  return ctx;
}

export function useNavigate() {
  return useRouter().navigate;
}

export function useLocation(): AppLocation {
  return useRouter().location;
}

export function useParams(): { id?: string } {
  const { location } = useRouter();
  const match = location.pathname.match(/^\/(?:a|t)\/([^/]+)/);
  if (!match) return {};
  try {
    return { id: decodeURIComponent(match[1]) };
  } catch {
    return { id: match[1] };
  }
}

export function useSearchParams(): [URLSearchParams] {
  const { location } = useRouter();
  return useMemo(() => [new URLSearchParams(location.search)], [location.search]);
}

interface LinkProps extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> {
  to: string;
  children?: ReactNode;
}

export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const navigate = useNavigate();
  const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to);
  };
  return (
    <a href={to} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
