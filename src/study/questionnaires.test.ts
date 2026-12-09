import { describe, expect, it } from "vitest";
import { scoreNasaTlx, scoreSsq, SSQ_ITEMS } from "./questionnaires";

describe("questionnaires", () => {
  it("averages NASA-TLX as raw TLX", () => {
    const s = scoreNasaTlx({
      mental: 50,
      physical: 10,
      temporal: 20,
      performance: 40,
      effort: 30,
      frustration: 0,
    });
    expect(s.overall).toBe(25);
  });

  it("has 16 SSQ items", () => {
    expect(SSQ_ITEMS).toHaveLength(16);
  });

  it("scores a zero SSQ as zero", () => {
    const s = scoreSsq(Array(16).fill(0));
    expect(s.nausea).toBe(0);
    expect(s.oculomotor).toBe(0);
    expect(s.disorientation).toBe(0);
    expect(s.total).toBe(0);
  });

  it("applies Kennedy weights", () => {
    const items = Array(16).fill(0);
    items[0] = 1; // general discomfort: N and O
    const s = scoreSsq(items);
    expect(s.nausea).toBe(9.5);
    expect(s.oculomotor).toBe(7.6);
    expect(s.disorientation).toBe(0);
    expect(s.total).toBe(7.5);
  });
});
