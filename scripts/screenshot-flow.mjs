import puppeteer from "puppeteer-core";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";

const base = process.env.BASE_URL || "http://127.0.0.1:5173";
const out = resolve("docs/screenshots");
await mkdir(out, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || "/usr/bin/google-chrome-stable",
  headless: true,
  args: [
    "--no-sandbox",
    "--use-gl=angle",
    "--use-angle=swiftshader-webgl",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--window-size=1400,900",
  ],
  defaultViewport: { width: 1400, height: 900 },
});
const page = await browser.newPage();
page.setDefaultTimeout(40000);

async function shot(name) {
  await page.screenshot({ path: resolve(out, name), type: "png" });
  console.log("saved", name);
}

async function clickButton(label) {
  await page.evaluate((text) => {
    const b = [...document.querySelectorAll("button")].find((el) => el.textContent.trim() === text);
    if (!b) throw new Error("missing button " + text);
    b.click();
  }, label);
}

function hud() {
  return page.evaluate(() => document.querySelector(".hud p")?.textContent ?? "");
}

await page.goto(`${base}/?fast=1`, { waitUntil: "networkidle0" });
await shot("01-home.png");

await page.click("#code");
await page.keyboard.type("P03");
await clickButton("Continue");
await page.waitForSelector("h1");
await shot("02-consent.png");

await page.evaluate(() => {
  document.querySelectorAll('input[type="checkbox"]').forEach((el) => {
    if (!el.checked) el.click();
  });
});
await clickButton("Start");
await page.waitForSelector("h1");
await shot("03-brief.png");
await clickButton("Continue");
await page.waitForSelector("h1");
await shot("04-intro-2d.png");
await clickButton("Open the room");

await page.waitForSelector("canvas");
await new Promise((r) => setTimeout(r, 4500));
await shot("05-encoding-ready.png");

await clickButton("Ready");
await page.waitForFunction(() => typeof window.__mpActivate === "function");

for (let n = 1; n <= 12; n += 1) {
  await page.waitForFunction(
    (spot) => (document.querySelector(".hud p")?.textContent ?? "").includes(`spot ${spot} of 12`),
    { timeout: 15000 },
    n,
  );
  await page.evaluate(() => window.__mpActivate?.());
  await page.waitForFunction(
    () => (document.querySelector(".hud p")?.textContent ?? "").includes("Memorize"),
    { timeout: 15000 },
  );
  if (n === 1 || n === 6 || n === 9) {
    await new Promise((r) => setTimeout(r, 250));
    await shot(n === 1 ? "06-encoding-locus.png" : `06-encoding-locus-${n}.png`);
  }
  await page.evaluate(() => window.__mpSkip?.());
  console.log("locus", n, await hud());
}

await page.waitForSelector("textarea", { timeout: 20000 });
await shot("07-free-recall.png");
await page.type("textarea", "apple\nlamp\nbook");
await clickButton("Continue");
await page.waitForSelector(".room-map");
await shot("08-location-map.png");
await clickButton("Continue");
await page.waitForSelector('input[type="range"]');
await shot("09-nasa-tlx.png");
await clickButton("Continue");
await page.waitForSelector(".ssq-item");
await shot("10-ssq.png");
await clickButton("Continue");
await page.waitForSelector("h1");
await shot("11-between.png");

await clickButton("Start the second room");
await page.waitForSelector("h1");
await shot("12-intro-vr.png");
await clickButton("Open the VR room");
await page.waitForSelector("canvas");
await new Promise((r) => setTimeout(r, 4500));
await shot("19-vr-encoding-gate.png");

await page.goto(`${base}/day7`);
await page.waitForSelector("#code");
await shot("13-day7-home.png");
await page.goto(`${base}/data`);
await page.waitForSelector("h1");
await shot("17-data.png");

await browser.close();
console.log("done");
