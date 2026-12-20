import { describe, expect, it } from "vitest";
import type { StreamInfo, StreamVariant } from "../types/video";
import {
  computeIosSourceModes,
  getIosMuxedVariants,
  isIosCompatibleCodec,
  pickIosDirectVariant,
} from "./iosStream";

function makeVariant(overrides: Partial<StreamVariant>): StreamVariant {
  return {
    id: "v1",
    qualityLabel: "720p",
    height: 720,
    fps: 30,
    bitrate: 1_500_000,
    mimeType: 'video/mp4; codecs="avc1.64001f, mp4a.40.2"',
    hasAudio: true,
    isVideoOnly: false,
    deliveryMethod: "progressive",
    isDefault: false,
    isPlayable: true,
    localUrl: "http://127.0.0.1:9999/stream/v1",
    ...overrides,
  };
}

function makeInfo(overrides: Partial<StreamInfo> = {}): StreamInfo {
  return {
    streamId: "abc123",
    localUrl: "",
    expiresAt: "2099-01-01T00:00:00Z",
    dashManifestUrl: "http://127.0.0.1:9999/proxy/dash",
    hlsManifestUrl: "http://127.0.0.1:9999/proxy/hls",
    isLive: false,
    variants: [],
    audioTracks: [
      {
        id: "a1",
        label: "English",
        languageCode: "en",
        isDefault: true,
        available: true,
        localUrl: "http://127.0.0.1:9999/stream/a1",
      },
    ],
    captions: [],
    ...overrides,
  };
}

describe("iosStream", () => {
  it("filters out VP9/AV1/WebM codecs for iOS direct playback", () => {
    expect(isIosCompatibleCodec('video/mp4; codecs="avc1.64001f, mp4a.40.2"')).toBe(true);
    expect(isIosCompatibleCodec('video/mp4; codecs="hvc1.1.6.L93.B0"')).toBe(true);
    expect(isIosCompatibleCodec('video/webm; codecs="vp9"')).toBe(false);
    expect(isIosCompatibleCodec('video/mp4; codecs="av01.0.04M.08"')).toBe(false);
  });

  it("prioritizes native HLS before muxed direct and skips DASH/SABR on iOS", () => {
    const info = makeInfo({
      variants: [makeVariant({ id: "muxed-720", hasAudio: true })],
      sabr: { available: true, manifestUrl: "http://127.0.0.1:9999/sabr", requiresPoToken: false },
    });
    expect(computeIosSourceModes(info)).toEqual(["hls", "direct"]);
  });

  it("falls back to direct when HLS manifest is absent", () => {
    const info = makeInfo({
      hlsManifestUrl: null,
      variants: [makeVariant({ id: "muxed-360", height: 360, hasAudio: true })],
    });
    expect(computeIosSourceModes(info)).toEqual(["direct"]);
  });

  it("ignores video-only streams when selecting iOS direct variants", () => {
    const videoOnly1080 = makeVariant({
      id: "vo-1080",
      qualityLabel: "1080p",
      height: 1080,
      hasAudio: false,
    });
    const muxed720 = makeVariant({
      id: "muxed-720",
      qualityLabel: "720p",
      height: 720,
      hasAudio: true,
    });
    const muxed360 = makeVariant({
      id: "muxed-360",
      qualityLabel: "360p",
      height: 360,
      hasAudio: true,
    });

    const muxed = getIosMuxedVariants([videoOnly1080, muxed360, muxed720]);
    expect(muxed.map((v) => v.id)).toEqual(["muxed-360", "muxed-720"]);

    const picked = pickIosDirectVariant([videoOnly1080, muxed360, muxed720], "1080p", "H.264");
    expect(picked?.id).toBe("muxed-720");

    const pickedAuto = pickIosDirectVariant([videoOnly1080, muxed360, muxed720], "Auto", "Auto");
    expect(pickedAuto?.id).toBe("muxed-720");
  });
});
