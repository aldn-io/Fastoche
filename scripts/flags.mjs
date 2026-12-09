/**
 * Fetches each country's flag in its real proportions: the file Wikidata gives as its flag (P41),
 * from Wikimedia Commons, as a PNG of a set width.
 *   node scripts/flags.mjs
 * Writes public/pictures/flags/<code>.png and scripts/flags.json, which pictures.mjs reads: the
 * proportions, and who to credit when the flag is not in the public domain. Run pictures.mjs after.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { PNG } from "pngjs";
import { COUNTRIES } from "./countries.mjs";

const root = new URL("../", import.meta.url).pathname;
const HEADERS = { "User-Agent": "FastocheBuilder/1.0 (https://github.com/aldn-io/Fastoche)" };
/** Wide enough for the largest screen it shows on, at twice its pixels. */
const WIDTH = 640;

async function get(url, as = "json") {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.ok) return as === "json" ? res.json() : Buffer.from(await res.arrayBuffer());
    if (tries === 4) throw new Error(`${res.status} ${url}`);
    await new Promise((r) => setTimeout(r, 2000 * (tries + 1)));
  }
}

const query = `SELECT ?code ?flag WHERE { ?c wdt:P297 ?code; wdt:P41 ?flag; wdt:P31 wd:Q3624078. }`;
const sparql = await get(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(query)}`);
/** Not found as a "sovereign state" there: the Vatican, and Denmark, which is a kingdom of three countries. */
const EXTRA = { va: "Flag of Vatican City State - 2023 version.svg", dk: "Flag of Denmark.svg" };
const files = { ...EXTRA };
for (const { code, flag } of sparql.results.bindings) {
  const c = code.value.toLowerCase();
  const file = decodeURIComponent(flag.value.split("/").pop());
  if (COUNTRIES.includes(c) && !files[c]) files[c] = file;
}
const missing = COUNTRIES.filter((c) => !files[c]);
if (missing.length) throw new Error(`No flag for ${missing}`);

/** Who made it and under what licence, read from its page; no HTML. */
const text = (html = "") => html.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();

const flags = {};
const codes = Object.keys(files).sort();
for (let i = 0; i < codes.length; i += 40) {
  const batch = codes.slice(i, i + 40);
  const titles = batch.map((c) => `File:${files[c]}`).join("|");
  const api = await get(
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo" +
      `&iiprop=url|size|extmetadata&iiurlwidth=${WIDTH}&titles=${encodeURIComponent(titles)}`,
  );
  const pages = Object.values(api.query.pages);
  const normal = Object.fromEntries((api.query.normalized ?? []).map((n) => [n.from, n.to]));
  for (const c of batch) {
    const title = normal[`File:${files[c]}`] ?? `File:${files[c]}`;
    const page = pages.find((p) => p.title === title);
    const info = page?.imageinfo?.[0];
    if (!info) throw new Error(`Not on Commons: ${c} ${files[c]}`);
    const meta = info.extmetadata;
    const licence = text(meta.LicenseShortName?.value);
    flags[c] = {
      thumb: info.thumburl,
      ratio: Math.round((info.width / info.height) * 1000) / 1000,
      file: info.descriptionurl,
      ...(/public domain|^PD|CC0/i.test(licence) ? {} : { licence, author: text(meta.Artist?.value) }),
    };
  }
}

const dir = root + "public/pictures/flags/";
rmSync(dir, { recursive: true, force: true });
mkdirSync(dir, { recursive: true });
/** Not a rectangle: CSS cannot frame it, so the frame is drawn into the picture. */
const BARE = ["np"];
/** The frame, in the picture's pixels: about the 6 CSS pixels of the others' once shown. */
const RIM = 19;
const CREME = [0xf6, 0xf3, 0xea];

/** Grows the shape by RIM pixels all round, in cream, its corners rounded, and draws it on top. */
function rim(bytes) {
  const src = PNG.sync.read(bytes);
  const out = new PNG({ width: src.width + 2 * RIM, height: src.height + 2 * RIM });
  const alpha = (x, y) =>
    x < 0 || y < 0 || x >= src.width || y >= src.height ? 0 : src.data[(y * src.width + x) * 4 + 3];
  for (let y = 0; y < out.height; y++)
    for (let x = 0; x < out.width; x++) {
      // How far the nearest solid pixel is, for an edge that fades over one pixel.
      let near = Infinity;
      for (let dy = -RIM - 1; dy <= RIM + 1; dy++)
        for (let dx = -RIM - 1; dx <= RIM + 1; dx++)
          if (dx * dx + dy * dy < near && alpha(x - RIM + dx, y - RIM + dy) > 127) near = dx * dx + dy * dy;
      const cover = Math.max(0, Math.min(1, RIM + 0.5 - Math.sqrt(near)));
      const i = (y * out.width + x) * 4;
      const a = alpha(x - RIM, y - RIM) / 255;
      const j = ((y - RIM) * src.width + (x - RIM)) * 4;
      for (let k = 0; k < 3; k++) out.data[i + k] = a ? src.data[j + k] * a + CREME[k] * (1 - a) : CREME[k];
      out.data[i + 3] = Math.round(255 * Math.max(a, cover));
    }
  return { bytes: PNG.sync.write(out), ratio: Math.round((out.width / out.height) * 1000) / 1000 };
}

for (const c of codes) {
  let bytes = await get(flags[c].thumb, "bytes");
  if (BARE.includes(c)) ({ bytes, ratio: flags[c].ratio } = rim(bytes));
  writeFileSync(dir + `${c}.png`, bytes);
  delete flags[c].thumb;
}
writeFileSync(root + "scripts/flags.json", JSON.stringify(flags, null, 2) + "\n");
const credited = codes.filter((c) => flags[c].licence);
console.log(`${codes.length} flags. Not in the public domain: ${credited.map((c) => `${c} (${flags[c].licence})`).join(", ") || "none"}.`);
