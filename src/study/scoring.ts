import type { FreeRecallResult, LocationAssignment, LocationRecallResult, Metrics } from "./types";
import type { ObjectItem } from "./types";

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    let prev = i - 1;
    row[0] = i;
    for (let j = 1; j <= b.length; j += 1) {
      const cur = row[j]!;
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(row[j]! + 1, row[j - 1]! + 1, prev + cost);
      prev = cur;
    }
  }
  return row[b.length]!;
}

export function normalizeToken(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\b(a|an|the|my|one)\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenizeRecall(text: string): string[] {
  return text
    .split(/[\n,;]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function itemNames(item: ObjectItem): string[] {
  return [item.name, ...item.aliases].map(normalizeToken).filter(Boolean);
}

export function matchToken(token: string, items: ObjectItem[], already: Set<string>): ObjectItem | null {
  const n = normalizeToken(token);
  if (!n) return null;

  const unused = items.filter((it) => !already.has(it.id));

  const exact = unused.find((it) => itemNames(it).includes(n));
  if (exact) return exact;

  const contained = unused.find((it) => {
    return itemNames(it).some((name) => n === name || n.includes(name) || name.includes(n));
  });
  if (contained) return contained;

  let best: ObjectItem | null = null;
  let bestD = Infinity;
  for (const it of unused) {
    for (const name of itemNames(it)) {
      const d = levenshtein(n, name);
      const allow = name.length <= 4 ? 1 : 2;
      if (d <= allow && d < bestD) {
        best = it;
        bestD = d;
      }
    }
  }
  return best;
}

export function scoreFreeRecall(rawText: string, list: ObjectItem[]): FreeRecallResult {
  const tokens = tokenizeRecall(rawText);
  const matchedIds: string[] = [];
  const unmatched: string[] = [];
  const used = new Set<string>();

  for (const token of tokens) {
    const hit = matchToken(token, list, used);
    if (hit) {
      matchedIds.push(hit.id);
      used.add(hit.id);
    } else {
      unmatched.push(token);
    }
  }

  const encodingIds = list.map((o) => o.id);
  let serialPositionCorrect = 0;
  matchedIds.forEach((id, i) => {
    if (encodingIds[i] === id) serialPositionCorrect += 1;
  });

  let adjacentPairsCorrect = 0;
  const adjacentPairsPossible = Math.max(0, encodingIds.length - 1);
  const pos = new Map(encodingIds.map((id, i) => [id, i]));
  for (let i = 0; i < matchedIds.length - 1; i += 1) {
    const a = pos.get(matchedIds[i]!);
    const b = pos.get(matchedIds[i + 1]!);
    if (a != null && b != null && b === a + 1) adjacentPairsCorrect += 1;
  }

  return {
    rawText,
    tokens,
    matchedIds,
    unmatched,
    intrusions: unmatched,
    hits: matchedIds.length,
    serialPositionCorrect,
    adjacentPairsCorrect,
    adjacentPairsPossible,
  };
}

export function scoreLocationRecall(
  assignments: LocationAssignment[],
  list: ObjectItem[],
  locusIds: string[],
): LocationRecallResult {
  let correct = 0;
  list.forEach((item, i) => {
    const locusId = locusIds[i];
    const given = assignments.find((a) => a.objectId === item.id);
    if (given && given.locusId && given.locusId === locusId) correct += 1;
  });
  return { assignments, correct };
}

export function emptyMetrics(): import("./types").Metrics {
  return {
    day0Hits: 0,
    day0Locations: 0,
    day0OrderPairs: 0,
    day7Hits: null,
    day7Locations: null,
    forgettingHits: null,
    forgettingLocations: null,
  };
}

export function withForgetting(m: Metrics): Metrics {
  const forgettingHits =
    m.day7Hits == null ? null : m.day0Hits - m.day7Hits;
  const forgettingLocations =
    m.day7Locations == null ? null : m.day0Locations - m.day7Locations;
  return { ...m, forgettingHits, forgettingLocations };
}
