import { Analytics, type BeforeSendEvent } from "@vercel/analytics/react";
import { useLocation } from "react-router";
import { usePublicVisitor } from "./admin-context";

export function optedOut() {
  return navigator.doNotTrack === "1" ||
    (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
}

function isAdminPath(path: string) {
  return /^\/admin(?:\/|$)/i.test(path);
}

export function usePublicPage(path: string) {
  const { pathname } = useLocation();
  const publicVisitor = usePublicVisitor();
  return publicVisitor && path === pathname && !isAdminPath(path) && !optedOut();
}

function beforeSend(event: BeforeSendEvent) {
  if (event.type !== "pageview" || optedOut()) return null;
  const url = new URL(event.url, location.origin);
  if (url.origin !== location.origin || isAdminPath(url.pathname)) return null;
  return { ...event, url: url.origin + url.pathname };
}

export function WebAnalytics({ path }: { path: string }) {
  if (!usePublicPage(path)) return null;
  // An explicit route disables automatic history tracking. Only loaded public
  // pages count, never a fragment change or a form revalidation.
  return <Analytics route={path} path={path} beforeSend={beforeSend} />;
}
