#!/usr/bin/env node
/**
 * Download CC0 models/textures and compress them (Meshopt + KTX2).
 * Run: node scripts/fetch-assets.mjs
 */
import { spawn } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, writeFile, access } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL("..", import.meta.url)));
const tmp = join(root, ".cache/assets");
const outModels = join(root, "public/models");
const outTex = join(root, "public/textures");
const ktxBin = "/tmp/KTX-Software-4.4.0-Linux-x86_64/bin";
const ktxLib = "/tmp/KTX-Software-4.4.0-Linux-x86_64/lib";

const PH_FURNITURE = [
  "ArmChair_01",
  "Sofa_01",
  "CoffeeTable_01",
  "wooden_bookshelf_worn",
  "SchoolDesk_01",
  "side_table_01",
];

const PH_OBJECTS = [
  "alarm_clock_01",
  "Camera_01",
  "digital_wrist_watch",
  "cross_pein_hammer",
  "fishermans_hat",
  "calathea_orbifolia_01",
];

const PH_TEXTURES = ["wood_floor", "painted_plaster_wall", "red_brick_03"];

const KENNEY = [
  ["food", "apple.glb"],
  ["food", "banana.glb"],
  ["food", "mug.glb"],
  ["food", "plate.glb"],
  ["food", "glass.glb"],
  ["food", "soda-bottle.glb"],
  ["food", "cup-coffee.glb"],
  ["furniture", "books.glb"],
  ["furniture", "lampRoundTable.glb"],
  ["furniture", "pottedPlant.glb"],
  ["furniture", "coatRackStanding.glb"],
  ["furniture", "doorwayFront.glb"],
];

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function download(url, dest) {
  await mkdir(dirname(dest), { recursive: true });
  if (await exists(dest)) return dest;
  const res = await fetch(url, { headers: { "User-Agent": "webxr-memory-palace-asset-fetch" } });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  await pipeline(res.body, createWriteStream(dest));
  return dest;
}

function run(cmd, args, opts = {}) {
  return new Promise((resolveP, reject) => {
    const child = spawn(cmd, args, {
      stdio: "inherit",
      env: {
        ...process.env,
        PATH: `${ktxBin}:${process.env.PATH}`,
        LD_LIBRARY_PATH: `${ktxLib}:${process.env.LD_LIBRARY_PATH ?? ""}`,
      },
      ...opts,
    });
    child.on("exit", (code) => (code === 0 ? resolveP() : reject(new Error(`${cmd} ${args.join(" ")} -> ${code}`))));
  });
}

async function phFiles(id) {
  const res = await fetch(`https://api.polyhaven.com/files/${id}`);
  if (!res.ok) throw new Error(`files ${id}: ${res.status}`);
  return res.json();
}

async function fetchPhGltf(id) {
  const destGlb = join(outModels, "polyhaven", `${id}.glb`);
  if (await exists(destGlb)) return destGlb;
  const files = await phFiles(id);
  if (!files.gltf?.["1k"]?.gltf) throw new Error(`no 1k gltf for ${id}`);
  const pack = files.gltf["1k"].gltf;
  const dir = join(tmp, "ph", id);
  await mkdir(dir, { recursive: true });
  const gltfPath = join(dir, `${id}.gltf`);
  await download(pack.url, gltfPath);
  for (const [rel, info] of Object.entries(pack.include ?? {})) {
    await download(info.url, join(dir, rel));
  }
  const rawGlb = join(dir, `${id}.glb`);
  await run("npx", ["gltf-transform", "copy", gltfPath, rawGlb]);
  await mkdir(dirname(destGlb), { recursive: true });
  await compressGlb(rawGlb, destGlb);
  return destGlb;
}

async function compressGlb(raw, dest) {
  const mid = raw.replace(/\.glb$/i, ".etc1s.glb");
  await run("npx", ["gltf-transform", "etc1s", raw, mid, "--quality", "96", "--resize", "1024", "--jobs", "2"]);
  await run("npx", ["gltf-transform", "meshopt", mid, dest, "--level", "medium"]);
}

async function fetchPhTexture(id) {
  const files = await phFiles(id);
  const maps = [
    ["diff", files.Diffuse?.["1k"]?.jpg],
    ["nor", files.nor_gl?.["1k"]?.jpg],
    ["arm", files.arm?.["1k"]?.jpg],
  ];
  await mkdir(outTex, { recursive: true });
  for (const [kind, info] of maps) {
    if (!info?.url) continue;
    const jpg = join(tmp, "tex", `${id}_${kind}.jpg`);
    const ktx = join(outTex, `${id}_${kind}.ktx2`);
    if (await exists(ktx)) continue;
    await download(info.url, jpg);
    const args = ["--t2", "--2d", "--genmipmap", "--encode", "etc1s", "--clevel", "2", "--qlevel", "128"];
    if (kind === "diff") args.push("--assign_oetf", "srgb");
    else args.push("--assign_oetf", "linear");
    args.push(ktx, jpg);
    await run("toktx", args);
  }
}

async function fetchKenney() {
  const colormapFood = "https://raw.githubusercontent.com/shorepine/kenney/main/3d/food/Textures/colormap.png";
  const colormapFurn = "https://raw.githubusercontent.com/shorepine/kenney/main/3d/furniture/Textures/colormap.png";
  try {
    await download(colormapFood, join(outModels, "kenney/food/Textures/colormap.png"));
  } catch (e) {
    console.warn("food colormap", e.message);
  }
  try {
    await download(colormapFurn, join(outModels, "kenney/furniture/Textures/colormap.png"));
  } catch (e) {
    console.warn("furniture colormap", e.message);
  }
  for (const [kit, file] of KENNEY) {
    const url = `https://raw.githubusercontent.com/shorepine/kenney/main/3d/${kit}/${file}`;
    const raw = join(tmp, "kenney", kit, file);
    const dest = join(outModels, "kenney", kit, file);
    if (await exists(dest)) continue;
    await download(url, raw);
    await mkdir(dirname(dest), { recursive: true });
    try {
      await compressGlb(raw, dest);
    } catch (e) {
      console.warn("optimize failed, copying raw", file, e.message);
      await download(url, dest);
    }
  }
}

const credits = [];

async function main() {
  await mkdir(tmp, { recursive: true });
  await mkdir(outModels, { recursive: true });
  await mkdir(outTex, { recursive: true });

  for (const id of PH_TEXTURES) {
    console.log("texture", id);
    await fetchPhTexture(id);
    credits.push({
      name: id.replaceAll("_", " "),
      author: "Poly Haven contributors",
      source: `https://polyhaven.com/a/${id}`,
      license: "CC0 1.0",
      usedFor: "Room PBR textures (KTX2)",
    });
  }

  for (const id of PH_FURNITURE) {
    console.log("furniture", id);
    await fetchPhGltf(id);
    credits.push({
      name: id.replaceAll("_", " "),
      author: "Poly Haven contributors",
      source: `https://polyhaven.com/a/${id}`,
      license: "CC0 1.0",
      usedFor: "Room furniture (Meshopt + KTX2 glb)",
    });
  }

  for (const id of PH_OBJECTS) {
    console.log("object", id);
    await fetchPhGltf(id);
    credits.push({
      name: id.replaceAll("_", " "),
      author: "Poly Haven contributors",
      source: `https://polyhaven.com/a/${id}`,
      license: "CC0 1.0",
      usedFor: "Study object (Meshopt + KTX2 glb)",
    });
  }

  console.log("kenney");
  await fetchKenney();
  credits.push({
    name: "Food Kit and Furniture Kit (selected models)",
    author: "Kenney",
    source: "https://kenney.nl/assets",
    license: "CC0 1.0",
    usedFor: "Study objects and coat rack / door / lamp / books / plant",
  });

  await writeFile(join(outModels, "credits.json"), JSON.stringify(credits, null, 2));
  console.log("done");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
