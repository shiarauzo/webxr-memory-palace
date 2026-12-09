import * as THREE from "three";
import { VRButton } from "three/addons/webxr/VRButton.js";
import { XRControllerModelFactory } from "three/addons/webxr/XRControllerModelFactory.js";
import { encodingDurationMs, STUDY } from "../config";
import { log } from "../logging/logger";
import { persist } from "../logging/storage";
import type { ConditionData, StudySession } from "../study/types";
import { pairing } from "../study/stimuli";
import { createObjectModel } from "./objects";
import { buildRoom, highlightLocus } from "./room";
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
  private room: THREE.Group;
  private markers: Map<string, THREE.Group>;
  private world = new THREE.Group();
  private objectRoot = new THREE.Group();
  private currentObject: THREE.Group | null = null;
  private nameplate: TextPanel | null = null;
  private instruction: TextPanel;
  private readyButton: THREE.Mesh;
  private readyGroup: THREE.Group;
  private fadeMesh: THREE.Mesh;
  private clock = new THREE.Clock();
  private gate = new XrStartGate();
  private mode: "vr" | "desktop" = "desktop";
  private pair: ReturnType<typeof pairing> = [];
  private index = -1;
  private phase: "boot" | "ready-wait" | "encoding" | "done" = "boot";
  private showUntil = 0;
  private session: StudySession | null = null;
  private data: ConditionData | null = null;
  private callbacks: EncodingCallbacks | null = null;
  private controllers: THREE.XRTargetRaySpace[] = [];
  private raycaster = new THREE.Raycaster();
  private look = new THREE.Vector3();
  private faceTarget = new THREE.Vector3();
  private camTarget = new THREE.Vector3();
  private camFrom = new THREE.Vector3();
  private moveT = 1;
  private disposed = false;

  constructor(container: HTMLElement) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9ec4d4);
    this.scene.fog = new THREE.Fog(0x9ec4d4, 8, 16);

    this.camera = new THREE.PerspectiveCamera(70, 1, 0.05, 40);
    this.camera.position.set(0.2, 1.55, 2.1);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.xr.enabled = true;
    this.renderer.shadowMap.enabled = true;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.vrButton = VRButton.createButton(this.renderer);
    this.vrButton.id = "vr-button";
    container.appendChild(this.vrButton);

    const built = buildRoom();
    this.room = built.group;
    this.markers = built.lociMarkers;
    this.world.add(this.room);
    this.world.add(this.objectRoot);
    this.scene.add(this.world);

    this.instruction = createTextPanel({
      title: "Look around the room",
      body: "When the room looks stable and you can read every line of this panel, press the trigger or select Ready. Encoding will not start until the headset is presenting and you confirm.",
      widthM: 1.2,
    });
    this.instruction.group.position.set(0, 1.45, 1.2);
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
    readyPanel.group.position.set(0, 0.92, 1.15);
    this.scene.add(readyPanel.group);
    this.readyGroup = readyPanel.group;
    this.renderer.domElement.addEventListener("click", this.onCanvasClick);

    const fade = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0, depthTest: false }),
    );
    fade.position.z = -0.4;
    this.camera.add(fade);
    this.scene.add(this.camera);
    this.fadeMesh = fade;

    this.setupControllers();
    this.resize();
    window.addEventListener("resize", this.resize);

    this.renderer.xr.addEventListener("sessionstart", () => {
      this.gate.onSessionStart();
      this.log("xr_session_start", { presenting: this.renderer.xr.isPresenting });
      this.callbacks?.onStatus("Headset session started. Waiting for the first presented frames.");
    });
    this.renderer.xr.addEventListener("sessionend", () => {
      this.log("xr_session_end", { phase: this.phase });
      if (this.phase === "encoding") {
        this.callbacks?.onStatus("VR session ended during encoding. Enter VR again to continue.");
      }
    });

    this.renderer.setAnimationLoop(this.tick);
  }

  private setupControllers() {
    const factory = new XRControllerModelFactory();
    for (let i = 0; i < 2; i += 1) {
      const controller = this.renderer.xr.getController(i);
      controller.addEventListener("select", () => this.onSelect(controller));
      this.scene.add(controller);
      this.controllers.push(controller);

      const grip = this.renderer.xr.getControllerGrip(i);
      grip.add(factory.createControllerModel(grip));
      this.scene.add(grip);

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
    this.index = -1;
    this.phase = "ready-wait";
    this.gate.reset();
    this.vrButton.style.display = data.condition === "vr" ? "" : "none";
    this.renderer.domElement.parentElement?.setAttribute("data-mode", data.condition);
    highlightLocus(this.markers, null);
    this.clearObject();
    this.goToView(new THREE.Vector3(0.2, 1.55, 2.1), new THREE.Vector3(0.2, 1.1, 0));
    this.instruction.setText(
      "Ready check",
      data.condition === "vr"
        ? "Enter VR, wait until you can see the room and this whole panel, then press the trigger or Ready. The walkthrough does not start until the headset is presenting frames."
        : "Look at the room. When you can see the furniture and the numbered spots, press Ready. The walkthrough will then visit each spot in order.",
    );
    this.instruction.group.visible = true;
    this.readyGroup.visible = data.condition === "vr";
    this.readyButton.visible = data.condition === "vr";
    this.log("encoding_ready_prompt", { condition: data.condition, listId: data.listId });
    callbacks.onStatus(
      data.condition === "vr"
        ? "Enter VR, then confirm Ready in the headset."
        : "Look at the room, then press Ready.",
    );
  }

  confirmDesktopReady() {
    if (this.mode === "vr") return;
    if (this.phase !== "ready-wait") return;
    this.beginWalkthrough();
  }

  private onCanvasClick = (event: MouseEvent) => {
    if (this.mode !== "desktop" || this.phase !== "ready-wait") return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObject(this.readyButton, false);
    if (hits.length) this.beginWalkthrough();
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
    this.nextLocus();
  }

  private nextLocus() {
    if (!this.data) return;
    if (this.index >= 0) {
      const last = this.data.lociShown[this.index];
      if (last && !last.hiddenAt) last.hiddenAt = new Date().toISOString();
    }
    this.index += 1;
    if (this.index >= this.pair.length) {
      this.finish();
      return;
    }
    const { locus, object } = this.pair[this.index]!;
    this.clearObject();
    const model = createObjectModel(object.id);
    model.scale.setScalar(1.35);
    model.position.set(locus.position[0], locus.position[1], locus.position[2]);
    this.objectRoot.add(model);
    this.currentObject = model;

    this.nameplate = createTextPanel({
      title: object.name,
      body: `Spot ${locus.index} of 12, ${locus.name}`,
      widthM: 0.62,
    });
    this.nameplate.group.position.set(locus.position[0], locus.position[1] + 0.58, locus.position[2]);
    this.objectRoot.add(this.nameplate.group);

    highlightLocus(this.markers, locus.id);
    const view = new THREE.Vector3(...locus.viewPosition);
    const target = new THREE.Vector3(...locus.position);
    this.goToView(view, target);

    const shownAt = new Date().toISOString();
    this.data.lociShown.push({ locusId: locus.id, objectId: object.id, shownAt });
    this.showUntil = performance.now() + encodingDurationMs();
    this.log("locus_shown", {
      index: locus.index,
      locusId: locus.id,
      objectId: object.id,
      objectName: object.name,
      durationMs: encodingDurationMs(),
    });
    this.callbacks?.onStatus(`Spot ${locus.index} of 12, ${locus.name}. Memorize ${object.name}.`);
  }

  private finish() {
    if (!this.data || !this.session) return;
    this.phase = "done";
    this.data.encodingEndedAt = new Date().toISOString();
    this.clearObject();
    highlightLocus(this.markers, null);
    this.log("encoding_end", { loci: this.data.lociShown.length });
    void persist(this.session);
    if (this.renderer.xr.isPresenting) {
      const session = this.renderer.xr.getSession();
      void session?.end();
    }
    this.callbacks?.onFinished();
  }

  private goToView(view: THREE.Vector3, target: THREE.Vector3) {
    if (this.mode === "vr" && this.renderer.xr.isPresenting) {
      this.world.position.set(-view.x, 0, -view.z);
      this.instruction.group.position.set(0, 1.45, -1.15);
      this.readyGroup.position.set(0, 0.92, -1.15);
    } else {
      this.camFrom.copy(this.camera.position);
      this.camTarget.copy(view);
      this.look.copy(target);
      this.moveT = 0;
      this.camera.lookAt(target);
    }
  }

  private onSelect(controller: THREE.Object3D) {
    if (this.phase !== "ready-wait") return;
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
    if (hits.length || this.mode === "vr") {
      this.beginWalkthrough();
    }
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = this.clock.getDelta();
    this.gate.onFrame(this.renderer);

    if (this.mode === "vr" && this.phase === "ready-wait") {
      if (this.gate.phase === "presenting" && this.gate.frames === 1) {
        this.log("xr_presenting", {});
      }
      if (this.gate.phase === "awaiting-ready" && this.gate.frames === STUDY.xrReadyFrames) {
        this.log("xr_frames_ok", { frames: this.gate.frames });
        this.instruction.setText(
          "Headset is presenting",
          "You should now see the living room. Read this entire panel. If any line is cut off, that is a bug. Press the trigger or Ready to start the 12 spots.",
        );
        this.callbacks?.onStatus("Headset presenting. Confirm Ready in VR.");
      }
    }

    if (this.moveT < 1 && !this.renderer.xr.isPresenting) {
      this.moveT = Math.min(1, this.moveT + dt / 0.7);
      const t = 1 - (1 - this.moveT) ** 3;
      this.camera.position.lerpVectors(this.camFrom, this.camTarget, t);
      this.camera.lookAt(this.look);
    }

    if (this.currentObject) {
      this.currentObject.rotation.y += dt * 0.35;
    }

    this.faceCamera(this.instruction.group);
    this.faceCamera(this.readyGroup);
    if (this.nameplate) this.faceCamera(this.nameplate.group);

    const fadeMat = this.fadeMesh.material as THREE.MeshBasicMaterial;
    if (this.phase === "encoding" && this.showUntil) {
      const left = this.showUntil - performance.now();
      const fadeWindow = Math.min(STUDY.fadeMs, encodingDurationMs() * 0.25);
      if (left < fadeWindow) fadeMat.opacity = (1 - left / fadeWindow) * 0.55;
      else fadeMat.opacity = Math.max(0, fadeMat.opacity - dt * 4);
      if (left <= 0) this.nextLocus();
    } else {
      fadeMat.opacity = Math.max(0, fadeMat.opacity - dt * 4);
    }

    this.renderer.render(this.scene, this.camera);
  };

  private clearObject() {
    this.objectRoot.clear();
    this.currentObject = null;
    this.nameplate?.dispose();
    this.nameplate = null;
  }

  private faceCamera(obj: THREE.Object3D) {
    const cam = this.renderer.xr.isPresenting ? this.renderer.xr.getCamera() : this.camera;
    cam.getWorldPosition(this.faceTarget);
    obj.lookAt(this.faceTarget);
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
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.vrButton.remove();
  }
}
