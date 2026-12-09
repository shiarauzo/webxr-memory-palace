import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { ROOM } from "./room";

export class DesktopWalker {
  readonly controls: PointerLockControls;
  private keys = new Set<string>();
  private enabled = false;
  private lookDragging = false;
  private lastX = 0;
  private lastY = 0;
  private yaw = 0;
  private pitch = -0.12;
  private onKeyDown = (e: KeyboardEvent) => this.keys.add(e.code);
  private onKeyUp = (e: KeyboardEvent) => this.keys.delete(e.code);

  constructor(private camera: THREE.PerspectiveCamera, canvas: HTMLElement) {
    this.controls = new PointerLockControls(camera, canvas);
    this.yaw = 0;
    this.pitch = -0.12;
    this.applyLook();

    canvas.addEventListener("mousedown", (e) => {
      if (!this.enabled) return;
      if (e.button === 2 || !this.controls.isLocked) {
        this.lookDragging = true;
        this.lastX = e.clientX;
        this.lastY = e.clientY;
      }
    });
    window.addEventListener("mouseup", () => {
      this.lookDragging = false;
    });
    window.addEventListener("mousemove", (e) => {
      if (!this.enabled || this.controls.isLocked || !this.lookDragging) return;
      this.yaw -= (e.clientX - this.lastX) * 0.005;
      this.pitch -= (e.clientY - this.lastY) * 0.005;
      this.pitch = Math.max(-1.2, Math.min(1.2, this.pitch));
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.applyLook();
    });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on) {
      window.addEventListener("keydown", this.onKeyDown);
      window.addEventListener("keyup", this.onKeyUp);
    } else {
      window.removeEventListener("keydown", this.onKeyDown);
      window.removeEventListener("keyup", this.onKeyUp);
      this.keys.clear();
      if (this.controls.isLocked) this.controls.unlock();
    }
  }

  tryLock() {
    if (this.enabled) this.controls.lock();
  }

  syncFromCamera() {
    this.camera.rotation.order = "YXZ";
    this.yaw = this.camera.rotation.y;
    this.pitch = this.camera.rotation.x;
  }

  private applyLook() {
    this.camera.rotation.order = "YXZ";
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
  }

  update(dt: number) {
    if (!this.enabled) return;
    const speed = (this.keys.has("ShiftLeft") ? 2.2 : 1.35) * dt;
    const forward = (this.keys.has("KeyW") ? 1 : 0) - (this.keys.has("KeyS") ? 1 : 0);
    const right = (this.keys.has("KeyD") ? 1 : 0) - (this.keys.has("KeyA") ? 1 : 0);
    if (!forward && !right) return;

    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    dir.y = 0;
    dir.normalize();
    const side = new THREE.Vector3().crossVectors(dir, new THREE.Vector3(0, 1, 0)).normalize();
    this.camera.position.addScaledVector(dir, forward * speed);
    this.camera.position.addScaledVector(side, right * speed);
    const pad = 0.28;
    this.camera.position.x = THREE.MathUtils.clamp(this.camera.position.x, -ROOM.width / 2 + pad, ROOM.width / 2 - pad);
    this.camera.position.z = THREE.MathUtils.clamp(this.camera.position.z, -ROOM.depth / 2 + pad, ROOM.depth / 2 - pad);
    this.camera.position.y = 1.55;
  }

  dispose() {
    this.setEnabled(false);
    this.controls.dispose();
  }
}
