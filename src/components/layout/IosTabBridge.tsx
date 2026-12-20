import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { IS_IOS_RUNTIME } from "../../lib/platform";
import { releaseBottomSpace, reserveBottomSpace, setNativeBarInset } from "../../lib/bottomChrome";

/**
 * iOS draws the bottom tab bar natively (Liquid Glass, ios/FlowTabBar.swift). This component only
 * connects it to the router: taps navigate, route changes move the highlight, full-screen pages
 * hide it, and its height is reserved so pages scroll clear of it.
 *
 * Order matches the tabs in FlowTabBar.swift.
 */
const TAB_ROUTES = ["/", "/subscriptions", "/library"] as const;

const LIBRARY_PREFIXES = [
  "/library",
  "/history",
  "/playlists",
  "/playlist/",
  "/watch-later",
  "/saved-shorts",
  "/liked",
  "/notes",
  "/downloads",
  "/local-media",
  "/settings",
  "/sync",
  "/recap",
];

/** Which tab a path belongs to, or -1 for pages that keep whatever tab is highlighted. */
export function tabForPath(pathname: string): number {
  if (pathname === "/" || pathname === "/feed") return 0;
  if (pathname.startsWith("/subscriptions")) return 1;
  if (LIBRARY_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return 2;
  return -1;
}

/** Pages that use the whole screen. */
export function hidesTabBar(pathname: string): boolean {
  return pathname.startsWith("/watch/") || pathname === "/onboarding";
}

// Until Swift reports the real height: 49 pt bar plus the home indicator.
const FALLBACK_HEIGHT = 83;

export function IosTabBridge() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const height = useRef(FALLBACK_HEIGHT);
  const hidden = hidesTabBar(pathname);
  const key = useRef(Symbol("ios-tab-bar"));
  const hiddenRef = useRef(hidden);

  useEffect(() => {
    hiddenRef.current = hidden;
  }, [hidden]);

  // Taps and height reports from Swift.
  useEffect(() => {
    if (!IS_IOS_RUNTIME) return;
    const subscriptions = [
      listen<number>("flow:ios-tab", (event) => {
        const route = TAB_ROUTES[event.payload];
        if (route) navigate(route);
      }),
      listen<number>("flow:ios-tabbar-height", (event) => {
        // 0 means "hidden" or "not laid out yet": keep the last real height for when it comes back.
        if (event.payload <= 0) return;
        height.current = event.payload;
        if (!hiddenRef.current) {
          reserveBottomSpace(key.current, Math.round(event.payload));
          setNativeBarInset(event.payload);
        }
      }),
    ];
    return () => {
      for (const subscription of subscriptions) void subscription.then((unlisten) => unlisten());
    };
  }, [navigate]);

  // Highlight follows the route.
  useEffect(() => {
    if (!IS_IOS_RUNTIME) return;
    const index = tabForPath(pathname);
    if (index >= 0) void invoke("ios_tabbar_select", { index }).catch(() => undefined);
  }, [pathname]);

  // Hide on full-screen pages, and give the pages their room back.
  useEffect(() => {
    if (!IS_IOS_RUNTIME) return;
    void invoke("ios_tabbar_hidden", { hidden }).catch(() => undefined);
    const barKey = key.current;
    const root = document.documentElement;
    root.classList.toggle("ios-tabbar-hidden", hidden);
    if (hidden) {
      releaseBottomSpace(barKey);
      setNativeBarInset(0);
    } else {
      reserveBottomSpace(barKey, Math.round(height.current));
      setNativeBarInset(height.current);
    }
    return () => {
      releaseBottomSpace(barKey);
      setNativeBarInset(0);
      root.classList.remove("ios-tabbar-hidden");
    };
  }, [hidden]);

  return null;
}
