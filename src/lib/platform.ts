import { platform } from "@tauri-apps/plugin-os";

// Linux renders through WebKitGTK: media decodes via GStreamer, and on machines
// that needed a startup workaround tier the UI composites on the CPU (see
// src-tauri/src/linux_startup.rs). Canvas readbacks of video frames and
// playbackRate changes are disproportionately expensive there, so several
// player/card behaviors gate on this. WebView2 (Windows) and WKWebView (macOS)
// are unaffected.
export const IS_LINUX_RUNTIME =
  typeof navigator !== "undefined" &&
  /Linux/i.test(navigator.userAgent) &&
  !/Android/i.test(navigator.userAgent);
/**
 * Classes that move or scale something under the pointer. WebKitGTK lifts what a transform
 * animates into a layer of its own while it runs, which costs frames and can blink, so on Linux
 * the element stays where it is.
 */
export const hoverMotion = (classes: string): string => (IS_LINUX_RUNTIME ? "" : classes);
export const IS_WINDOWS_RUNTIME = typeof navigator !== "undefined" && /Windows/i.test(navigator.userAgent);
export const IS_MACOS_RUNTIME = (() => {
  try {
    return platform() === "macos";
  } catch {
    return false;
  }
})();

export const IS_IOS_RUNTIME = (() => {
  try {
    if (platform() === "ios") return true;
  } catch {
    // Not running under Tauri (tests, browser): fall through to the user agent.
  }
  return typeof navigator !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent);
})();

// Lets the stylesheet reserve the notch / Dynamic Island strip (App.css, `.ios-runtime`).
if (IS_IOS_RUNTIME && typeof document !== "undefined") {
  document.documentElement.classList.add("ios-runtime");
}

// Native macOS chrome sits outside the webview's content area; iOS has no window chrome at all.
export const APP_TITLEBAR_HEIGHT = IS_MACOS_RUNTIME || IS_IOS_RUNTIME ? 0 : 32;
