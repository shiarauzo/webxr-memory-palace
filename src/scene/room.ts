import * as THREE from "three";
import { FURNITURE_GLB, sitOnPoint, tintStandard, type AssetLibrary } from "./assets";
import {
  aquarium,
  bookshelf,
  coatRack,
  coffeeTable,
  desk,
  door,
  fireplace,
  largePlant,
  redArmchair,
  rug,
  sideTable,
  sofa,
  tableLamp,
  wallClock,
  windowUnit,
} from "./furniture";
import { createFloorLightmap, createWallLightmap } from "./lightmaps";
import { applyPbrMaps, makeMaterials } from "./materials";
import { LOCI } from "../study/stimuli";

export const ROOM = {
  width: 3,
  depth: 3,
  height: 2.5,
};

export interface RoomBuild {
  group: THREE.Group;
  materials: ReturnType<typeof makeMaterials>;
  lociMarkers: Map<string, THREE.Group>;
  lociColliders: Map<string, THREE.Object3D>;
  lampLight: THREE.PointLight;
  windowLight: THREE.PointLight;
  fireLight: THREE.PointLight;
  windowPos: THREE.Vector3;
  clockPos: THREE.Vector3;
}

export function buildRoom(): RoomBuild {
  const group = new THREE.Group();
  group.name = "room";
  const mats = makeMaterials();
  const hw = ROOM.width / 2;
  const hd = ROOM.depth / 2;
  const h = ROOM.height;
  const floorMap = createFloorLightmap();
  const westMap = createWallLightmap("west");
  const northMap = createWallLightmap("north");
  const eastMap = createWallLightmap("east");
  const southMap = createWallLightmap("south");

  mats.floor.lightMap = floorMap;
  mats.floor.lightMapIntensity = 1.15;
  mats.plaster.lightMapIntensity = 0.9;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.width, ROOM.depth, 1, 1), mats.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  group.add(floor);

  const ceiling = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM.width, ROOM.depth),
    new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1, lightMap: floorMap, lightMapIntensity: 0.35 }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = h;
  group.add(ceiling);

  const wall = (w: number, d: number, x: number, z: number, map: THREE.Texture) => {
    const mat = mats.plaster.clone();
    mat.userData.kind = "plaster-wall";
    mat.lightMap = map;
    mat.lightMapIntensity = 1;
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, h / 2, z);
    group.add(mesh);
    return mesh;
  };
  wall(ROOM.width, 0.08, 0, -hd, northMap);
  wall(ROOM.width, 0.08, 0, hd, southMap);
  wall(0.08, ROOM.depth, -hw, 0, westMap);
  wall(0.08, ROOM.depth, hw, 0, eastMap);

  const trim = (x: number, z: number, w: number, d: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), mats.trim);
    m.position.set(x, 0.04, z);
    group.add(m);
  };
  trim(0, -hd + 0.05, ROOM.width, 0.03);
  trim(0, hd - 0.05, ROOM.width, 0.03);

  const doorG = door(mats);
  doorG.position.set(-0.55, 0, hd - 0.06);
  group.add(doorG);

  const rack = coatRack(mats);
  rack.position.set(0.75, 0, 1.28);
  group.add(rack);

  const win = windowUnit(mats);
  win.position.set(-hw + 0.05, 1.35, 0.45);
  group.add(win);

  const shelf = bookshelf(mats);
  shelf.position.set(-hw + 0.2, 0, -0.75);
  group.add(shelf);

  const deskG = desk(mats);
  deskG.position.set(-0.75, 0, -1.15);
  group.add(deskG);

  const chair = redArmchair(mats);
  chair.position.set(0.85, 0, -0.5);
  chair.rotation.y = -Math.PI / 2;
  group.add(chair);

  const side = sideTable(mats);
  side.position.set(0.85, 0, -1.05);
  group.add(side);

  const lamp = tableLamp(mats);
  lamp.position.set(0.85, 0.52, -1.05);
  group.add(lamp);

  const tank = aquarium(mats);
  tank.position.set(1.28, 0, -0.15);
  tank.rotation.y = -Math.PI / 2;
  group.add(tank);

  const plant = largePlant(mats);
  plant.position.set(1.12, 0, 0.85);
  group.add(plant);

  const fire = fireplace(mats);
  fire.position.set(0.12, 0, -hd + 0.18);
  group.add(fire);

  const sofaG = sofa(mats);
  sofaG.position.set(0.05, 0, 0.62);
  sofaG.rotation.y = Math.PI;
  group.add(sofaG);

  const table = coffeeTable(mats);
  table.position.set(0.05, 0, 0.08);
  group.add(table);

  const rugMesh = rug(mats);
  rugMesh.position.set(0.05, 0.011, 0.2);
  group.add(rugMesh);

  const clock = wallClock(mats);
  clock.position.set(hw - 0.06, 1.65, 0.55);
  clock.rotation.y = -Math.PI / 2;
  group.add(clock);

  const hemi = new THREE.HemisphereLight(0xfff4e6, 0x4a3c30, 0.55);
  group.add(hemi);

  const lampLight = new THREE.PointLight(0xffc078, 0.7, 2.8);
  lampLight.position.set(0.85, 0.88, -1.05);
  group.add(lampLight);

  const windowLight = new THREE.PointLight(0xcfe8ff, 0.5, 3.2);
  windowLight.position.set(-1.15, 1.45, 0.45);
  group.add(windowLight);

  const fireLight = new THREE.PointLight(0xff7a3a, 0.55, 2.4);
  fireLight.position.set(0.12, 0.55, -1.15);
  group.add(fireLight);

  const lociMarkers = new Map<string, THREE.Group>();
  const lociColliders = new Map<string, THREE.Object3D>();
  LOCI.forEach((locus) => {
    const marker = makeLocusMarker(locus.index);
    marker.position.set(locus.position[0], 0.02, locus.position[2]);
    group.add(marker);
    lociMarkers.set(locus.id, marker);

    const collider = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 12, 8),
      new THREE.MeshBasicMaterial({ visible: false }),
    );
    collider.position.set(locus.position[0], locus.position[1], locus.position[2]);
    collider.name = `locus-${locus.id}`;
    collider.userData.locusId = locus.id;
    group.add(collider);
    lociColliders.set(locus.id, collider);
  });

  return {
    group,
    materials: mats,
    lociMarkers,
    lociColliders,
    lampLight,
    windowLight,
    fireLight,
    windowPos: new THREE.Vector3(-1.7, 1.4, 0.45),
    clockPos: new THREE.Vector3(1.42, 1.65, 0.55),
  };
}

export async function dressRoom(build: RoomBuild, assets: AssetLibrary) {
  await applyPbrMaps(build.materials, assets);
  build.group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    if (mat.userData?.kind === "plaster-wall") {
      mat.map = build.materials.plaster.map;
      mat.normalMap = build.materials.plaster.normalMap;
      mat.color.copy(build.materials.plaster.color);
      mat.needsUpdate = true;
    }
  });

  const swaps: { name: string; url: string; height: number; tint?: number }[] = [
    { name: "armchair", url: FURNITURE_GLB.armchair, height: 0.88, tint: 0xb42318 },
    { name: "sofa", url: FURNITURE_GLB.sofa, height: 0.78 },
    { name: "coffeeTable", url: FURNITURE_GLB.coffeeTable, height: 0.42 },
    { name: "coatRack", url: FURNITURE_GLB.coatRack, height: 1.55 },
  ];

  for (const item of swaps) {
    const existing = build.group.getObjectByName(item.name);
    if (!existing) continue;
    const model = await assets.loadModel(item.url);
    if (!model) continue;
    sitOnPoint(model, item.height);
    if (item.tint) tintStandard(model, item.tint);
    model.name = item.name;
    model.position.copy(existing.position);
    model.rotation.copy(existing.rotation);
    existing.parent?.add(model);
    existing.removeFromParent();
  }
}

function makeLocusMarker(index: number): THREE.Group {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 24),
    new THREE.MeshBasicMaterial({ color: 0x1f4e46, transparent: true, opacity: 0.4, side: THREE.DoubleSide }),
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
    new THREE.CircleGeometry(0.1, 24),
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
    mat.opacity = on ? 0.85 : 0.4;
    g.scale.setScalar(on ? 1.35 : 1);
  });
}
