export type Condition = "vr" | "desktop";
export type ListId = "A" | "B";
export type Day = "day0" | "day7";

export type OrderId = 0 | 1 | 2 | 3;

export interface ConditionSlot {
  condition: Condition;
  listId: ListId;
}

export interface Assignment {
  orderId: OrderId;
  label: string;
  first: ConditionSlot;
  second: ConditionSlot;
}

export interface ObjectItem {
  id: string;
  name: string;
  listId: ListId;
  aliases: string[];
}

export interface Locus {
  id: string;
  index: number;
  name: string;
  description: string;
  position: [number, number, number];
  viewPosition: [number, number, number];
}

export interface LogEvent {
  t: string;
  tMs: number;
  type: string;
  [key: string]: unknown;
}

export interface FreeRecallResult {
  rawText: string;
  tokens: string[];
  matchedIds: string[];
  unmatched: string[];
  intrusions: string[];
  hits: number;
  serialPositionCorrect: number;
  adjacentPairsCorrect: number;
  adjacentPairsPossible: number;
}

export interface LocationAssignment {
  objectId: string;
  locusId: string | null;
}

export interface LocationRecallResult {
  assignments: LocationAssignment[];
  correct: number;
}

export interface NasaTlxScores {
  mental: number;
  physical: number;
  temporal: number;
  performance: number;
  effort: number;
  frustration: number;
  overall: number;
}

export interface SsqScores {
  items: number[];
  nausea: number;
  oculomotor: number;
  disorientation: number;
  total: number;
}

export interface ConditionData {
  condition: Condition;
  listId: ListId;
  encodingStartedAt?: string;
  encodingEndedAt?: string;
  lociShown: { locusId: string; objectId: string; shownAt: string; hiddenAt?: string }[];
  freeRecall?: FreeRecallResult;
  locationRecall?: LocationRecallResult;
  nasaTlx?: NasaTlxScores;
  ssq?: SsqScores;
  xr?: {
    sessionStartedAt?: string;
    presentingAt?: string;
    framesOkAt?: string;
    userReadyAt?: string;
    encodingStartedAfterReady: boolean;
  };
}

export interface Day7ConditionData {
  condition: Condition;
  listId: ListId;
  freeRecall?: FreeRecallResult;
  locationRecall?: LocationRecallResult;
}

export interface Metrics {
  day0Hits: number;
  day0Locations: number;
  day0OrderPairs: number;
  day7Hits: number | null;
  day7Locations: number | null;
  forgettingHits: number | null;
  forgettingLocations: number | null;
}

export interface StudySession {
  schemaVersion: 1;
  study: string;
  studyVersion: string;
  participantCode: string;
  assignment: Assignment;
  createdAt: string;
  updatedAt: string;
  consentAt?: string;
  events: LogEvent[];
  day0: {
    first?: ConditionData;
    second?: ConditionData;
    completedAt?: string;
  };
  day7: {
    startedAt?: string;
    completedAt?: string;
    first?: Day7ConditionData;
    second?: Day7ConditionData;
  };
  metrics: {
    vr: Metrics;
    desktop: Metrics;
  };
}
