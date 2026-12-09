import type { WebGLRenderer } from "three";
import { STUDY } from "../config";

export type GatePhase =
  | "idle"
  | "session-started"
  | "presenting"
  | "frames-ok"
  | "awaiting-ready"
  | "ready";

/**
 * Encoding in VR must not start when the session is merely requested.
 * Wait until the session is presenting, several XR frames have rendered,
 * and the participant confirms Ready on an in-headset panel.
 */
export class XrStartGate {
  phase: GatePhase = "idle";
  sessionStartedAt: string | null = null;
  presentingAt: string | null = null;
  framesOkAt: string | null = null;
  userReadyAt: string | null = null;
  frames = 0;
  private needed: number;

  constructor(needed: number = STUDY.xrReadyFrames) {
    this.needed = needed;
  }

  reset() {
    this.phase = "idle";
    this.sessionStartedAt = null;
    this.presentingAt = null;
    this.framesOkAt = null;
    this.userReadyAt = null;
    this.frames = 0;
  }

  onSessionStart() {
    if (this.phase === "idle") {
      this.phase = "session-started";
      this.sessionStartedAt = new Date().toISOString();
    }
  }

  onFrame(renderer: WebGLRenderer) {
    if (!renderer.xr.isPresenting) return;
    if (this.phase === "idle" || this.phase === "session-started") {
      this.phase = "presenting";
      this.presentingAt = this.presentingAt ?? new Date().toISOString();
    }
    if (this.phase === "presenting") {
      this.frames += 1;
      if (this.frames >= this.needed) {
        this.phase = "frames-ok";
        this.framesOkAt = new Date().toISOString();
      }
    }
    if (this.phase === "frames-ok") {
      this.phase = "awaiting-ready";
    }
  }

  get canPromptReady(): boolean {
    return this.phase === "awaiting-ready" || this.phase === "frames-ok" || this.phase === "ready";
  }

  confirmReady(): boolean {
    if (!this.canPromptReady && this.phase !== "awaiting-ready") return false;
    if (this.frames < this.needed) return false;
    this.phase = "ready";
    this.userReadyAt = new Date().toISOString();
    return true;
  }

  get isReady(): boolean {
    return this.phase === "ready";
  }
}
