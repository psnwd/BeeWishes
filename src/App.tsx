"use client";

import { lazy, Suspense, useEffect, useMemo } from "react";
import { Home } from "./views/Home";
import { RouterProvider, useLocation, useNavigate } from "./lib/router";
import { parseRoute, routeKey } from "./lib/routes";

const TreePage = lazy(() => import("./views/TreePage").then((m) => ({ default: m.TreePage })));
const CodePage = lazy(() => import("./views/CodePage").then((m) => ({ default: m.CodePage })));
const GuidePage = lazy(() => import("./views/GuidePage").then((m) => ({ default: m.GuidePage })));
const NotFound = lazy(() => import("./views/NotFound").then((m) => ({ default: m.NotFound })));

function ScrollReset() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

function AppRoutes() {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const route = useMemo(() => parseRoute(pathname), [pathname]);
  const key = routeKey(route);

  // Legacy or alias URLs (/t/:id, /codigo, /es/code, .) move to their canonical path.
  const redirectTo =
    route.type === "redirect"
      ? route.keepQuery
        ? `${route.to}${search}${hash}`
        : route.to
      : null;

  useEffect(() => {
    if (redirectTo) navigate(redirectTo, { replace: true });
  }, [redirectTo, navigate]);

  if (route.type === "home") return <Home />;

  if (route.type === "pattern") return <Home patternToken={route.token} />;

  if (route.type === "tree") {
    return (
      <Suspense fallback={<div className="route-fallback" aria-hidden />}>
        <TreePage />
      </Suspense>
    );
  }

  if (route.type === "code") {
    return (
      <Suspense fallback={<div className="route-fallback" aria-hidden />}>
        <CodePage key={key} />
      </Suspense>
    );
  }

  if (route.type === "guide") {
    return (
      <Suspense fallback={<div className="route-fallback" aria-hidden />}>
        <GuidePage />
      </Suspense>
    );
  }

  if (route.type === "redirect") return <div className="route-fallback" aria-hidden />;

  return (
    <Suspense fallback={<div className="route-fallback" aria-hidden />}>
      <NotFound />
    </Suspense>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <ScrollReset />
      <AppRoutes />
    </RouterProvider>
  );
}
