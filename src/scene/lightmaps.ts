import * as THREE from "three";

const SIZE = 512;

function paintRadial(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
  g.addColorStop(0, color);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, SIZE, SIZE);
}

/**
 * Baked-looking lightmaps. UV: u = (x + width/2) / width, v = (z + depth/2) / depth.
 * Window is west (u ~ 0), fireplace north (v ~ 0), lamp east-north.
 */
export function createFloorLightmap(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#3a342c";
  ctx.fillRect(0, 0, SIZE, SIZE);

  // Window wash from the west wall.
  const window = ctx.createLinearGradient(0, 0, SIZE * 0.55, 0);
  window.addColorStop(0, "rgba(190, 214, 230, 0.85)");
  window.addColorStop(0.45, "rgba(190, 214, 230, 0.18)");
  window.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = window;
  ctx.fillRect(0, SIZE * 0.28, SIZE * 0.55, SIZE * 0.28);

  // Lit lamp on the side table (east, north of centre).
  paintRadial(ctx, SIZE * 0.78, SIZE * 0.18, SIZE * 0.28, "rgba(255, 196, 120, 0.7)");
  // Fireplace on the north wall.
  paintRadial(ctx, SIZE * 0.52, SIZE * 0.06, SIZE * 0.22, "rgba(255, 140, 70, 0.55)");
  // Soft ceiling bounce in the middle.
  paintRadial(ctx, SIZE * 0.5, SIZE * 0.48, SIZE * 0.42, "rgba(255, 236, 214, 0.22)");

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWallLightmap(kind: "west" | "north" | "east" | "south"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#cbbba6";
  ctx.fillRect(0, 0, SIZE, SIZE);

  if (kind === "west") {
    const g = ctx.createRadialGradient(SIZE * 0.5, SIZE * 0.42, 10, SIZE * 0.5, SIZE * 0.42, SIZE * 0.55);
    g.addColorStop(0, "rgba(255, 252, 245, 1)");
    g.addColorStop(0.35, "rgba(210, 226, 235, 0.7)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, SIZE, SIZE);
  }
  if (kind === "north") {
    paintRadial(ctx, SIZE * 0.5, SIZE * 0.72, SIZE * 0.32, "rgba(255, 150, 80, 0.55)");
  }
  if (kind === "east") {
    paintRadial(ctx, SIZE * 0.5, SIZE * 0.2, SIZE * 0.35, "rgba(255, 200, 130, 0.28)");
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
