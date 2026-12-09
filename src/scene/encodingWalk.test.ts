import { describe, expect, it } from "vitest";
import { EncodingWalk } from "./encodingWalk";

describe("EncodingWalk", () => {
  it("does not show an object until the current locus is activated", () => {
    const walk = new EncodingWalk(12);
    expect(walk.start()).toBe("arm");
    expect(walk.phase).toBe("awaiting-activate");
    expect(walk.index).toBe(0);
    expect(walk.tick(1_000)).toBe("wait");
    expect(walk.activate(1_000, 10_000)).toBe(true);
    expect(walk.phase).toBe("showing");
    expect(walk.tick(5_000)).toBe("wait");
    expect(walk.tick(11_000)).toBe("arm");
    expect(walk.index).toBe(1);
    expect(walk.phase).toBe("awaiting-activate");
  });

  it("keeps the same per-object duration for every locus", () => {
    const walk = new EncodingWalk(2);
    walk.start();
    walk.activate(0, 1_200);
    expect(walk.tick(1_199)).toBe("wait");
    expect(walk.tick(1_200)).toBe("arm");
    walk.activate(1_200, 1_200);
    expect(walk.tick(2_399)).toBe("wait");
    expect(walk.tick(2_400)).toBe("done");
    expect(walk.phase).toBe("done");
  });

  it("ignores activate while an object is already showing", () => {
    const walk = new EncodingWalk(12);
    walk.start();
    expect(walk.activate(0, 10_000)).toBe(true);
    expect(walk.activate(100, 10_000)).toBe(false);
    expect(walk.index).toBe(0);
  });
});
