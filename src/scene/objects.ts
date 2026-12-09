import * as THREE from "three";
import { OBJECT_GLB, sitOnPoint, type AssetLibrary } from "./assets";

function mat(color: number, extras: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.06, ...extras });
}

function add(parent: THREE.Group, mesh: THREE.Object3D, x = 0, y = 0, z = 0) {
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

/** Real-world heights in metres, used to fit CC0 models and to size procedural fallbacks. */
export const OBJECT_HEIGHT: Record<string, number> = {
  a01: 0.08,
  a02: 0.36,
  a03: 0.04,
  a04: 0.09,
  a05: 0.12,
  a06: 0.32,
  a07: 0.08,
  a08: 0.11,
  a09: 0.55,
  a10: 0.24,
  a11: 0.16,
  a12: 0.16,
  b01: 0.05,
  b02: 0.14,
  b03: 0.02,
  b04: 0.025,
  b05: 0.09,
  b06: 0.28,
  b07: 0.08,
  b08: 0.14,
  b09: 0.38,
  b10: 0.12,
  b11: 0.28,
  b12: 0.035,
};

export function createProceduralObject(id: string): THREE.Group {
  const g = new THREE.Group();
  g.name = id;
  switch (id) {
    case "a01":
      return apple(g);
    case "a02":
      return lamp(g);
    case "a03":
      return book(g);
    case "a04":
      return mug(g);
    case "a05":
      return clock(g);
    case "a06":
      return houseplant(g);
    case "a07":
      return key(g);
    case "a08":
      return shoe(g);
    case "a09":
      return umbrella(g);
    case "a10":
      return bottle(g);
    case "a11":
      return scissors(g);
    case "a12":
      return headphones(g);
    case "b01":
      return banana(g);
    case "b02":
      return candle(g);
    case "b03":
      return pen(g);
    case "b04":
      return plate(g);
    case "b05":
      return camera(g);
    case "b06":
      return flower(g);
    case "b07":
      return padlock(g);
    case "b08":
      return hat(g);
    case "b09":
      return backpack(g);
    case "b10":
      return glass(g);
    case "b11":
      return hammer(g);
    case "b12":
      return watch(g);
    default:
      add(g, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), mat(0x888888)), 0, 0.05, 0);
      return g;
  }
}

export async function createObjectModel(id: string, assets?: AssetLibrary): Promise<THREE.Group> {
  const height = OBJECT_HEIGHT[id] ?? 0.12;
  const url = OBJECT_GLB[id];
  if (assets && url) {
    const model = await assets.loadModel(url);
    if (model) {
      model.name = id;
      sitOnPoint(model, height);
      return model;
    }
  }
  return createProceduralObject(id);
}

export function applyAppearGlow(model: THREE.Group): THREE.PointLight {
  const glow = new THREE.PointLight(0xffe6b0, 1.1, 1.6);
  glow.name = "appearGlow";
  glow.position.set(0, 0.12, 0);
  model.add(glow);
  model.scale.setScalar(0.94);
  model.userData.appear = 0;
  return glow;
}

export function tickAppear(model: THREE.Group, dt: number) {
  const t = Math.min(1, (model.userData.appear ?? 0) + dt / 0.35);
  model.userData.appear = t;
  const ease = 1 - (1 - t) ** 3;
  model.scale.setScalar(0.94 + 0.06 * ease);
  const glow = model.getObjectByName("appearGlow") as THREE.PointLight | undefined;
  if (glow) glow.intensity = 1.1 * (1 - ease) + 0.12;
}

function apple(g: THREE.Group) {
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.04, 24, 18), mat(0xc43c2c, { roughness: 0.35 }));
  body.scale.set(1, 0.92, 1);
  add(g, body, 0, 0.038, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.006, 0.025, 8), mat(0x4a2e16)), 0, 0.08, 0);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), mat(0x3f7a3a));
  leaf.scale.set(1.4, 0.25, 0.7);
  add(g, leaf, 0.016, 0.078, 0);
  return g;
}

function lamp(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.025, 16), mat(0x3d3a36, { metalness: 0.4 })), 0, 0.012, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.18, 10), mat(0xd9c4a0)), 0, 0.11, 0);
  add(
    g,
    new THREE.Mesh(
      new THREE.ConeGeometry(0.1, 0.13, 16, 1, true),
      mat(0xf0e2c4, { side: THREE.DoubleSide, emissive: 0xe8c98a, emissiveIntensity: 0.35 }),
    ),
    0,
    0.26,
    0,
  );
  return g;
}

function book(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.23), mat(0x2c4a6e)), 0, 0.015, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.024, 0.22), mat(0xf4efe4)), 0.004, 0.015, 0);
  return g;
}

function mug(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.038, 0.09, 20), mat(0xe8e0d4, { roughness: 0.3 })), 0, 0.045, 0);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 16, Math.PI), mat(0xe8e0d4));
  handle.rotation.y = Math.PI / 2;
  add(g, handle, 0.048, 0.048, 0);
  return g;
}

function clock(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.045, 24), mat(0xc43c2c)), 0, 0.04, 0);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.008, 24), mat(0xf7f1e6));
  face.position.set(0, 0.064, 0);
  g.add(face);
  const bell = (x: number) => add(g, new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 8), mat(0xc9a227, { metalness: 0.5 })), x, 0.078, 0);
  bell(-0.022);
  bell(0.022);
  return g;
}

function houseplant(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.08, 12), mat(0x8a4a32)), 0, 0.04, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), mat(0x2f6b3a)), 0, 0.16, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(0x3d8a48)), 0.04, 0.2, 0.02);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mat(0x2a5c32)), -0.03, 0.22, -0.02);
  return g;
}

function key(g: THREE.Group) {
  const m = mat(0xc9a227, { metalness: 0.7, roughness: 0.3 });
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.005, 8, 16), m);
  head.rotation.x = Math.PI / 2;
  add(g, head, 0, 0.02, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.008, 0.008), m), 0.045, 0.02, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.016, 0.008), m), 0.068, 0.012, 0);
  return g;
}

function shoe(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.1), mat(0x3b4a6a)), 0, 0.045, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.1), mat(0x3b4a6a)), -0.07, 0.09, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, 0.1), mat(0x1c1917)), 0, 0.012, 0);
  return g;
}

function umbrella(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.55, 8), mat(0x3a332c)), 0, 0.275, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 12), mat(0x2c5f8a)), 0, 0.48, 0);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 8, 12, Math.PI), mat(0x3a332c));
  handle.rotation.z = Math.PI / 2;
  add(g, handle, 0, 0.03, 0);
  return g;
}

function bottle(g: THREE.Group) {
  const glass = mat(0x2e6b8a, { transparent: true, opacity: 0.72, roughness: 0.12 });
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.16, 16), glass), 0, 0.08, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.07, 12), glass), 0, 0.19, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.02, 10), mat(0x1c1917)), 0, 0.23, 0);
  return g;
}

function scissors(g: THREE.Group) {
  const blade = mat(0xb0b6bd, { metalness: 0.6, roughness: 0.25 });
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.01, 0.018), blade), 0.04, 0.04, 0.008);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.01, 0.018), blade), 0.04, 0.04, -0.008);
  add(g, new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16), mat(0xc43c2c)), -0.05, 0.04, 0.018);
  add(g, new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.006, 8, 16), mat(0xc43c2c)), -0.05, 0.04, -0.018);
  return g;
}

function headphones(g: THREE.Group) {
  const m = mat(0x2a2a28, { roughness: 0.4 });
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 16, Math.PI), m);
  band.rotation.z = Math.PI;
  add(g, band, 0, 0.1, 0);
  const cup = (x: number) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.032, 14), m);
    c.rotation.z = Math.PI / 2;
    add(g, c, x, 0.08, 0);
  };
  cup(-0.08);
  cup(0.08);
  return g;
}

function banana(g: THREE.Group) {
  const m = mat(0xe6c44c, { roughness: 0.45 });
  const a = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.12, 6, 10), m);
  a.rotation.z = 0.55;
  add(g, a, 0, 0.04, 0);
  return g;
}

function candle(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.03, 0.12, 14), mat(0xf4efe0, { roughness: 0.4 })), 0, 0.06, 0);
  add(
    g,
    new THREE.Mesh(
      new THREE.ConeGeometry(0.012, 0.03, 8),
      mat(0xf2b84b, { emissive: 0xf2b84b, emissiveIntensity: 0.7 }),
    ),
    0,
    0.135,
    0,
  );
  return g;
}

function pen(g: THREE.Group) {
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 8), mat(0x1f4e46));
  shaft.rotation.z = Math.PI / 2;
  add(g, shaft, 0, 0.01, 0);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.02, 8), mat(0xb0b6bd, { metalness: 0.4 }));
  tip.rotation.z = -Math.PI / 2;
  add(g, tip, 0.08, 0.01, 0);
  return g;
}

function plate(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.018, 24), mat(0xf2ebe0, { roughness: 0.3 })), 0, 0.01, 0);
  return g;
}

function camera(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.075, 0.065), mat(0x2a2a28, { roughness: 0.35 })), 0, 0.05, 0);
  const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.05, 16), mat(0x444444, { metalness: 0.5 }));
  lens.rotation.x = Math.PI / 2;
  add(g, lens, 0.02, 0.055, 0.045);
  return g;
}

function flower(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.18, 8), mat(0x2f6b3a)), 0, 0.09, 0);
  for (let i = 0; i < 6; i += 1) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), mat(0xc43c6a));
    const a = (i / 6) * Math.PI * 2;
    add(g, p, Math.cos(a) * 0.03, 0.2, Math.sin(a) * 0.03);
  }
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 6), mat(0xe6c44c)), 0, 0.2, 0);
  return g;
}

function padlock(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.065, 0.028), mat(0xc9a227, { metalness: 0.6 })), 0, 0.035, 0);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.02, 0.006, 8, 16, Math.PI), mat(0xb0b6bd, { metalness: 0.7 }));
  shackle.rotation.z = Math.PI;
  add(g, shackle, 0, 0.08, 0);
  return g;
}

function hat(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.015, 20), mat(0x3d2a1c)), 0, 0.01, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.09, 16), mat(0x3d2a1c)), 0, 0.06, 0);
  return g;
}

function backpack(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.38, 0.14), mat(0x1f4e46)), 0, 0.19, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.06), mat(0x163832)), 0, 0.24, 0.08);
  const strap = (x: number) => add(g, new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.02), mat(0x163832)), x, 0.2, -0.08);
  strap(-0.08);
  strap(0.08);
  return g;
}

function glass(g: THREE.Group) {
  add(
    g,
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.038, 0.03, 0.11, 16),
      mat(0xcfe4ea, { transparent: true, opacity: 0.38, roughness: 0.08 }),
    ),
    0,
    0.055,
    0,
  );
  return g;
}

function hammer(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.26, 8), mat(0x6b4423)), 0, 0.13, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.04), mat(0x6d7278, { metalness: 0.55 })), 0, 0.26, 0);
  return g;
}

function watch(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 8, 20), mat(0x3d2a1c)), 0, 0.02, 0).rotation.x =
    Math.PI / 2;
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 16), mat(0xc9a227, { metalness: 0.5 })), 0, 0.02, 0);
  return g;
}
