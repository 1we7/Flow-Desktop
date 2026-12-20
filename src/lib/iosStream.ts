import type { StreamInfo, StreamVariant } from "../types/video";
import { filterByPreferredCodec, selectPreferredStreamVariant } from "./settings/playerRuntime";
import { codecRank } from "./codecPreference";

/**
 * iOS WKWebView playback policy.
 *
 * iOS WebKit does not support desktop MSE-based DASH (`dash.js`) reliably and
 * suspends or desynchronizes a separate `<audio>` element paired with a
 * video-only stream. Native `AVPlayer` HLS (`application/vnd.apple.mpegurl`)
 * and muxed progressive MP4 (`hasAudio === true`) both play in a single
 * hardware-accelerated media pipeline with near-instant startup.
 */

export const IOS_SOURCE_SWITCH_TIMEOUT_MS = 8_000;
export const IOS_HARD_RETRY_TIMEOUT_MS = 20_000;

/** Returns true if the video codec is hardware-friendly in iOS WKWebView. */
export function isIosCompatibleCodec(mimeType: string | null | undefined): boolean {
  const mime = (mimeType || "").toLowerCase();
  if (!mime) return true;
  // WebM / VP8 / VP9 / AV1 are not reliably decoded in iOS <video> elements.
  if (mime.includes("webm") || mime.includes("vp8") || mime.includes("vp08") || mime.includes("vp9") || mime.includes("vp09") || mime.includes("av01") || mime.includes("av1")) {
    return false;
  }
  return true;
}

/** Whether the browser/WebView can play HLS natively via `<video src>`. */
export function supportsNativeHls(video?: Pick<HTMLVideoElement, "canPlayType"> | null): boolean {
  if (video && typeof video.canPlayType === "function") {
    return (
      video.canPlayType("application/vnd.apple.mpegurl") !== "" ||
      video.canPlayType("application/x-mpegURL") !== ""
    );
  }
  if (typeof document === "undefined") return false;
  const probe = document.createElement("video");
  return (
    probe.canPlayType("application/vnd.apple.mpegurl") !== "" ||
    probe.canPlayType("application/x-mpegURL") !== ""
  );
}

/** Returns only muxed playable variants (containing both audio and video) suitable for iOS. */
export function getIosMuxedVariants(variants: StreamVariant[]): StreamVariant[] {
  const muxed = variants.filter((v) => v.isPlayable && v.hasAudio);
  const compatible = muxed.filter((v) => isIosCompatibleCodec(v.mimeType));
  return compatible.length > 0 ? compatible : muxed;
}

/**
 * Computes the ordered source modes to try on iOS:
 * 1. `hls` (native AVPlayer adaptive HLS — best quality + instant start)
 * 2. `direct` (muxed progressive MP4 with embedded audio — no dual-element sync)
 */
export function computeIosSourceModes(info: StreamInfo): ("hls" | "direct")[] {
  const modes: ("hls" | "direct")[] = [];
  if (info.hlsManifestUrl) {
    modes.push("hls");
  }
  if (!info.isLive) {
    const hasMuxedDirect = getIosMuxedVariants(info.variants || []).length > 0 || !!info.localUrl;
    if (hasMuxedDirect) {
      modes.push("direct");
    }
  }
  return modes;
}

/**
 * Picks the highest-quality iOS-compatible muxed variant matching the user's preference.
 * Never selects a video-only stream that would require a separate `<audio>` element.
 */
export function pickIosDirectVariant(
  variants: StreamVariant[],
  preferredQuality: string,
  preferredCodec: string,
): StreamVariant | null {
  const muxed = getIosMuxedVariants(variants);
  if (muxed.length === 0) return null;

  const preferred = selectPreferredStreamVariant(muxed, preferredQuality, preferredCodec, false);
  if (preferred) return preferred;

  // For "Auto", pick the highest-resolution H.264/MP4 muxed stream available (typically 720p).
  const byCodec = filterByPreferredCodec(muxed, preferredCodec === "Auto" ? "H.264" : preferredCodec);
  const pool = byCodec.length > 0 ? byCodec : muxed;
  return (
    [...pool].sort(
      (a, b) =>
        (b.height || 0) - (a.height || 0) ||
        codecRank(a.mimeType) - codecRank(b.mimeType) ||
        (b.bitrate || 0) - (a.bitrate || 0),
    )[0] ?? null
  );
}
