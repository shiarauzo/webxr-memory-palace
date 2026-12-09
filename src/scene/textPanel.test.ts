import { describe, expect, it } from "vitest";
import { monospaceMeasure, wrapText } from "./textPanel";

describe("wrapText", () => {
  const measure = monospaceMeasure(8);

  it("keeps a short line intact", () => {
    expect(wrapText("Hello", 80, measure)).toEqual(["Hello"]);
  });

  it("wraps on word boundaries", () => {
    const lines = wrapText("one two three four five", 80, measure);
    expect(lines.length).toBeGreaterThan(1);
    for (const line of lines) {
      expect(measure(line)).toBeLessThanOrEqual(80);
    }
  });

  it("splits an overlong token instead of clipping it", () => {
    const word = "supercalifragilisticexpialidocious";
    const lines = wrapText(word, 40, measure);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join("")).toBe(word);
    for (const line of lines) {
      expect(measure(line)).toBeLessThanOrEqual(40);
    }
  });

  it("preserves paragraph breaks", () => {
    const lines = wrapText("First paragraph.\n\nSecond paragraph.", 200, measure);
    expect(lines).toContain("");
  });

  it("fits a long VR instruction without overflow", () => {
    const body =
      "When the room looks stable and you can read this whole sentence, including the long clause about waiting until the headset is actually presenting frames, press the trigger to start encoding.";
    const lines = wrapText(body, 120, measure);
    expect(lines.length).toBeGreaterThan(2);
    for (const line of lines) {
      expect(measure(line)).toBeLessThanOrEqual(120);
    }
    expect(lines.join(" ")).toContain("presenting frames");
  });
});
