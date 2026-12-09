import * as THREE from "three";
import { VRButton } from "three/addons/webxr/VRButton.js";
import { XRControllerModelFactory } from "three/addons/webxr/XRControllerModelFactory.js";
import { XRHandModelFactory } from "three/addons/webxr/XRHandModelFactory.js";
import { encodingDurationMs, STUDY } from "../config";
import { log } from "../logging/logger";
import { persist } from "../logging/storage";
import type { ConditionData, StudySession } from "../study/types";
import { pairing } from "../study/stimuli";
import { AssetLibrary } from "./assets";
import { PalaceAudio } from "./audio";
import { DesktopWalker } from "./controls";
import { EncodingWalk } from "./encodingWalk";
import { applyAppearGlow, createObjectModel, tickAppear } from "./objects";
import { formatPerf, snapshotPerf } from "./perf";
import { buildRoom, dressRoom, highlightLocus, type RoomBuild } from "./room";
import { createTextPanel, type TextPanel } from "./textPanel";
import { XrStartGate } from "./xrGate";

export interface EncodingCallbacks {
  onFinished: () => void;
  onStatus: (text: string) => void;
}

export class StudyScene {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly vrButton: HTMLElement;
  private playerRig = new THREE.Group();
  private roomBuild: RoomBuild;
  private markers: Map<string, THREE.Group>;
  private colliders: Map<string, THREE.Object3D>;
  private objectRoot = new THREE.Group();
  private currentObject: THREE.Group | null = null;
  private nameplate: TextPanel | null = null;
  private instruction: TextPanel;
  private readyButton: THREE.Mesh;
  private readyGroup: THREE.Group;
  private fadeMesh: THREE.Mesh;
  private clock = new THREE.Clock();
  private gate = new XrStartGate();
  private walk = new EncodingWalk(STUDY.locusCount);
  private mode: "vr" | "desktop" = "desktop";
  private pair: ReturnType<typeof pairing> = [];
  private phase: "boot" | "ready-wait" | "encoding" | "done" = "boot";
  private session: StudySession | null = null;
  private data: ConditionData | null = null;
  private callbacks: EncodingCallbacks | null = null;
  private controllers: THREE.XRTargetRaySpace[] = [];
  private hands: THREE.XRHandSpace[] = [];
  private raycaster = new THREE.Raycaster();
  private tmp = new THREE.Vector3();
  private head = new THREE.Vector3();
  private look = new THREE.Vector3();
  private camFrom = new THREE.Vector3();
  private camTarget = new THREE.Vector3();
  private moveT = 1;
  private disposed = false;
  private assets = new AssetLibrary();
  private audio = new PalaceAudio();
  private walker: DesktopWalker;
  private reduceMotion = false;
  private lastPerfLog = 0;
  private lastPerf = "";
  private activating = false;

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x6a8aa0);
    this.scene.fog = new THREE.Fog(0x6a8aa0, 6, 14);

    this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 40);
    this.camera.position.set(0.05, 1.55, 0.55);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    this.renderer.xr.enabled = true;
    this.renderer.shadowMap.enabled = false;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.vrButton = VRButton.createButton(this.renderer);
    this.vrButton.id = "vr-button";
    container.appendChild(this.vrButton);

    this.assets.init(this.renderer);
    this.audio.attach(this.camera);

    this.playerRig.name = "playerRig";
    this.playerRig.add(this.camera);
    this.scene.add(this.playerRig);

    this.roomBuild = buildRoom();
    this.markers = this.roomBuild.lociMarkers;
    this.colliders = this.roomBuild.lociColliders;
    this.scene.add(this.roomBuild.group);
    this.scene.add(this.objectRoot);

    this.instruction = createTextPanel({
      title: "Look around the room",
      body: "When the room looks stable and you can read every line of this panel, press the trigger or select Ready. Encoding will not start until the headset is presenting and you confirm.",
      widthM: 1.05,
    });
    this.instruction.group.position.set(0, 1.45, -0.15);
    this.scene.add(this.instruction.group);

    const readyPanel = createTextPanel({
      title: "Ready",
      body: "Press the trigger",
      widthM: 0.55,
      titleSize: 48,
      fontSize: 28,
      padding: 28,
    });
    this.readyButton = readyPanel.mesh;
    this.readyButton.name = "ready";
    readyPanel.group.position.set(0, 0.95, -0.18);
    this.scene.add(readyPanel.group);
    this.readyGroup = readyPanel.group;
    this.renderer.domElement.addEventListener("click", this.onCanvasClick);

    const fade = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false }),
    );
    fade.position.z = -0.4;
    this.camera.add(fade);
    this.fadeMesh = fade;

    this.walker = new DesktopWalker(this.camera, this.renderer.domElement);
    this.reduceMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    this.setupControllers();
    this.resize();
    window.addEventListener("resize", this.resize);

    this.renderer.xr.addEventListener("sessionstart", () => {
      this.gate.onSessionStart();
      this.playerRig.position.set(0, 0, 0);
      this.log("xr_session_start", { presenting: this.renderer.xr.isPresenting });
      this.callbacks?.onStatus("Headset session started. Waiting for the first presented frames.");
      void this.audio.start(this.scene, this.roomBuild.windowPos, this.roomBuild.clockPos);
    });
    this.renderer.xr.addEventListener("sessionend", () => {
      this.log("xr_session_end", { phase: this.phase });
      if (this.phase === "encoding") {
        this.callbacks?.onStatus("VR session ended during encoding. Enter VR again to continue.");
      }
    });

    void dressRoom(this.roomBuild, this.assets);
    this.renderer.setAnimationLoop(this.tick);
  }

  private setupControllers() {
    const factory = new XRControllerModelFactory();
    const hands = new XRHandModelFactory();
    for (let i = 0; i < 2; i += 1) {
      const controller = this.renderer.xr.getController(i);
      controller.addEventListener("select", () => this.onSelect(controller));
      this.playerRig.add(controller);
      this.controllers.push(controller);

      const grip = this.renderer.xr.getControllerGrip(i);
      grip.add(factory.createControllerModel(grip));
      this.playerRig.add(grip);

      const hand = this.renderer.xr.getHand(i);
      hand.add(hands.createHandModel(hand, "mesh"));
      this.playerRig.add(hand);
      this.hands.push(hand);

      const geom = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0, 0, -1.2),
      ]);
      const line = new THREE.Line(geom, new THREE.LineBasicMaterial({ color: 0xf8f4ee }));
      controller.add(line);
    }
  }

  startEncoding(session: StudySession, data: ConditionData, callbacks: EncodingCallbacks) {
    this.session = session;
    this.data = data;
    this.callbacks = callbacks;
    this.mode = data.condition;
    this.pair = pairing(data.listId);
    this.walk.reset();
    this.phase = "ready-wait";
    this.gate.reset();
    this.vrButton.style.display = data.condition === "vr" ? "" : "none";
    this.renderer.domElement.parentElement?.setAttribute("data-mode", data.condition);
    highlightLocus(this.markers, null);
    this.clearObject();
    this.camera.position.set(0.05, 1.55, 0.55);
    this.playerRig.position.set(0, 0, 0);
    this.walker.setEnabled(data.condition === "desktop");
    this.instruction.setText(
      "Ready check",
      data.condition === "vr"
        ? "Enter VR, wait until you can see the room and this whole panel, then press the trigger or Ready. The walkthrough does not start until the headset is presenting frames."
        : "Look at the room. Walk with W A S D, look by dragging the mouse. When you can see the furniture and the numbered spots, press Ready.",
    );
    this.instruction.group.visible = true;
    this.readyGroup.visible = data.condition === "vr";
    this.readyButton.visible = data.condition === "vr";
    this.log("encoding_ready_prompt", { condition: data.condition, listId: data.listId });
    callbacks.onStatus(
      data.condition === "vr"
        ? "Enter VR, then confirm Ready in the headset."
        : "Look at the room, then press Ready. W A S D to walk, drag to look.",
    );
    void this.audio.start(this.scene, this.roomBuild.windowPos, this.roomBuild.clockPos);
  }

  confirmDesktopReady() {
    if (this.mode === "vr") return;
    if (this.phase !== "ready-wait") return;
    this.beginWalkthrough();
  }

  private onCanvasClick = (event: MouseEvent) => {
    if (this.mode !== "desktop") return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    if (this.phase === "ready-wait") {
      const hits = this.raycaster.intersectObject(this.readyButton, false);
      if (hits.length) this.beginWalkthrough();
      return;
    }
    if (this.phase === "encoding" && this.walk.phase === "awaiting-activate") {
      const current = this.pair[this.walk.index];
      if (!current) return;
      const collider = this.colliders.get(current.locus.id);
      if (!collider) return;
      const hits = this.raycaster.intersectObject(collider, false);
      if (hits.length) this.activateCurrent();
    }
  };

  private beginWalkthrough() {
    if (!this.data || !this.session) return;
    if (this.mode === "vr") {
      if (!this.renderer.xr.isPresenting) return;
      const ok = this.gate.confirmReady();
      if (!ok) return;
      this.data.xr = {
        sessionStartedAt: this.gate.sessionStartedAt ?? undefined,
        presentingAt: this.gate.presentingAt ?? undefined,
        framesOkAt: this.gate.framesOkAt ?? undefined,
        userReadyAt: this.gate.userReadyAt ?? undefined,
        encodingStartedAfterReady: true,
      };
    }
    this.instruction.group.visible = false;
    this.readyGroup.visible = false;
    this.readyButton.visible = false;
    this.phase = "encoding";
    this.data.encodingStartedAt = new Date().toISOString();
    this.log("encoding_start", {
      condition: this.data.condition,
      listId: this.data.listId,
      xrReady: this.mode === "vr" ? this.gate.isReady : true,
      presenting: this.renderer.xr.isPresenting,
    });
    void persist(this.session);
    void this.audio.start(this.scene, this.roomBuild.windowPos, this.roomBuild.clockPos);
    this.armLocus();
    if (new URLSearchParams(window.location.search).has("fast")) {
      const w = window as unknown as { __mpActivate?: () => void; __mpSkip?: () => void };
      w.__mpActivate = () => {
        void this.activateCurrent();
      };
      w.__mpSkip = () => this.advanceIfShowing();
    }
  }

  private armLocus() {
    const step = this.walk.phase === "idle" || this.walk.index < 0 ? this.walk.start() : "arm";
    if (this.walk.phase === "done" || step === "done") {
      this.finish();
      return;
    }
    const current = this.pair[this.walk.index];
    if (!current) {
      this.finish();
      return;
    }
    (this.fadeMesh.material as THREE.MeshBasicMaterial).opacity = 0;
    this.clearObject();
    highlightLocus(this.markers, current.locus.id);
    this.log("locus_armed", { index: current.locus.index, locusId: current.locus.id });
    this.callbacks?.onStatus(
      this.mode === "vr"
        ? `Walk to spot ${current.locus.index} of 12, ${current.locus.name}, and touch it. Point and press the trigger to teleport if you cannot reach it.`
        : `Click spot ${current.locus.index} of 12, ${current.locus.name}. W A S D to walk, drag to look.`,
    );
  }

  private async activateCurrent() {
    if (!this.data || this.activating) return;
    if (this.walk.phase !== "awaiting-activate") return;
    const current = this.pair[this.walk.index];
    if (!current) return;
    this.activating = true;
    this.clearObject();
    const model = await createObjectModel(current.object.id, this.assets);
    if (this.phase !== "encoding" || this.walk.phase !== "awaiting-activate" || this.walk.index !== this.pair.indexOf(current)) {
      this.activating = false;
      return;
    }
    if (!this.walk.activate(performance.now(), encodingDurationMs())) {
      this.activating = false;
      return;
    }
    this.activating = false;
    model.position.set(current.locus.position[0], current.locus.position[1], current.locus.position[2]);
    if (!this.reduceMotion) applyAppearGlow(model);
    this.objectRoot.add(model);
    this.currentObject = model;

    this.nameplate = createTextPanel({
      title: current.object.name,
      body: `Spot ${current.locus.index} of 12, ${current.locus.name}`,
      widthM: 0.62,
    });
    this.nameplate.group.position.set(
      current.locus.position[0],
      current.locus.position[1] + 0.42,
      current.locus.position[2],
    );
    this.objectRoot.add(this.nameplate.group);
    this.faceCamera(this.nameplate.group);

    const shownAt = new Date().toISOString();
    this.data.lociShown.push({ locusId: current.locus.id, objectId: current.object.id, shownAt });
    if (this.mode === "desktop") {
      this.camFrom.copy(this.camera.position);
      this.camTarget.set(...current.locus.viewPosition);
      this.look.set(...current.locus.position);
      this.moveT = 0;
    }
    this.log("locus_shown", {
      index: current.locus.index,
      locusId: current.locus.id,
      objectId: current.object.id,
      objectName: current.object.name,
      durationMs: encodingDurationMs(),
    });
    this.callbacks?.onStatus(`Spot ${current.locus.index} of 12, ${current.locus.name}. Memorize ${current.object.name}.`);
    if (new URLSearchParams(window.location.search).has("fast")) {
      window.setTimeout(() => this.advanceIfShowing(), encodingDurationMs() + 40);
    }
  }

  private advanceIfShowing() {
    if (this.phase !== "encoding" || this.walk.phase !== "showing") return;
    const step = this.walk.tick(this.walk.showUntil + 1);
    if (step === "done") this.finish();
    else if (step === "arm") this.armLocus();
  }

  private finish() {
    if (!this.data || !this.session) return;
    this.phase = "done";
    this.data.encodingEndedAt = new Date().toISOString();
    this.clearObject();
    highlightLocus(this.markers, null);
    this.walker.setEnabled(false);
    this.log("encoding_end", { loci: this.data.lociShown.length, perf: this.lastPerf });
    void persist(this.session);
    if (this.renderer.xr.isPresenting) {
      const session = this.renderer.xr.getSession();
      void session?.end();
    }
    this.callbacks?.onFinished();
  }

  private teleportToCurrent() {
    const current = this.pair[this.walk.index];
    if (!current) return;
    const view = new THREE.Vector3(...current.locus.viewPosition);
    if (this.mode === "vr" && this.renderer.xr.isPresenting) {
      this.renderer.xr.getCamera().getWorldPosition(this.head);
      this.playerRig.position.x += view.x - this.head.x;
      this.playerRig.position.z += view.z - this.head.z;
    } else {
      this.camera.position.set(view.x, 1.55, view.z);
    }
    this.log("teleport_fallback", { locusId: current.locus.id });
  }

  private onSelect(controller: THREE.Object3D) {
    if (this.phase === "ready-wait") {
      if (this.mode === "vr" && !this.gate.canPromptReady) {
        this.instruction.setText(
          "Not yet",
          "The headset is still settling. When this panel stays readable, press the trigger again.",
        );
        return;
      }
      controller.updateMatrixWorld();
      this.raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
      this.raycaster.ray.direction.set(0, 0, -1).transformDirection(controller.matrixWorld);
      const hits = this.raycaster.intersectObject(this.readyButton, false);
      if (hits.length || this.mode === "vr") this.beginWalkthrough();
      return;
    }
    if (this.phase !== "encoding" || this.walk.phase !== "awaiting-activate") return;
    const current = this.pair[this.walk.index];
    if (!current) return;
    const collider = this.colliders.get(current.locus.id);
    if (!collider) return;
    controller.updateMatrixWorld();
    this.raycaster.ray.origin.setFromMatrixPosition(controller.matrixWorld);
    this.raycaster.ray.direction.set(0, 0, -1).transformDirection(controller.matrixWorld);
    const hits = this.raycaster.intersectObject(collider, true);
    if (!hits.length) return;
    const dist = hits[0]!.distance;
    if (dist > 0.5) this.teleportToCurrent();
    else void this.activateCurrent();
  }

  private touchCurrentLocus(): boolean {
    const current = this.pair[this.walk.index];
    if (!current) return false;
    const target = this.tmp.set(current.locus.position[0], current.locus.position[1], current.locus.position[2]);
    const limit = 0.32;
    for (const controller of this.controllers) {
      controller.getWorldPosition(this.head);
      if (this.head.distanceTo(target) < limit) return true;
    }
    for (const hand of this.hands) {
      const joint = (hand as THREE.XRHandSpace).joints?.["index-finger-tip"] as THREE.Object3D | undefined;
      if (joint) {
        joint.getWorldPosition(this.head);
        if (this.head.distanceTo(target) < limit) return true;
      }
      hand.getWorldPosition(this.head);
      if (this.head.distanceTo(target) < limit) return true;
    }
    return false;
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = this.clock.getDelta();
    this.gate.onFrame(this.renderer);
    this.walker.update(dt);
    if (this.moveT < 1 && this.mode === "desktop" && !this.renderer.xr.isPresenting) {
      this.moveT = Math.min(1, this.moveT + dt / 0.7);
      const t = 1 - (1 - this.moveT) ** 3;
      this.camera.position.lerpVectors(this.camFrom, this.camTarget, t);
      this.camera.lookAt(this.look);
      this.walker.syncFromCamera();
    }

    if (this.mode === "vr" && this.phase === "ready-wait") {
      if (this.gate.phase === "presenting" && this.gate.frames === 1) this.log("xr_presenting", {});
      if (this.gate.phase === "awaiting-ready" && this.gate.frames === STUDY.xrReadyFrames) {
        this.log("xr_frames_ok", { frames: this.gate.frames });
        this.instruction.setText(
          "Headset is presenting",
          "You should now see the living room. Read this entire panel. If any line is cut off, that is a bug. Press the trigger or Ready to start the 12 spots.",
        );
        this.callbacks?.onStatus("Headset presenting. Confirm Ready in VR.");
      }
    }

    const flame = this.roomBuild.group.getObjectByName("flame");
    if (flame) flame.scale.y = 0.9 + Math.sin(performance.now() / 180) * 0.12;
    const fish = this.roomBuild.group.getObjectByName("fish");
    if (fish) fish.position.x = Math.sin(performance.now() / 900) * 0.12;
    const fish2 = this.roomBuild.group.getObjectByName("fish2");
    if (fish2) fish2.position.x = Math.cos(performance.now() / 1100) * 0.1;

    if (this.currentObject && !this.reduceMotion) tickAppear(this.currentObject, dt);

    this.faceCamera(this.instruction.group);
    this.faceCamera(this.readyGroup);
    if (this.nameplate) this.faceCamera(this.nameplate.group);

    if (this.renderer.xr.isPresenting) this.renderer.xr.getCamera().getWorldPosition(this.head);
    else this.camera.getWorldPosition(this.head);
    this.audio.setListenerFrom(this.head);

    if (this.phase === "encoding" && this.walk.phase === "awaiting-activate" && this.mode === "vr") {
      if (this.touchCurrentLocus()) void this.activateCurrent();
    }

    const fadeMat = this.fadeMesh.material as THREE.MeshBasicMaterial;
    if (this.phase === "encoding" && this.walk.phase === "showing") {
      const left = this.walk.showUntil - performance.now();
      const fadeWindow = Math.min(STUDY.fadeMs, encodingDurationMs() * 0.25);
      if (left <= 0) fadeMat.opacity = 0.55;
      else if (left < fadeWindow) fadeMat.opacity = (1 - left / fadeWindow) * 0.55;
      else fadeMat.opacity = Math.max(0, fadeMat.opacity - dt * 4);
      const step = this.walk.tick(performance.now());
      if (step === "done") this.finish();
      else if (step === "arm") this.armLocus();
    } else {
      fadeMat.opacity = Math.max(0, Math.min(fadeMat.opacity, 0.55) - dt * 4);
    }

    this.renderer.render(this.scene, this.camera);
    if (performance.now() - this.lastPerfLog > 2000) {
      this.lastPerfLog = performance.now();
      const snap = snapshotPerf(this.renderer, this.scene);
      this.lastPerf = formatPerf(snap);
    }
  };

  private clearObject() {
    this.objectRoot.clear();
    this.currentObject = null;
    this.nameplate?.dispose();
    this.nameplate = null;
  }

  private faceCamera(obj: THREE.Object3D) {
    const cam = this.renderer.xr.isPresenting ? this.renderer.xr.getCamera() : this.camera;
    cam.getWorldPosition(this.tmp);
    obj.lookAt(this.tmp);
  }

  private log(type: string, extra: Record<string, unknown>) {
    if (this.session) log(this.session, type, extra);
  }

  resize = () => {
    const canvas = this.renderer.domElement;
    const parent = canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth || window.innerWidth;
    const h = parent.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  dispose() {
    this.disposed = true;
    this.renderer.setAnimationLoop(null);
    window.removeEventListener("resize", this.resize);
    this.renderer.domElement.removeEventListener("click", this.onCanvasClick);
    this.walker.dispose();
    this.audio.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.vrButton.remove();
  }
}
