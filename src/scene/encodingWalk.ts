export type WalkPhase = "idle" | "awaiting-activate" | "showing" | "done";

/**
 * Shared encoding walkthrough for VR and 2D.
 * Objects appear only after the current locus is activated (touch/click).
 * Display duration is identical in both conditions.
 */
export class EncodingWalk {
  index = -1;
  phase: WalkPhase = "idle";
  showUntil = 0;
  readonly count: number;

  constructor(count: number) {
    this.count = count;
  }

  reset() {
    this.index = -1;
    this.phase = "idle";
    this.showUntil = 0;
  }

  start(): "arm" | "done" {
    this.index = -1;
    this.showUntil = 0;
    return this.armNext();
  }

  activate(nowMs: number, durationMs: number): boolean {
    if (this.phase !== "awaiting-activate") return false;
    this.phase = "showing";
    this.showUntil = nowMs + durationMs;
    return true;
  }

  tick(nowMs: number): "arm" | "done" | "wait" {
    if (this.phase !== "showing") return "wait";
    if (nowMs < this.showUntil) return "wait";
    return this.armNext();
  }

  get remainingMs(): number {
    if (this.phase !== "showing") return 0;
    return Math.max(0, this.showUntil - performance.now());
  }

  private armNext(): "arm" | "done" {
    this.index += 1;
    this.showUntil = 0;
    if (this.index >= this.count) {
      this.phase = "done";
      return "done";
    }
    this.phase = "awaiting-activate";
    return "arm";
  }
}
