import type { WebGLRenderer } from "three";
import type { Object3D } from "three";
import { Mesh } from "three";

export interface PerfSnapshot {
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  meshCount: number;
  estimatedTextureBytes: number;
}

export function countMeshes(root: Object3D): { meshes: number; triangles: number } {
  let meshes = 0;
  let triangles = 0;
  root.traverse((obj) => {
    const mesh = obj as Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    meshes += 1;
    const index = mesh.geometry.index;
    const pos = mesh.geometry.getAttribute("position");
    if (index) triangles += index.count / 3;
    else if (pos) triangles += pos.count / 3;
  });
  return { meshes, triangles };
}

export function snapshotPerf(renderer: WebGLRenderer, root: Object3D): PerfSnapshot {
  const info = renderer.info;
  const counted = countMeshes(root);
  const texCount = info.memory.textures;
  // GPU estimate after KTX2 ETC1S: ~0.5 bpp with mipmaps ≈ 0.67 bytes/texel at 1024².
  const estimatedTextureBytes = texCount * 1024 * 1024 * 0.67;
  return {
    drawCalls: info.render.calls,
    triangles: info.render.triangles || Math.round(counted.triangles),
    geometries: info.memory.geometries,
    textures: texCount,
    meshCount: counted.meshes,
    estimatedTextureBytes,
  };
}

export function formatPerf(p: PerfSnapshot): string {
  const mb = (p.estimatedTextureBytes / (1024 * 1024)).toFixed(1);
  return `draw calls ${p.drawCalls}, triangles ${p.triangles}, meshes ${p.meshCount}, textures ${p.textures} (~${mb} MB GPU est.)`;
}
