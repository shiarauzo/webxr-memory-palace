import * as THREE from "three";

function noiseBuffer(ctx: AudioContext, seconds: number, filter: (i: number, n: number) => number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * seconds);
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03;
    data[i] = filter(i, last);
  }
  return buffer;
}

function tickBuffer(ctx: AudioContext): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * 0.06);
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const t = i / length;
    const env = Math.exp(-t * 28);
    data[i] = (Math.random() * 2 - 1) * 0.35 * env + Math.sin(i * 0.9) * 0.12 * env;
  }
  return buffer;
}

function stepBuffer(ctx: AudioContext, seed: number): AudioBuffer {
  const rate = ctx.sampleRate;
  const length = Math.floor(rate * 0.16);
  const buffer = ctx.createBuffer(1, length, rate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) {
    const t = i / length;
    const env = Math.exp(-t * 18) * (1 - t);
    const n = Math.sin(i * (0.7 + seed * 0.2) + seed) * 0.2 + (Math.random() * 2 - 1) * 0.55;
    data[i] = n * env * 0.55;
  }
  return buffer;
}

export class PalaceAudio {
  private listener = new THREE.AudioListener();
  private ctx: AudioContext | null = null;
  private rain: THREE.PositionalAudio | null = null;
  private clock: THREE.PositionalAudio | null = null;
  private stepA: THREE.Audio | null = null;
  private stepB: THREE.Audio | null = null;
  private lastStepAt = 0;
  private distanceAcc = 0;
  private lastPos = new THREE.Vector3();
  private ready = false;
  private muted = false;

  attach(camera: THREE.Camera) {
    camera.add(this.listener);
  }

  async start(scene: THREE.Scene, windowPos: THREE.Vector3, clockPos: THREE.Vector3) {
    if (this.ready) return;
    try {
      await this.listener.context.resume();
    } catch {
      return;
    }
    this.ctx = this.listener.context as AudioContext;
    const rainBuf = noiseBuffer(this.ctx, 4, (_i, n) => n * 0.55);
    const rain = new THREE.PositionalAudio(this.listener);
    rain.setBuffer(rainBuf);
    rain.setRefDistance(1.6);
    rain.setRolloffFactor(1.1);
    rain.setLoop(true);
    rain.setVolume(0.28);
    rain.position.copy(windowPos);
    scene.add(rain);
    rain.play();
    this.rain = rain;

    const tick = new THREE.PositionalAudio(this.listener);
    tick.setBuffer(tickBuffer(this.ctx));
    tick.setRefDistance(1.2);
    tick.setRolloffFactor(1.4);
    tick.setLoop(true);
    tick.setPlaybackRate(1);
    tick.setVolume(0.42);
    tick.position.copy(clockPos);
    scene.add(tick);
    // Loop a short tick by stretching the buffer with a custom source via setLoop — too fast.
    // Use interval on a one-shot instead.
    tick.stop();
    this.clock = tick;
    this.scheduleTick();

    this.stepA = new THREE.Audio(this.listener);
    this.stepA.setBuffer(stepBuffer(this.ctx, 1));
    this.stepA.setVolume(0.28);
    this.stepB = new THREE.Audio(this.listener);
    this.stepB.setBuffer(stepBuffer(this.ctx, 2.4));
    this.stepB.setVolume(0.26);

    this.ready = true;
  }

  private scheduleTick() {
    const beat = () => {
      if (this.muted || !this.clock) return;
      if (this.clock.isPlaying) this.clock.stop();
      this.clock.play();
      window.setTimeout(beat, 1000);
    };
    beat();
  }

  setListenerFrom(position: THREE.Vector3) {
    if (!this.ready) return;
    const delta = position.distanceTo(this.lastPos);
    if (this.lastPos.lengthSq() > 0) this.distanceAcc += delta;
    this.lastPos.copy(position);
    const now = performance.now();
    if (this.distanceAcc > 0.72 && now - this.lastStepAt > 280) {
      this.distanceAcc = 0;
      this.lastStepAt = now;
      this.playStep();
    }
  }

  private playStep() {
    if (this.muted) return;
    const which = Math.random() > 0.5 ? this.stepA : this.stepB;
    if (!which) return;
    if (which.isPlaying) which.stop();
    which.play();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.rain?.setVolume(muted ? 0 : 0.28);
  }

  dispose() {
    this.rain?.stop();
    this.clock?.stop();
    this.stepA?.stop();
    this.stepB?.stop();
  }
}
