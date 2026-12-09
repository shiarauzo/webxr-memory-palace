import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export const FURNITURE_GLB = {
  armchair: "/models/polyhaven/ArmChair_01.glb",
  sofa: "/models/polyhaven/Sofa_01.glb",
  coffeeTable: "/models/polyhaven/CoffeeTable_01.glb",
  bookshelf: "/models/polyhaven/wooden_bookshelf_worn.glb",
  desk: "/models/polyhaven/SchoolDesk_01.glb",
  sideTable: "/models/polyhaven/side_table_01.glb",
  coatRack: "/models/kenney/furniture/coatRackStanding.glb",
  door: "/models/kenney/furniture/doorwayFront.glb",
  lamp: "/models/kenney/furniture/lampRoundTable.glb",
  books: "/models/kenney/furniture/books.glb",
  kenneyPlant: "/models/kenney/furniture/pottedPlant.glb",
} as const;

export const OBJECT_GLB: Record<string, string> = {
  a01: "/models/kenney/food/apple.glb",
  a02: "/models/kenney/furniture/lampRoundTable.glb",
  a03: "/models/kenney/furniture/books.glb",
  a04: "/models/kenney/food/mug.glb",
  a05: "/models/polyhaven/alarm_clock_01.glb",
  a06: "/models/polyhaven/calathea_orbifolia_01.glb",
  a10: "/models/kenney/food/soda-bottle.glb",
  b01: "/models/kenney/food/banana.glb",
  b04: "/models/kenney/food/plate.glb",
  b05: "/models/polyhaven/Camera_01.glb",
  b08: "/models/polyhaven/fishermans_hat.glb",
  b10: "/models/kenney/food/glass.glb",
  b11: "/models/polyhaven/cross_pein_hammer.glb",
  b12: "/models/polyhaven/digital_wrist_watch.glb",
};

export const TEXTURES = {
  woodDiff: "/textures/wood_floor_diff.ktx2",
  woodNor: "/textures/wood_floor_nor.ktx2",
  woodArm: "/textures/wood_floor_arm.ktx2",
  plasterDiff: "/textures/painted_plaster_wall_diff.ktx2",
  plasterNor: "/textures/painted_plaster_wall_nor.ktx2",
  plasterArm: "/textures/painted_plaster_wall_arm.ktx2",
  brickDiff: "/textures/red_brick_03_diff.ktx2",
  brickNor: "/textures/red_brick_03_nor.ktx2",
  brickArm: "/textures/red_brick_03_arm.ktx2",
};

export class AssetLibrary {
  private gltf = new GLTFLoader();
  private ktx2 = new KTX2Loader();
  private cache = new Map<string, THREE.Group>();
  private texCache = new Map<string, THREE.Texture>();
  ready = false;

  constructor() {
    this.gltf.setMeshoptDecoder(MeshoptDecoder);
  }

  init(renderer: THREE.WebGLRenderer) {
    this.ktx2.setTranscoderPath("/basis/");
    this.ktx2.detectSupport(renderer);
    this.gltf.setKTX2Loader(this.ktx2);
    this.ready = true;
  }

  async loadModel(url: string): Promise<THREE.Group | null> {
    if (this.cache.has(url)) return this.cache.get(url)!.clone(true);
    try {
      const gltf = await this.gltf.loadAsync(url);
      const root = gltf.scene;
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.isMesh) {
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (m instanceof THREE.MeshStandardMaterial) {
              m.envMapIntensity = 0.35;
              m.needsUpdate = true;
            }
          });
        }
      });
      this.cache.set(url, root);
      return root.clone(true);
    } catch {
      return null;
    }
  }

  async loadTexture(url: string, colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace): Promise<THREE.Texture | null> {
    if (this.texCache.has(url)) return this.texCache.get(url)!;
    try {
      const tex = await this.ktx2.loadAsync(url);
      tex.colorSpace = colorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      this.texCache.set(url, tex);
      return tex;
    } catch {
      return null;
    }
  }
}

export function sitOnPoint(root: THREE.Object3D, targetHeight: number) {
  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const h = Math.max(size.y, 0.001);
  const scale = targetHeight / h;
  root.scale.multiplyScalar(scale);
  box.setFromObject(root);
  root.position.y -= box.min.y;
}

export function tintStandard(root: THREE.Object3D, color: number) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => {
      if (m instanceof THREE.MeshStandardMaterial) m.color.set(color);
    });
  });
}
