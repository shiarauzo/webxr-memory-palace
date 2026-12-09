import { describe, expect, it } from "vitest";
import { assignmentFromCode, hashCode, normalizeCode, orderIdFromCode, ORDERS } from "./assignment";

describe("assignment", () => {
  it("normalizes participant codes", () => {
    expect(normalizeCode(" p01 ")).toBe("P01");
    expect(normalizeCode("ab 12")).toBe("AB12");
  });

  it("is deterministic for a given code", () => {
    const a = assignmentFromCode("P07");
    const b = assignmentFromCode("p07");
    expect(a.orderId).toBe(b.orderId);
    expect(a.label).toBe(b.label);
    expect(hashCode("P07")).toBe(hashCode("p07"));
  });

  it("covers all four counterbalance orders", () => {
    const seen = new Set<number>();
    for (let i = 0; i < 400; i += 1) {
      seen.add(orderIdFromCode(`P${i}`));
    }
    expect(seen).toEqual(new Set([0, 1, 2, 3]));
  });

  it("pairs VR with one list and 2D with the other", () => {
    for (const order of Object.values(ORDERS)) {
      expect(order.first.condition).not.toBe(order.second.condition);
      expect(order.first.listId).not.toBe(order.second.listId);
    }
  });
});
