import { describe, expect, it } from "vitest";
import { XrStartGate } from "./xrGate";

function renderer(presenting: boolean) {
  return { xr: { isPresenting: presenting } } as import("three").WebGLRenderer;
}

describe("XrStartGate", () => {
  it("does not become ready on session start alone", () => {
    const g = new XrStartGate(3);
    g.onSessionStart();
    expect(g.phase).toBe("session-started");
    expect(g.confirmReady()).toBe(false);
    expect(g.isReady).toBe(false);
  });

  it("requires presenting frames before Ready", () => {
    const g = new XrStartGate(3);
    g.onSessionStart();
    g.onFrame(renderer(false));
    expect(g.phase).toBe("session-started");
    g.onFrame(renderer(true));
    g.onFrame(renderer(true));
    expect(g.confirmReady()).toBe(false);
    g.onFrame(renderer(true));
    expect(g.canPromptReady).toBe(true);
    expect(g.confirmReady()).toBe(true);
    expect(g.isReady).toBe(true);
    expect(g.userReadyAt).toBeTruthy();
  });
});
