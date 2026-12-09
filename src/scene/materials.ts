import * as THREE from "three";
import { TEXTURES, type AssetLibrary } from "./assets";

export interface RoomMaterials {
  plaster: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  darkWood: THREE.MeshStandardMaterial;
  floor: THREE.MeshStandardMaterial;
  redFabric: THREE.MeshStandardMaterial;
  sofaFabric: THREE.MeshStandardMaterial;
  brick: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  trim: THREE.MeshStandardMaterial;
  shade: THREE.MeshStandardMaterial;
  metal: THREE.MeshStandardMaterial;
  plant: THREE.MeshStandardMaterial;
  soil: THREE.MeshStandardMaterial;
  fire: THREE.MeshStandardMaterial;
  rug: THREE.MeshStandardMaterial;
}

export function makeMaterials(): RoomMaterials {
  const std = (color: number, extras: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.82, metalness: 0.04, ...extras });

  return {
    plaster: std(0xe7dcc8, { roughness: 0.92 }),
    wood: std(0x8a5a32, { roughness: 0.72 }),
    darkWood: std(0x3f2a1c, { roughness: 0.78 }),
    floor: std(0xa06b3c, { roughness: 0.7 }),
    redFabric: std(0xb42318, { roughness: 0.9 }),
    sofaFabric: std(0xc4b49a, { roughness: 0.88 }),
    brick: std(0x8a4a36, { roughness: 0.9 }),
    glass: std(0xcfe4ea, { roughness: 0.08, metalness: 0.15, transparent: true, opacity: 0.28 }),
    water: std(0x3a7ca5, { roughness: 0.12, metalness: 0.05, transparent: true, opacity: 0.45 }),
    trim: std(0xd4c4aa, { roughness: 0.85 }),
    shade: std(0xf3d9a4, { emissive: 0xe8b15a, emissiveIntensity: 0.55, roughness: 0.6, side: THREE.DoubleSide }),
    metal: std(0x8a9096, { roughness: 0.35, metalness: 0.65 }),
    plant: std(0x2f6b3a, { roughness: 0.7 }),
    soil: std(0x3a2a1c, { roughness: 1 }),
    fire: std(0xff6a2a, { emissive: 0xff5a12, emissiveIntensity: 0.85, roughness: 0.6 }),
    rug: std(0x5e3a2a, { roughness: 0.95 }),
  };
}

export async function applyPbrMaps(mats: RoomMaterials, assets: AssetLibrary) {
  const woodDiff = await assets.loadTexture(TEXTURES.woodDiff, THREE.SRGBColorSpace);
  const woodNor = await assets.loadTexture(TEXTURES.woodNor, THREE.LinearSRGBColorSpace);
  const woodArm = await assets.loadTexture(TEXTURES.woodArm, THREE.LinearSRGBColorSpace);
  if (woodDiff) {
    woodDiff.repeat.set(4, 4);
    mats.floor.map = woodDiff;
    mats.wood.map = woodDiff;
  }
  if (woodNor) {
    woodNor.repeat.set(4, 4);
    mats.floor.normalMap = woodNor;
    mats.wood.normalMap = woodNor;
  }
  if (woodArm) {
    woodArm.repeat.set(4, 4);
    mats.floor.aoMap = woodArm;
    mats.floor.roughnessMap = woodArm;
    mats.floor.metalnessMap = woodArm;
  }

  const plasterDiff = await assets.loadTexture(TEXTURES.plasterDiff, THREE.SRGBColorSpace);
  const plasterNor = await assets.loadTexture(TEXTURES.plasterNor, THREE.LinearSRGBColorSpace);
  if (plasterDiff) {
    plasterDiff.repeat.set(2, 2);
    mats.plaster.map = plasterDiff;
    mats.plaster.color.set(0xffffff);
  }
  if (plasterNor) {
    plasterNor.repeat.set(2, 2);
    mats.plaster.normalMap = plasterNor;
  }

  const brickDiff = await assets.loadTexture(TEXTURES.brickDiff, THREE.SRGBColorSpace);
  const brickNor = await assets.loadTexture(TEXTURES.brickNor, THREE.LinearSRGBColorSpace);
  if (brickDiff) {
    brickDiff.repeat.set(1.6, 1.2);
    mats.brick.map = brickDiff;
    mats.brick.color.set(0xffffff);
  }
  if (brickNor) {
    brickNor.repeat.set(1.6, 1.2);
    mats.brick.normalMap = brickNor;
  }

  Object.values(mats).forEach((m) => {
    m.needsUpdate = true;
  });
}
