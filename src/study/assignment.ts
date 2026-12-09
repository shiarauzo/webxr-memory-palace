import type { Assignment, OrderId } from "./types";

export const ORDERS: Record<OrderId, Assignment> = {
  0: {
    orderId: 0,
    label: "VR-A, then 2D-B",
    first: { condition: "vr", listId: "A" },
    second: { condition: "desktop", listId: "B" },
  },
  1: {
    orderId: 1,
    label: "VR-B, then 2D-A",
    first: { condition: "vr", listId: "B" },
    second: { condition: "desktop", listId: "A" },
  },
  2: {
    orderId: 2,
    label: "2D-A, then VR-B",
    first: { condition: "desktop", listId: "A" },
    second: { condition: "vr", listId: "B" },
  },
  3: {
    orderId: 3,
    label: "2D-B, then VR-A",
    first: { condition: "desktop", listId: "B" },
    second: { condition: "vr", listId: "A" },
  },
};

/** FNV-1a 32-bit, stable across JS engines. */
export function hashCode(code: string): number {
  const s = normalizeCode(code);
  let h = 2166136261;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function normalizeCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

export function orderIdFromCode(code: string): OrderId {
  return (hashCode(code) % 4) as OrderId;
}

export function assignmentFromCode(code: string): Assignment {
  return ORDERS[orderIdFromCode(code)];
}

export function isValidCode(code: string): boolean {
  return normalizeCode(code).length >= 2;
}
