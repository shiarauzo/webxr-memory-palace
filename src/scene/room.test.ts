/**
 * @vitest-environment jsdom
 */
import { describe, expect, it } from "vitest";
import { LOCI } from "../study/stimuli";
import { pairing } from "../study/stimuli";
import { ROOM } from "./room";

describe("room", () => {
  it("is about 3 by 3 metres", () => {
    expect(ROOM.width).toBe(3);
    expect(ROOM.depth).toBe(3);
    expect(ROOM.height).toBeGreaterThanOrEqual(2.4);
    expect(ROOM.height).toBeLessThanOrEqual(2.7);
  });

  it("places twelve distinct loci inside the room", () => {
    expect(LOCI).toHaveLength(12);
    const ids = new Set(LOCI.map((l) => l.id));
    expect(ids.size).toBe(12);
    const names = new Set(LOCI.map((l) => l.name));
    expect(names.size).toBe(12);
    const pad = 0.08;
    for (const locus of LOCI) {
      expect(Math.abs(locus.position[0])).toBeLessThanOrEqual(ROOM.width / 2 + pad);
      expect(Math.abs(locus.position[2])).toBeLessThanOrEqual(ROOM.depth / 2 + pad);
    }
  });

  it("pairs object i of each list with locus i", () => {
    const a = pairing("A");
    const b = pairing("B");
    expect(a).toHaveLength(12);
    expect(b).toHaveLength(12);
    a.forEach((row, i) => {
      expect(row.locus).toBe(LOCI[i]);
      expect(row.object.id.startsWith("a")).toBe(true);
    });
    b.forEach((row, i) => {
      expect(row.locus.id).toBe(a[i]!.locus.id);
      expect(row.object.id.startsWith("b")).toBe(true);
    });
  });

});
