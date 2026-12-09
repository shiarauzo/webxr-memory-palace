import { STUDY } from "../config";
import { assignmentFromCode, normalizeCode } from "./assignment";
import { emptyMetrics, withForgetting } from "./scoring";
import type {
  ConditionData,
  Day7ConditionData,
  Metrics,
  StudySession,
} from "./types";

export function createSession(code: string): StudySession {
  const participantCode = normalizeCode(code);
  const now = new Date().toISOString();
  return {
    schemaVersion: 1,
    study: STUDY.name,
    studyVersion: STUDY.version,
    participantCode,
    assignment: assignmentFromCode(participantCode),
    createdAt: now,
    updatedAt: now,
    events: [],
    day0: {},
    day7: {},
    metrics: {
      vr: emptyMetrics(),
      desktop: emptyMetrics(),
    },
  };
}

export function touch(session: StudySession): StudySession {
  session.updatedAt = new Date().toISOString();
  return session;
}

export function conditionSlot(session: StudySession, which: "first" | "second"): ConditionData {
  const slot = session.assignment[which];
  const existing = session.day0[which];
  if (existing) return existing;
  const created: ConditionData = {
    condition: slot.condition,
    listId: slot.listId,
    lociShown: [],
    xr:
      slot.condition === "vr"
        ? { encodingStartedAfterReady: false }
        : undefined,
  };
  session.day0[which] = created;
  return created;
}

export function day7Slot(session: StudySession, which: "first" | "second"): Day7ConditionData {
  const slot = session.assignment[which];
  const existing = session.day7[which];
  if (existing) return existing;
  const created: Day7ConditionData = {
    condition: slot.condition,
    listId: slot.listId,
  };
  session.day7[which] = created;
  return created;
}

export function recomputeMetrics(session: StudySession): StudySession {
  const from = (which: "first" | "second"): { condition: "vr" | "desktop"; m: Metrics } | null => {
    const d0 = session.day0[which];
    if (!d0) return null;
    const d7 = session.day7[which];
    const m: Metrics = {
      day0Hits: d0.freeRecall?.hits ?? 0,
      day0Locations: d0.locationRecall?.correct ?? 0,
      day0OrderPairs: d0.freeRecall?.adjacentPairsCorrect ?? 0,
      day7Hits: d7?.freeRecall ? d7.freeRecall.hits : null,
      day7Locations: d7?.locationRecall ? d7.locationRecall.correct : null,
      forgettingHits: null,
      forgettingLocations: null,
    };
    return { condition: d0.condition, m: withForgetting(m) };
  };

  const a = from("first");
  const b = from("second");
  if (a) session.metrics[a.condition] = a.m;
  if (b) session.metrics[b.condition] = b.m;
  return touch(session);
}

export function mergeSessions(local: StudySession, incoming: StudySession): StudySession {
  if (local.participantCode !== incoming.participantCode) return incoming;

  const events = [...local.events, ...incoming.events].sort((a, b) => a.tMs - b.tMs);
  const seen = new Set<string>();
  const deduped = events.filter((e) => {
    const key = `${e.tMs}|${e.type}|${JSON.stringify(e)}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const merged: StudySession = {
    ...local,
    ...incoming,
    createdAt: local.createdAt < incoming.createdAt ? local.createdAt : incoming.createdAt,
    events: deduped,
    day0: {
      first: pickCondition(local.day0.first, incoming.day0.first),
      second: pickCondition(local.day0.second, incoming.day0.second),
      completedAt: local.day0.completedAt || incoming.day0.completedAt,
    },
    day7: {
      startedAt: local.day7.startedAt || incoming.day7.startedAt,
      completedAt: local.day7.completedAt || incoming.day7.completedAt,
      first: pickDay7(local.day7.first, incoming.day7.first),
      second: pickDay7(local.day7.second, incoming.day7.second),
    },
    metrics: local.metrics,
  };
  return recomputeMetrics(merged);
}

function pickCondition(a?: ConditionData, b?: ConditionData): ConditionData | undefined {
  if (!a) return b;
  if (!b) return a;
  return {
    ...a,
    ...b,
    lociShown: b.lociShown.length >= a.lociShown.length ? b.lociShown : a.lociShown,
    freeRecall: b.freeRecall ?? a.freeRecall,
    locationRecall: b.locationRecall ?? a.locationRecall,
    nasaTlx: b.nasaTlx ?? a.nasaTlx,
    ssq: b.ssq ?? a.ssq,
    xr: b.xr ?? a.xr,
  };
}

function pickDay7(a?: Day7ConditionData, b?: Day7ConditionData): Day7ConditionData | undefined {
  if (!a) return b;
  if (!b) return a;
  return {
    ...a,
    ...b,
    freeRecall: b.freeRecall ?? a.freeRecall,
    locationRecall: b.locationRecall ?? a.locationRecall,
  };
}

export function day0Complete(session: StudySession): boolean {
  return Boolean(
    session.day0.first?.freeRecall &&
      session.day0.first.locationRecall &&
      session.day0.first.nasaTlx &&
      session.day0.first.ssq &&
      session.day0.second?.freeRecall &&
      session.day0.second.locationRecall &&
      session.day0.second.nasaTlx &&
      session.day0.second.ssq,
  );
}

export function day7Complete(session: StudySession): boolean {
  return Boolean(
    session.day7.first?.freeRecall &&
      session.day7.first.locationRecall &&
      session.day7.second?.freeRecall &&
      session.day7.second.locationRecall,
  );
}
