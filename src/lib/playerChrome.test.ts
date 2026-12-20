import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canAutoHidePlayerChrome,
  controlsHideDelayMs,
  IOS_CONTROLS_HIDE_DELAY_MS,
  PLAYER_CHROME_HIDE_DELAY_MS,
  shouldHideControlsOnPointerLeave,
  shouldPinPlayerChrome,
  type PlayerChromeConditions,
} from "./playerChrome";

afterEach(() => {
  vi.restoreAllMocks();
});

const playing: PlayerChromeConditions = {
  isPlaying: true,
  settingsOpen: false,
  isScrubbing: false,
  isLoading: false,
  hasError: false,
};

const canHide = (overrides: Partial<PlayerChromeConditions> = {}) =>
  canAutoHidePlayerChrome({ ...playing, ...overrides });

describe("canAutoHidePlayerChrome", () => {
  it("allows hiding during uninterrupted playback", () => {
    expect(canHide()).toBe(true);
  });

  it("keeps the chrome up whenever playback is interrupted", () => {
    expect(canHide({ isPlaying: false })).toBe(false);
    expect(canHide({ settingsOpen: true })).toBe(false);
    expect(canHide({ isScrubbing: true })).toBe(false);
    expect(canHide({ isLoading: true })).toBe(false);
    expect(canHide({ hasError: true })).toBe(false);
  });
});

describe("shouldPinPlayerChrome", () => {
  const root = document.createElement("div");
  const control = document.createElement("button");
  root.appendChild(control);
  const outside = document.createElement("button");

  it("pins the chrome for keyboard focus on a control", () => {
    vi.spyOn(control, "matches").mockReturnValue(true);
    expect(shouldPinPlayerChrome(root, control)).toBe(true);
  });

  it("ignores focus that merely followed a click", () => {
    // Clicking play focuses the button too; pinning on that would leave the
    // control bar up for the rest of the video.
    vi.spyOn(control, "matches").mockReturnValue(false);
    expect(shouldPinPlayerChrome(root, control)).toBe(false);
  });

  it("does not count the player root itself as a control", () => {
    expect(shouldPinPlayerChrome(root, root)).toBe(false);
  });

  it("ignores focus that left the player", () => {
    expect(shouldPinPlayerChrome(root, outside)).toBe(false);
    expect(shouldPinPlayerChrome(root, null)).toBe(false);
  });
});

describe("controlsHideDelayMs", () => {
  it("maps each choice to its delay", () => {
    expect(controlsHideDelayMs("quick")).toBe(1000);
    expect(controlsHideDelayMs("standard")).toBe(PLAYER_CHROME_HIDE_DELAY_MS);
    expect(controlsHideDelayMs("relaxed")).toBe(4000);
  });

  it("keeps today's delay when nothing or something unknown is stored", () => {
    expect(controlsHideDelayMs(undefined)).toBe(PLAYER_CHROME_HIDE_DELAY_MS);
    expect(controlsHideDelayMs("instant")).toBe(PLAYER_CHROME_HIDE_DELAY_MS);
  });

  it("gives iOS five idle seconds with the default setting", () => {
    expect(controlsHideDelayMs(undefined, true)).toBe(IOS_CONTROLS_HIDE_DELAY_MS);
    expect(controlsHideDelayMs("standard", true)).toBe(IOS_CONTROLS_HIDE_DELAY_MS);
    expect(controlsHideDelayMs("quick", true)).toBe(1000);
    expect(controlsHideDelayMs("relaxed", true)).toBe(4000);
  });
});

describe("shouldHideControlsOnPointerLeave", () => {
  it("hides for a mouse leaving the player", () => {
    expect(shouldHideControlsOnPointerLeave({
      pointerType: "mouse", isIos: false, menuOpen: false, scrubbing: false,
    })).toBe(true);
  });

  it("ignores the pointerleave WebKit fires when a touch ends", () => {
    expect(shouldHideControlsOnPointerLeave({
      pointerType: "touch", isIos: false, menuOpen: false, scrubbing: false,
    })).toBe(false);
    expect(shouldHideControlsOnPointerLeave({
      pointerType: "touch", isIos: true, menuOpen: false, scrubbing: false,
    })).toBe(false);
    expect(shouldHideControlsOnPointerLeave({
      pointerType: "mouse", isIos: true, menuOpen: false, scrubbing: false,
    })).toBe(false);
  });

  it("never hides beneath an open menu or during a scrub", () => {
    expect(shouldHideControlsOnPointerLeave({
      pointerType: "mouse", isIos: false, menuOpen: true, scrubbing: false,
    })).toBe(false);
    expect(shouldHideControlsOnPointerLeave({
      pointerType: "mouse", isIos: false, menuOpen: false, scrubbing: true,
    })).toBe(false);
    expect(shouldHideControlsOnPointerLeave({
      pointerType: "mouse", isIos: true, menuOpen: true, scrubbing: false,
    })).toBe(false);
  });
});
