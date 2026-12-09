import * as THREE from "three";

export interface WrapMeasure {
  (text: string): number;
}

export function wrapText(text: string, maxWidth: number, measure: WrapMeasure): string[] {
  const paragraphs = text.split("\n");
  const lines: string[] = [];

  const splitLongWord = (word: string): string[] => {
    if (measure(word) <= maxWidth) return [word];
    const chunks: string[] = [];
    let chunk = "";
    for (const ch of word) {
      const next = chunk + ch;
      if (measure(next) <= maxWidth || chunk.length === 0) {
        chunk = next;
      } else {
        chunks.push(chunk);
        chunk = ch;
      }
    }
    if (chunk) chunks.push(chunk);
    return chunks;
  };

  for (const paragraph of paragraphs) {
    if (paragraph === "") {
      lines.push("");
      continue;
    }
    const words = paragraph.split(/\s+/).filter(Boolean);
    let line = "";
    for (const word of words) {
      const pieces = splitLongWord(word);
      for (const piece of pieces) {
        const test = line ? `${line} ${piece}` : piece;
        if (measure(test) <= maxWidth) {
          line = test;
        } else {
          if (line) lines.push(line);
          line = piece;
        }
      }
    }
    if (line) lines.push(line);
  }
  return lines.length ? lines : [""];
}

export function monospaceMeasure(charWidth: number) {
  return (text: string) => text.length * charWidth;
}

export interface PanelOptions {
  title: string;
  body: string;
  widthM?: number;
  maxHeightM?: number;
  padding?: number;
  fontSize?: number;
  titleSize?: number;
}

export interface TextPanel {
  group: THREE.Group;
  mesh: THREE.Mesh;
  canvas: HTMLCanvasElement;
  setText: (title: string, body: string) => void;
  dispose: () => void;
}

/**
 * World-space panel that wraps and auto-sizes so long strings are never clipped.
 * Used in VR instead of a single-line fillText plate.
 */
export function createTextPanel(options: PanelOptions): TextPanel {
  const widthM = options.widthM ?? 1.15;
  const padding = options.padding ?? 48;
  const fontSize = options.fontSize ?? 36;
  const titleSize = options.titleSize ?? 44;
  const pxWidth = 1024;
  const lineHeight = Math.round(fontSize * 1.35);
  const titleHeight = Math.round(titleSize * 1.4);

  const canvas = document.createElement("canvas");
  canvas.width = pxWidth;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2d context");

  const tex = new THREE.CanvasTexture(canvas);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.colorSpace = THREE.SRGBColorSpace;

  const material = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const geometry = new THREE.PlaneGeometry(widthM, 0.6);
  const mesh = new THREE.Mesh(geometry, material);
  const group = new THREE.Group();
  group.add(mesh);

  const maxHeightM = options.maxHeightM ?? 1.4;

  const draw = (title: string, body: string) => {
    ctx.font = `600 ${titleSize}px "IBM Plex Sans", sans-serif`;
    const measureTitle = (s: string) => ctx.measureText(s).width;
    ctx.font = `500 ${fontSize}px "IBM Plex Sans", sans-serif`;
    const measureBody = (s: string) => ctx.measureText(s).width;
    const inner = pxWidth - padding * 2;

    const titleLines = wrapText(title, inner, measureTitle);
    const bodyLines = wrapText(body, inner, measureBody);

    const contentH =
      padding + titleLines.length * titleHeight + 18 + bodyLines.length * lineHeight + padding;
    const height = Math.max(256, Math.min(1536, contentH));
    canvas.height = height;
    canvas.width = pxWidth;

    ctx.fillStyle = "rgba(28, 25, 23, 0.92)";
    roundRect(ctx, 0, 0, pxWidth, height, 36);
    ctx.fill();

    ctx.fillStyle = "#f8f4ee";
    ctx.textBaseline = "top";
    ctx.font = `600 ${titleSize}px "IBM Plex Sans", sans-serif`;
    titleLines.forEach((line, i) => {
      ctx.fillText(line, padding, padding + i * titleHeight);
    });

    ctx.fillStyle = "#e7e0d6";
    ctx.font = `500 ${fontSize}px "IBM Plex Sans", sans-serif`;
    const bodyTop = padding + titleLines.length * titleHeight + 18;
    bodyLines.forEach((line, i) => {
      ctx.fillText(line, padding, bodyTop + i * lineHeight);
    });

    tex.needsUpdate = true;

    const aspect = height / pxWidth;
    let hM = widthM * aspect;
    if (hM > maxHeightM) hM = maxHeightM;
    mesh.geometry.dispose();
    mesh.geometry = new THREE.PlaneGeometry(widthM, hM);
  };

  draw(options.title, options.body);

  return {
    group,
    mesh,
    canvas,
    setText: draw,
    dispose: () => {
      geometry.dispose();
      material.dispose();
      tex.dispose();
    },
  };
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function createNameplate(name: string): THREE.Group {
  const panel = createTextPanel({
    title: name,
    body: "",
    widthM: 0.55,
    fontSize: 40,
    titleSize: 52,
    padding: 36,
  });
  panel.group.userData.panel = panel;
  return panel.group;
}
