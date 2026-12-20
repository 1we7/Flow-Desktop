// First: clears a reset profile's web storage before anything reads it.
import "./lib/profiles/bootReset";
import { initAppLanguage } from "./lib/i18n/index";
import { installGlobalErrorHandlers } from "./lib/diagnostics";
import { IS_IOS_RUNTIME } from "./lib/platform";

installGlobalErrorHandlers();

if (IS_IOS_RUNTIME && typeof document !== "undefined") {
  // Prevent WebKit pinch-zoom gestures on the app UI while leaving scrolling intact.
  const blockGesture = (event: Event) => event.preventDefault();
  document.addEventListener("gesturestart", blockGesture, { passive: false });
  document.addEventListener("gesturechange", blockGesture, { passive: false });
  document.addEventListener("gestureend", blockGesture, { passive: false });
}

// Some modules read strings as they load, so the language has to be in place before the app is imported.
void initAppLanguage().finally(() => import("./bootstrap"));
