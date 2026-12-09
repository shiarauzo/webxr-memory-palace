import * as THREE from "three";

function mat(color: number, extras: THREE.MeshStandardMaterialParameters = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...extras });
}

function add(parent: THREE.Group, mesh: THREE.Object3D, x = 0, y = 0, z = 0) {
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function createObjectModel(id: string): THREE.Group {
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
      add(g, new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), mat(0x888888)));
      return g;
  }
}

function apple(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 16), mat(0xc43c2c)), 0, 0.07, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.01, 0.04, 8), mat(0x4a2e16)), 0, 0.15, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mat(0x3f7a3a)), 0.02, 0.145, 0);
  return g;
}

function lamp(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.03, 16), mat(0x3d3a36)), 0, 0.015, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 10), mat(0xd9c4a0)), 0, 0.12, 0);
  add(g, new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.12, 16, 1, true), mat(0xf0e2c4, { side: THREE.DoubleSide })), 0, 0.26, 0);
  return g;
}

function book(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.2), mat(0x2c4a6e)), 0, 0.015, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.024, 0.19), mat(0xf4efe4)), 0.004, 0.015, 0);
  return g;
}

function mug(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.09, 16), mat(0xe8e0d4)), 0, 0.045, 0);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 8, 16, Math.PI), mat(0xe8e0d4));
  handle.rotation.y = Math.PI / 2;
  add(g, handle, 0.05, 0.05, 0);
  return g;
}

function clock(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 24), mat(0x2a2a28)), 0, 0.07, 0);
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.008, 24), mat(0xf7f1e6));
  face.position.set(0, 0.088, 0);
  g.add(face);
  return g;
}

function houseplant(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.08, 12), mat(0x8a4a32)), 0, 0.04, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), mat(0x2f6b3a)), 0, 0.14, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(0x3d8a48)), 0.04, 0.16, 0.02);
  return g;
}

function key(g: THREE.Group) {
  const head = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 16), mat(0xc9a227, { metalness: 0.6 }));
  head.rotation.x = Math.PI / 2;
  add(g, head, 0, 0.03, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.012, 0.012), mat(0xc9a227, { metalness: 0.6 })), 0.07, 0.03, 0);
  return g;
}

function shoe(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.08), mat(0x3b4a6a)), 0, 0.04, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 0.08), mat(0x3b4a6a)), -0.05, 0.08, 0);
  return g;
}

function umbrella(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.28, 8), mat(0x3a332c)), 0, 0.14, 0);
  add(g, new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.08, 12), mat(0x2c5f8a)), 0, 0.3, 0);
  return g;
}

function bottle(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.038, 0.16, 16), mat(0x2e6b8a, { transparent: true, opacity: 0.75 })), 0, 0.08, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.05, 12), mat(0x2e6b8a, { transparent: true, opacity: 0.75 })), 0, 0.18, 0);
  return g;
}

function scissors(g: THREE.Group) {
  const blade = mat(0xb0b6bd, { metalness: 0.5 });
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.02), blade), 0.04, 0.04, 0.01);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.012, 0.02), blade), 0.04, 0.04, -0.01);
  add(g, new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16), mat(0xc43c2c)), -0.05, 0.04, 0.02);
  add(g, new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.007, 8, 16), mat(0xc43c2c)), -0.05, 0.04, -0.02);
  return g;
}

function headphones(g: THREE.Group) {
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 16, Math.PI), mat(0x2a2a28));
  band.rotation.z = Math.PI;
  add(g, band, 0, 0.1, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), mat(0x2a2a28)), -0.08, 0.08, 0).rotation.z =
    Math.PI / 2;
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 12), mat(0x2a2a28)), 0.08, 0.08, 0).rotation.z =
    Math.PI / 2;
  return g;
}

function banana(g: THREE.Group) {
  const m = mat(0xe6c44c);
  add(g, new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.14, 6, 10), m), 0, 0.06, 0).rotation.z = 0.5;
  return g;
}

function candle(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.12, 12), mat(0xf4efe0)), 0, 0.06, 0);
  add(g, new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.03, 8), mat(0xf2b84b, { emissive: 0xf2b84b, emissiveIntensity: 0.4 })), 0, 0.135, 0);
  return g;
}

function pen(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 8), mat(0x1f4e46)), 0, 0.08, 0).rotation.z =
    Math.PI / 2;
  add(g, new THREE.Mesh(new THREE.ConeGeometry(0.01, 0.03, 8), mat(0xb0b6bd, { metalness: 0.4 })), 0.095, 0.08, 0).rotation.z =
    -Math.PI / 2;
  return g;
}

function plate(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.015, 24), mat(0xf2ebe0)), 0, 0.01, 0);
  return g;
}

function camera(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 0.06), mat(0x2a2a28)), 0, 0.05, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.05, 16), mat(0x444444, { metalness: 0.4 })), 0.02, 0.055, 0.04).rotation.x =
    Math.PI / 2;
  return g;
}

function flower(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 0.16, 8), mat(0x2f6b3a)), 0, 0.08, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), mat(0xc43c6a)), 0, 0.17, 0);
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 6), mat(0xe6c44c)), 0, 0.17, 0);
  return g;
}

function padlock(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, 0.03), mat(0xc9a227, { metalness: 0.55 })), 0, 0.04, 0);
  const shackle = new THREE.Mesh(new THREE.TorusGeometry(0.025, 0.008, 8, 16, Math.PI), mat(0xb0b6bd, { metalness: 0.6 }));
  shackle.rotation.z = Math.PI;
  add(g, shackle, 0, 0.1, 0);
  return g;
}

function hat(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.08, 0.01, 20), mat(0x3d2a1c)), 0, 0.01, 0);
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.07, 16), mat(0x3d2a1c)), 0, 0.05, 0);
  return g;
}

function backpack(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.07), mat(0x1f4e46)), 0, 0.08, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.03), mat(0x163832)), 0, 0.1, 0.05);
  return g;
}

function glass(g: THREE.Group) {
  add(
    g,
    new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.032, 0.1, 16),
      mat(0xcfe4ea, { transparent: true, opacity: 0.4, roughness: 0.1 }),
    ),
    0,
    0.05,
    0,
  );
  return g;
}

function hammer(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.2, 8), mat(0x6b4423)), 0, 0.1, 0);
  add(g, new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.04, 0.04), mat(0x6d7278, { metalness: 0.5 })), 0, 0.2, 0);
  return g;
}

function watch(g: THREE.Group) {
  add(g, new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.01, 8, 20), mat(0x3d2a1c)), 0, 0.04, 0).rotation.x =
    Math.PI / 2;
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 16), mat(0xc9a227, { metalness: 0.5 })), 0, 0.04, 0);
  return g;
}
