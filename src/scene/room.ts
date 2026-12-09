import * as THREE from "three";
import { LOCI } from "../study/stimuli";

export const ROOM = {
  width: 6.2,
  depth: 5.2,
  height: 2.7,
};

export interface RoomBuild {
  group: THREE.Group;
  lociMarkers: Map<string, THREE.Group>;
}

export function buildRoom(): RoomBuild {
  const group = new THREE.Group();
  group.name = "room";

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.9 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xcbbfaa, roughness: 0.8 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xb08968, roughness: 0.85 });
  const rugMat = new THREE.MeshStandardMaterial({ color: 0x7a4a38, roughness: 0.9 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.7 });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x3d2a1c, roughness: 0.75 });
  const fabric = new THREE.MeshStandardMaterial({ color: 0x4a5c4e, roughness: 0.9 });
  const brick = new THREE.MeshStandardMaterial({ color: 0x8a5a44, roughness: 0.85 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(ROOM.width, 0.06, ROOM.depth), floorMat);
  floor.position.y = -0.03;
  floor.receiveShadow = true;
  group.add(floor);

  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.02, 2.4), rugMat);
  rug.position.set(0.3, 0.01, 0.4);
  rug.receiveShadow = true;
  group.add(rug);

  const hw = ROOM.width / 2;
  const hd = ROOM.depth / 2;
  const h = ROOM.height;

  const walls: [number, number, number, number, number, number][] = [
    [ROOM.width, h, 0.08, 0, h / 2, -hd],
    [ROOM.width, h, 0.08, 0, h / 2, hd],
    [0.08, h, ROOM.depth, -hw, h / 2, 0],
    [0.08, h, ROOM.depth, hw, h / 2, 0],
  ];
  for (const [w, hh, d, x, y, z] of walls) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, hh, d), wallMat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const ceiling = new THREE.Mesh(
    new THREE.BoxGeometry(ROOM.width, 0.05, ROOM.depth),
    new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1 }),
  );
  ceiling.position.y = h;
  group.add(ceiling);

  const baseboard = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d), trimMat);
    m.position.set(x, 0.05, z);
    group.add(m);
  };
  baseboard(0, -hd + 0.06, ROOM.width, 0.04);
  baseboard(0, hd - 0.06, ROOM.width, 0.04);

  // Door (south, +Z)
  const door = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.05, 0.06), darkWood);
  door.position.set(-1.7, 1.02, hd - 0.05);
  group.add(door);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.15, 0.08), wood);
  frame.position.set(-1.7, 1.08, hd - 0.07);
  group.add(frame);

  // Coat rack
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.7, 10), wood);
  pole.position.set(1.85, 0.85, 2.3);
  pole.castShadow = true;
  group.add(pole);
  const hookBar = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.4, 8), wood);
  hookBar.rotation.z = Math.PI / 2;
  hookBar.position.set(1.85, 1.55, 2.3);
  group.add(hookBar);

  // Window
  const window = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 1.2, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xcfe4ea, transparent: true, opacity: 0.45 }),
  );
  window.position.set(-hw + 0.05, 1.4, 0.85);
  group.add(window);
  const sill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 1.5), trimMat);
  sill.position.set(-hw + 0.14, 0.78, 0.85);
  group.add(sill);

  // Bookshelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.8, 1.1), wood);
  shelf.position.set(-hw + 0.22, 0.9, -1.35);
  shelf.castShadow = true;
  group.add(shelf);
  for (let i = 0; i < 4; i += 1) {
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 1.05), darkWood);
    board.position.set(-hw + 0.22, 0.3 + i * 0.4, -1.35);
    group.add(board);
  }

  // Desk + chair
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 0.65), wood);
  desk.position.set(-1.85, 0.72, -2.05);
  desk.castShadow = true;
  group.add(desk);
  const leg = (x: number, z: number) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 0.05), wood);
    l.position.set(x, 0.36, z);
    group.add(l);
  };
  leg(-2.35, -2.28);
  leg(-1.35, -2.28);
  leg(-2.35, -1.82);
  leg(-1.35, -1.82);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.42), darkWood);
  seat.position.set(-1.15, 0.45, -1.25);
  group.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.45, 0.06), darkWood);
  back.position.set(-1.15, 0.72, -1.44);
  group.add(back);

  // Side table + armchair
  const side = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.5, 16), wood);
  side.position.set(2.05, 0.25, -1.75);
  side.castShadow = true;
  group.add(side);
  const armchair = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 0.7), fabric);
  armchair.position.set(2.05, 0.28, -0.95);
  armchair.castShadow = true;
  group.add(armchair);

  // Plant stand
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.55, 12), darkWood);
  stand.position.set(2.72, 0.28, 0.15);
  group.add(stand);

  // Fireplace
  const fire = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 0.35), brick);
  fire.position.set(0.15, 0.55, -hd + 0.2);
  group.add(fire);
  const opening = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.55, 0.2), new THREE.MeshStandardMaterial({ color: 0x1c1917 }));
  opening.position.set(0.15, 0.4, -hd + 0.32);
  group.add(opening);
  const mantel = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.07, 0.4), wood);
  mantel.position.set(0.15, 1.15, -hd + 0.22);
  group.add(mantel);

  // Sofa
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.42, 0.7), fabric);
  sofa.position.set(0.25, 0.28, 1.15);
  sofa.castShadow = true;
  group.add(sofa);
  const sofaBack = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 0.16), fabric);
  sofaBack.position.set(0.25, 0.55, 1.42);
  group.add(sofaBack);

  // Coffee table
  const coffee = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.06, 0.55), wood);
  coffee.position.set(0.2, 0.38, 0.2);
  coffee.castShadow = true;
  group.add(coffee);
  const cleg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.08), wood);
  cleg.position.set(0.2, 0.18, 0.2);
  group.add(cleg);

  const lociMarkers = new Map<string, THREE.Group>();
  LOCI.forEach((locus) => {
    const marker = makeLocusMarker(locus.index, locus.name);
    marker.position.set(locus.position[0], 0.02, locus.position[2]);
    group.add(marker);
    lociMarkers.set(locus.id, marker);
  });

  const hemi = new THREE.HemisphereLight(0xfff4e6, 0x6b5a48, 0.7);
  group.add(hemi);
  const key = new THREE.DirectionalLight(0xfff2dc, 1.05);
  key.position.set(1.4, 3.2, 1.8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  group.add(key);
  const fill = new THREE.PointLight(0xffe6c2, 0.35, 8);
  fill.position.set(-1.2, 2.1, 0.4);
  group.add(fill);
  const windowLight = new THREE.PointLight(0xcfe8ff, 0.45, 6);
  windowLight.position.set(-2.2, 1.6, 0.85);
  group.add(windowLight);

  return { group, lociMarkers };
}

function makeLocusMarker(index: number, _name: string): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.16, 24),
    new THREE.MeshBasicMaterial({ color: 0x1f4e46, transparent: true, opacity: 0.35, side: THREE.DoubleSide }),
  );
  disc.rotation.x = -Math.PI / 2;
  disc.position.y = 0.015;
  g.add(disc);

  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = "#f8f4ee";
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1f4e46";
  ctx.font = "700 56px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(String(index), 64, 68);
  const tex = new THREE.CanvasTexture(canvas);
  const badge = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 24),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }),
  );
  badge.rotation.x = -Math.PI / 2;
  badge.position.y = 0.03;
  g.add(badge);
  return g;
}

export function highlightLocus(markers: Map<string, THREE.Group>, id: string | null) {
  markers.forEach((g, key) => {
    const disc = g.children[0] as THREE.Mesh;
    const mat = disc.material as THREE.MeshBasicMaterial;
    const on = key === id;
    mat.color.set(on ? 0xc9a227 : 0x1f4e46);
    mat.opacity = on ? 0.7 : 0.35;
    g.scale.setScalar(on ? 1.25 : 1);
  });
}
