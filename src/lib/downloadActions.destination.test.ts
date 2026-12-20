import { describe, expect, it, vi } from "vitest";

import { musicDownloadRequest, videoDownloadRequest } from "./downloadActions";
import { SETTINGS } from "./settings/schema";
import type { VideoSummary } from "../types/video";
import type { SongItem } from "../types/music";

const native = vi.hoisted(() => ({ ios: false }));
vi.mock("./platform", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./platform")>();
  return {
    ...actual,
    get IS_IOS_RUNTIME() {
      return native.ios;
    },
    IS_MACOS_RUNTIME: false,
  };
});

const video = { id: "abc", title: "Clip", channelName: "Channel" } as VideoSummary;
const song = { id: "s1", videoId: "abc", title: "Track", artists: [] } as unknown as SongItem;
const selection = { formatId: "", height: 1080, fps: null, videoCodec: "H.264", container: "mp4" } as const;

describe("download destination", () => {
  it("keeps the configured desktop folder", () => {
    native.ios = false;
    expect(videoDownloadRequest(video, { [SETTINGS.DOWNLOAD_LOCATION]: "/desktop/downloads" }, selection, "1080p").destinationDirectory).toBe(
      "/desktop/downloads",
    );
    expect(musicDownloadRequest(song, { [SETTINGS.MUSIC_DOWNLOAD_LOCATION]: "/desktop/music" }, "AAC").destinationDirectory).toBe(
      "/desktop/music",
    );
  });

  it("never sends stale picker paths on iOS so the backend uses Documents/Flow", () => {
    native.ios = true;
    const values = {
      [SETTINGS.DOWNLOAD_LOCATION]: "/stale/video",
      [SETTINGS.MUSIC_DOWNLOAD_LOCATION]: "/stale/music",
    };
    expect(videoDownloadRequest(video, values, selection, "1080p", { destinationDirectory: "/stale/override" }).destinationDirectory).toBeUndefined();
    expect(musicDownloadRequest(song, values, "AAC", { destinationDirectory: "/stale/override" }).destinationDirectory).toBeUndefined();
  });
});
