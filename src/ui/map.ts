import { ROOM } from "../scene/room";
import { LOCI as LOCUS_LIST } from "../study/stimuli";
import type { ObjectItem } from "../study/types";

export interface MapResult {
  el: HTMLElement;
  getAssignments: () => { objectId: string; locusId: string | null }[];
}

export function locationMap(objects: ObjectItem[], initial?: { objectId: string; locusId: string | null }[]): MapResult {
  const assigned = new Map<string, string | null>();
  objects.forEach((o) => assigned.set(o.id, initial?.find((a) => a.objectId === o.id)?.locusId ?? null));
  let selected: string | null = null;

  const wrap = document.createElement("div");
  wrap.className = "map-wrap";

  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "-1.7 -1.7 3.4 3.4");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Top-down map of the room");
  svg.classList.add("room-map");

  const w = ROOM.width;
  const d = ROOM.depth;
  const rect = el("rect", {
    x: String(-w / 2),
    y: String(-d / 2),
    width: String(w),
    height: String(d),
    class: "map-floor",
  });
  svg.appendChild(rect);

  const furniture = [
    { x: -0.75, z: -1.15, w: 1.0, h: 0.55, label: "Desk" },
    { x: 0.05, z: 0.62, w: 1.55, h: 0.72, label: "Sofa" },
    { x: 0.05, z: 0.08, w: 0.9, h: 0.5, label: "Table" },
    { x: 0.12, z: -1.32, w: 1.1, h: 0.32, label: "Fireplace" },
    { x: -1.3, z: -0.75, w: 0.32, h: 0.9, label: "Shelf" },
    { x: 0.85, z: -0.5, w: 0.72, h: 0.7, label: "Armchair" },
    { x: 1.28, z: -0.15, w: 0.32, h: 0.55, label: "Aquarium" },
    { x: 1.12, z: 0.85, w: 0.32, h: 0.32, label: "Plant" },
  ];
  furniture.forEach((f) => {
    svg.appendChild(
      el("rect", {
        x: String(f.x - f.w / 2),
        y: String(f.z - f.h / 2),
        width: String(f.w),
        height: String(f.h),
        class: "map-furniture",
      }),
    );
  });

  const spots = document.createElementNS("http://www.w3.org/2000/svg", "g");
  LOCUS_LIST.forEach((locus) => {
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.style.cursor = "pointer";
    const c = el("circle", {
      cx: String(locus.position[0]),
      cy: String(locus.position[2]),
      r: "0.16",
      class: "map-spot",
      "data-locus": locus.id,
    });
    const t = el("text", {
      x: String(locus.position[0]),
      y: String(locus.position[2] + 0.05),
      class: "map-num",
    });
    t.textContent = String(locus.index);
    g.appendChild(c);
    g.appendChild(t);
    g.addEventListener("click", () => {
      if (!selected) return;
      for (const [oid, lid] of assigned) {
        if (lid === locus.id && oid !== selected) assigned.set(oid, null);
      }
      assigned.set(selected, locus.id);
      selected = null;
      paint();
    });
    spots.appendChild(g);
  });
  svg.appendChild(spots);

  const legend = document.createElement("ol");
  legend.className = "map-legend";
  LOCUS_LIST.forEach((locus) => {
    const li = document.createElement("li");
    li.textContent = `${locus.index} ${locus.name}`;
    legend.appendChild(li);
  });

  const chips = document.createElement("div");
  chips.className = "chips";

  const paint = () => {
    chips.replaceChildren();
    objects.forEach((obj) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      const loc = assigned.get(obj.id);
      const locName = loc ? LOCUS_LIST.find((l) => l.id === loc)?.index : null;
      b.textContent = locName ? `${obj.name} → ${locName}` : obj.name;
      if (selected === obj.id) b.classList.add("is-selected");
      if (loc) b.classList.add("is-placed");
      b.addEventListener("click", () => {
        if (assigned.get(obj.id)) {
          assigned.set(obj.id, null);
          selected = obj.id;
        } else {
          selected = selected === obj.id ? null : obj.id;
        }
        paint();
      });
      chips.appendChild(b);
    });
    svg.querySelectorAll(".map-spot").forEach((node) => {
      const id = (node as SVGElement).dataset.locus;
      const taken = [...assigned.values()].includes(id ?? "");
      node.classList.toggle("is-filled", taken);
    });
  };

  paint();

  const hint = document.createElement("p");
  hint.className = "lede";
  hint.textContent = "Select an object, then tap its spot on the map. Tap the object again to clear it.";

  wrap.append(hint, chips, svg, legend);
  return {
    el: wrap,
    getAssignments: () => objects.map((o) => ({ objectId: o.id, locusId: assigned.get(o.id) ?? null })),
  };
}

function el(tag: string, attrs: Record<string, string>): SVGElement {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}
