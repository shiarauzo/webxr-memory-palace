import * as THREE from "three";
import type { RoomMaterials } from "./materials";

const add = (parent: THREE.Object3D, mesh: THREE.Object3D) => {
  parent.add(mesh);
  return mesh;
};

export function redArmchair(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "armchair";
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.7), mats.redFabric);
  seat.position.set(0, 0.42, 0);
  add(g, seat);
  const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.58), mats.redFabric);
  cushion.position.set(0, 0.52, 0.02);
  add(g, cushion);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.48, 0.12), mats.redFabric);
  back.position.set(0, 0.74, -0.3);
  add(g, back);
  const arm = (x: number) => {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 0.7), mats.redFabric);
    a.position.set(x, 0.58, 0);
    add(g, a);
  };
  arm(-0.41);
  arm(0.41);
  const leg = (x: number, z: number) => {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.36, 8), mats.darkWood);
    l.position.set(x, 0.18, z);
    add(g, l);
  };
  leg(-0.28, -0.26);
  leg(0.28, -0.26);
  leg(-0.28, 0.26);
  leg(0.28, 0.26);
  return g;
}

export function sofa(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "sofa";
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.16, 0.72), mats.sofaFabric);
  seat.position.set(0, 0.38, 0);
  add(g, seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.46, 0.14), mats.sofaFabric);
  back.position.set(0, 0.66, -0.3);
  add(g, back);
  [-0.5, 0, 0.5].forEach((x) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.5), mats.sofaFabric);
    c.position.set(x, 0.5, 0.04);
    add(g, c);
  });
  const arm = (x: number) => {
    const a = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.32, 0.72), mats.sofaFabric);
    a.position.set(x, 0.52, 0);
    add(g, a);
  };
  arm(-0.835);
  arm(0.835);
  return g;
}

export function coffeeTable(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "coffeeTable";
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.5), mats.wood);
  top.position.y = 0.4;
  add(g, top);
  const leg = (x: number, z: number) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.38, 0.05), mats.darkWood);
    l.position.set(x, 0.19, z);
    add(g, l);
  };
  leg(-0.38, -0.18);
  leg(0.38, -0.18);
  leg(-0.38, 0.18);
  leg(0.38, 0.18);
  return g;
}

export function bookshelf(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "bookshelf";
  const carcass = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.78, 0.9), mats.wood);
  carcass.position.y = 0.89;
  add(g, carcass);
  const colors = [0x2c4a6e, 0x8a2f2a, 0xc9a227, 0x1f4e46, 0x6b4423, 0x3d2a6e, 0xb85c38];
  for (let shelf = 0; shelf < 4; shelf += 1) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.025, 0.86), mats.darkWood);
    board.position.set(0.02, 0.28 + shelf * 0.4, 0);
    add(g, board);
    for (let b = 0; b < 7; b += 1) {
      const h = 0.18 + (b % 3) * 0.04;
      const book = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, h, 0.08),
        new THREE.MeshStandardMaterial({ color: colors[(b + shelf) % colors.length], roughness: 0.8 }),
      );
      book.position.set(0.04, 0.28 + shelf * 0.4 + h / 2 + 0.02, -0.32 + b * 0.11);
      add(g, book);
    }
  }
  return g;
}

export function desk(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "desk";
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 0.55), mats.wood);
  top.position.y = 0.72;
  add(g, top);
  const leg = (x: number, z: number) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.05), mats.darkWood);
    l.position.set(x, 0.35, z);
    add(g, l);
  };
  leg(-0.44, -0.22);
  leg(0.44, -0.22);
  leg(-0.44, 0.22);
  leg(0.44, 0.22);
  return g;
}

export function sideTable(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "sideTable";
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 20), mats.wood);
  top.position.y = 0.5;
  add(g, top);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.48, 10), mats.darkWood);
  stem.position.y = 0.25;
  add(g, stem);
  return g;
}

export function tableLamp(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "lamp";
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.03, 16), mats.metal);
  base.position.y = 0.015;
  add(g, base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 10), mats.metal);
  pole.position.y = 0.13;
  add(g, pole);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 16, 1, true), mats.shade);
  shade.position.y = 0.3;
  add(g, shade);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xfff4d6, emissive: 0xffe08a, emissiveIntensity: 1.2 }),
  );
  bulb.position.y = 0.24;
  add(g, bulb);
  return g;
}

export function aquarium(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "aquarium";
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.7, 0.32), mats.darkWood);
  stand.position.y = 0.35;
  add(g, stand);
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.28), mats.glass);
  tank.position.y = 0.9;
  add(g, tank);
  const water = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.25), mats.water);
  water.position.y = 0.86;
  add(g, water);
  const gravel = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 0.24), mats.soil);
  gravel.position.y = 0.75;
  add(g, gravel);
  const fishMat = new THREE.MeshStandardMaterial({ color: 0xe06b2f, roughness: 0.4 });
  const fish = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), fishMat);
  fish.scale.set(1.6, 0.7, 0.5);
  fish.position.set(0, 0.88, 0);
  fish.name = "fish";
  add(g, fish);
  const fish2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0x3aa0c8, roughness: 0.4 }),
  );
  fish2.scale.set(1.2, 0.55, 0.4);
  fish2.position.set(0.12, 0.92, 0.04);
  fish2.name = "fish2";
  add(g, fish2);
  return g;
}

export function fireplace(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "fireplace";
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.12, 0.32), mats.brick);
  body.position.y = 0.56;
  add(g, body);
  const opening = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.5, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x1a0e08, emissive: 0x5a2208, emissiveIntensity: 0.45, roughness: 1 }),
  );
  opening.position.set(0, 0.4, 0.1);
  add(g, opening);
  const logs = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.4, 8), mats.darkWood);
  logs.rotation.z = Math.PI / 2;
  logs.position.set(0, 0.22, 0.08);
  add(g, logs);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 8), mats.fire);
  flame.position.set(0, 0.38, 0.08);
  flame.name = "flame";
  add(g, flame);
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.07, 0.38), mats.wood);
  mantel.position.set(0, 1.16, 0.02);
  add(g, mantel);
  return g;
}

export function largePlant(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "plant";
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.28, 12), mats.brick);
  pot.position.y = 0.14;
  add(g, pot);
  const dirt = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.04, 12), mats.soil);
  dirt.position.y = 0.28;
  add(g, dirt);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.04, 0.7, 8), mats.darkWood);
  trunk.position.y = 0.62;
  add(g, trunk);
  const leaf = (x: number, y: number, z: number, rx: number, rz: number) => {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mats.plant);
    l.scale.set(1, 0.18, 0.7);
    l.position.set(x, y, z);
    l.rotation.set(rx, 0, rz);
    add(g, l);
  };
  leaf(0.12, 1.05, 0, 0.4, 0.5);
  leaf(-0.14, 1.12, 0.05, -0.3, -0.45);
  leaf(0.02, 1.28, -0.1, 0.2, 0.1);
  leaf(0.16, 0.92, 0.08, 0.6, 0.7);
  leaf(-0.1, 0.88, -0.08, -0.5, -0.3);
  leaf(0.04, 1.42, 0.02, 0.1, -0.2);
  return g;
}

export function coatRack(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "coatRack";
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.045, 1.65, 10), mats.wood);
  pole.position.y = 0.825;
  add(g, pole);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.04, 12), mats.darkWood);
  base.position.y = 0.02;
  add(g, base);
  for (let i = 0; i < 4; i += 1) {
    const hook = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), mats.metal);
    hook.rotation.z = Math.PI / 2;
    const a = (i / 4) * Math.PI * 2;
    hook.position.set(Math.cos(a) * 0.08, 1.5, Math.sin(a) * 0.08);
    add(g, hook);
  }
  const coat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.7, 0.08), new THREE.MeshStandardMaterial({ color: 0x1f3d5c, roughness: 0.9 }));
  coat.position.set(0.12, 1.05, 0);
  add(g, coat);
  return g;
}

export function door(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "door";
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.96, 2.12, 0.08), mats.wood);
  frame.position.y = 1.06;
  add(g, frame);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.0, 0.05), mats.darkWood);
  panel.position.set(0, 1.02, 0.02);
  add(g, panel);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), mats.metal);
  knob.position.set(0.32, 1.0, 0.06);
  add(g, knob);
  return g;
}

export function windowUnit(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "window";
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.25, 1.05), mats.trim);
  add(g, frame);
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 1.1, 0.9),
    new THREE.MeshStandardMaterial({
      color: 0xb9d7e6,
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
      emissive: 0x9ec4d4,
      emissiveIntensity: 0.35,
    }),
  );
  glass.position.x = -0.02;
  add(g, glass);
  const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.1, 0.04), mats.trim);
  add(g, mullion);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 1.12), mats.trim);
  sill.position.set(0.06, -0.64, 0);
  add(g, sill);
  const curtain = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 1.35, 0.22),
    new THREE.MeshStandardMaterial({ color: 0xe8efe6, roughness: 0.9, side: THREE.DoubleSide }),
  );
  curtain.position.set(0.08, 0, 0.52);
  add(g, curtain);
  const curtain2 = curtain.clone();
  curtain2.position.z = -0.52;
  add(g, curtain2);
  return g;
}

export function wallClock(mats: RoomMaterials): THREE.Group {
  const g = new THREE.Group();
  g.name = "wallClock";
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 24), mats.darkWood);
  body.rotation.x = Math.PI / 2;
  add(g, body);
  const face = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.01, 24),
    new THREE.MeshStandardMaterial({ color: 0xf7f1e6, roughness: 0.5 }),
  );
  face.rotation.x = Math.PI / 2;
  face.position.z = 0.02;
  add(g, face);
  const hand = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.08, 0.01), mats.darkWood);
  hand.position.set(0, 0.03, 0.03);
  hand.name = "clockHand";
  add(g, hand);
  return g;
}

export function rug(mats: RoomMaterials): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.02, 1.15), mats.rug);
  mesh.name = "rug";
  return mesh;
}
