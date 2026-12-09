import type { NasaTlxScores, SsqScores } from "./types";

export const NASA_TLX_ITEMS = [
  {
    id: "mental" as const,
    title: "Mental demand",
    prompt: "How mentally demanding was the task?",
    left: "Low",
    right: "High",
  },
  {
    id: "physical" as const,
    title: "Physical demand",
    prompt: "How physically demanding was the task?",
    left: "Low",
    right: "High",
  },
  {
    id: "temporal" as const,
    title: "Temporal demand",
    prompt: "How hurried or rushed was the pace of the task?",
    left: "Low",
    right: "High",
  },
  {
    id: "performance" as const,
    title: "Performance",
    prompt: "How successful were you in accomplishing what you were asked to do?",
    left: "Perfect",
    right: "Failure",
  },
  {
    id: "effort" as const,
    title: "Effort",
    prompt: "How hard did you have to work to accomplish your level of performance?",
    left: "Low",
    right: "High",
  },
  {
    id: "frustration" as const,
    title: "Frustration",
    prompt: "How insecure, discouraged, irritated, stressed, and annoyed were you?",
    left: "Low",
    right: "High",
  },
];

/** Raw NASA-TLX (RTLX): unweighted mean of the six 0–100 ratings. */
export function scoreNasaTlx(ratings: {
  mental: number;
  physical: number;
  temporal: number;
  performance: number;
  effort: number;
  frustration: number;
}): NasaTlxScores {
  const overall =
    (ratings.mental +
      ratings.physical +
      ratings.temporal +
      ratings.performance +
      ratings.effort +
      ratings.frustration) /
    6;
  return { ...ratings, overall };
}

export const SSQ_ITEMS: { id: string; label: string; nausea?: true; oculomotor?: true; disorientation?: true }[] = [
  { id: "generalDiscomfort", label: "General discomfort", nausea: true, oculomotor: true },
  { id: "fatigue", label: "Fatigue", oculomotor: true },
  { id: "headache", label: "Headache", oculomotor: true },
  { id: "eyestrain", label: "Eyestrain", oculomotor: true },
  { id: "difficultyFocusing", label: "Difficulty focusing", oculomotor: true, disorientation: true },
  { id: "increasedSalivation", label: "Increased salivation", nausea: true },
  { id: "sweating", label: "Sweating", nausea: true },
  { id: "nausea", label: "Nausea", nausea: true, disorientation: true },
  { id: "difficultyConcentrating", label: "Difficulty concentrating", nausea: true, oculomotor: true },
  { id: "fullnessOfHead", label: "Fullness of the head", disorientation: true },
  { id: "blurredVision", label: "Blurred vision", oculomotor: true, disorientation: true },
  { id: "dizzinessEyesOpen", label: "Dizziness (eyes open)", disorientation: true },
  { id: "dizzinessEyesClosed", label: "Dizziness (eyes closed)", disorientation: true },
  { id: "vertigo", label: "Vertigo", disorientation: true },
  { id: "stomachAwareness", label: "Stomach awareness", nausea: true },
  { id: "burping", label: "Burping", nausea: true },
];

export const SSQ_SCALE = [
  { value: 0, label: "None" },
  { value: 1, label: "Slight" },
  { value: 2, label: "Moderate" },
  { value: 3, label: "Severe" },
];

/**
 * Kennedy, Lane, Berbaum & Lilienthal (1993).
 * Items rated 0–3. N = raw nausea sum × 9.54, O × 7.58, D × 13.92,
 * Total = (Nraw + Oraw + Draw) × 3.74.
 */
export function scoreSsq(items: number[]): SsqScores {
  if (items.length !== 16) {
    throw new Error("SSQ requires 16 item scores");
  }
  const nauseaIdx = [0, 5, 6, 7, 8, 14, 15];
  const oculoIdx = [0, 1, 2, 3, 4, 8, 10];
  const disIdx = [4, 7, 9, 10, 11, 12, 13];
  const sum = (idx: number[]) => idx.reduce((acc, i) => acc + (items[i] ?? 0), 0);
  const nRaw = sum(nauseaIdx);
  const oRaw = sum(oculoIdx);
  const dRaw = sum(disIdx);
  return {
    items: [...items],
    nausea: round1(nRaw * 9.54),
    oculomotor: round1(oRaw * 7.58),
    disorientation: round1(dRaw * 13.92),
    total: round1((nRaw + oRaw + dRaw) * 3.74),
  };
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
