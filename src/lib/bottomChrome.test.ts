import { afterEach, describe, expect, it } from "vitest";
import {
  BOTTOM_INSET_VAR,
  NATIVE_BAR_INSET_VAR,
  releaseBottomSpace,
  reserveBottomSpace,
  restingSpace,
  setNativeBarInset,
} from "./bottomChrome";

const inset = () => document.documentElement.style.getPropertyValue(BOTTOM_INSET_VAR);

describe("bottomChrome", () => {
  const music = Symbol("music");
  const remote = Symbol("remote");

  afterEach(() => {
    releaseBottomSpace(music);
    releaseBottomSpace(remote);
  });

  it("reserves the bar's space plus Android's 16 px gap", () => {
    reserveBottomSpace(music, 88);
    expect(inset()).toBe("104px");
  });

  it("follows the tallest bar and frees the space when the last one goes", () => {
    reserveBottomSpace(music, 88);
    reserveBottomSpace(remote, 96);
    expect(inset()).toBe("112px");
    releaseBottomSpace(remote);
    expect(inset()).toBe("104px");
    releaseBottomSpace(music);
    expect(inset()).toBe("0px");
  });

  it("measures a bar by its layout height and bottom offset", () => {
    const bar = document.createElement("div");
    bar.style.bottom = "24px";
    Object.defineProperty(bar, "offsetHeight", { value: 64 });
    document.body.append(bar);
    expect(restingSpace(bar)).toBe(88);
    bar.remove();
  });
});

describe("native bar inset", () => {
  const read = () => document.documentElement.style.getPropertyValue(NATIVE_BAR_INSET_VAR);

  afterEach(() => setNativeBarInset(0));

  it("is its own variable, so docked bars reading it cannot feed back into --app-bottom-inset", () => {
    const bar = Symbol("bar");
    setNativeBarInset(83);
    expect(read()).toBe("83px");
    expect(document.documentElement.style.getPropertyValue(BOTTOM_INSET_VAR)).not.toBe("83px");
    reserveBottomSpace(bar, 72);
    expect(read()).toBe("83px");
    releaseBottomSpace(bar);
  });

  it("rounds, and never goes negative", () => {
    setNativeBarInset(82.6);
    expect(read()).toBe("83px");
    setNativeBarInset(-5);
    expect(read()).toBe("0px");
  });
});
