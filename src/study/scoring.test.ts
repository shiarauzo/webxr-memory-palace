import { describe, expect, it } from "vitest";
import { LIST_A, LOCI } from "./stimuli";
import { levenshtein, scoreFreeRecall, scoreLocationRecall, tokenizeRecall, withForgetting } from "./scoring";

describe("scoring", () => {
  it("tokenizes commas and newlines", () => {
    expect(tokenizeRecall("Apple, lamp\nmug")).toEqual(["Apple", "lamp", "mug"]);
  });

  it("matches aliases and small typos", () => {
    const r = scoreFreeRecall("apple\ncoffee mug\nhouse plant\nshoo", LIST_A);
    expect(r.matchedIds).toContain("a01");
    expect(r.matchedIds).toContain("a04");
    expect(r.matchedIds).toContain("a06");
    expect(r.matchedIds).toContain("a08");
    expect(r.hits).toBe(4);
  });

  it("counts serial position and adjacent pairs against encoding order", () => {
    const names = LIST_A.map((o) => o.name).join("\n");
    const r = scoreFreeRecall(names, LIST_A);
    expect(r.hits).toBe(12);
    expect(r.serialPositionCorrect).toBe(12);
    expect(r.adjacentPairsCorrect).toBe(11);
  });

  it("scores locations by locus index", () => {
    const assignments = LIST_A.map((obj, i) => ({
      objectId: obj.id,
      locusId: LOCI[i]!.id,
    }));
    const r = scoreLocationRecall(
      assignments,
      LIST_A,
      LOCI.map((l) => l.id),
    );
    expect(r.correct).toBe(12);
  });

  it("computes forgetting as day0 minus day7", () => {
    const m = withForgetting({
      day0Hits: 10,
      day0Locations: 8,
      day0OrderPairs: 4,
      day7Hits: 6,
      day7Locations: 5,
      forgettingHits: null,
      forgettingLocations: null,
    });
    expect(m.forgettingHits).toBe(4);
    expect(m.forgettingLocations).toBe(3);
  });

  it("levenshtein is zero for identical strings", () => {
    expect(levenshtein("mug", "mug")).toBe(0);
    expect(levenshtein("mug", "meg")).toBe(1);
  });
});
