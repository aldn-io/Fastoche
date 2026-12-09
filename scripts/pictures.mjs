/**
 * Builds the rounds of « Images » that need no photo: a flag, or a country's outline, to name.
 *   node scripts/pictures.mjs
 * Writes public/pictures/{flags,shapes}/<code>.svg and src/game/questions/images.json. Flags come
 * from flag-icons (MIT), outlines from world-atlas (Natural Earth, public domain).
 */
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const root = new URL("../", import.meta.url).pathname;
const read = (path) => JSON.parse(readFileSync(root + path, "utf8"));

/** The UN's members, and the Vatican. */
const COUNTRIES = `af al dz ad ao ag ar am au at az bs bh bd bb by be bz bj bt bo ba bw br bn bg bf bi cv kh cm ca cf
  td cl cn co km cg cd cr ci hr cu cy cz dk dj dm do ec eg sv gq er ee sz et fj fi fr ga gm ge de gh gr gd gt gn gw gy ht
  hn hu is in id ir iq ie il it jm jp jo kz ke ki kp kr kw kg la lv lb ls lr ly li lt lu mg mw my mv ml mt mh mr mu mx fm
  md mc mn me ma mz mm na nr np nl nz ni ne ng mk no om pk pw pa pg py pe ph pl pt qa ro ru rw kn lc vc ws sm st sa sn rs
  sc sl sg sk si sb so za ss es lk sd sr se ch sy tj tz th tl tg to tt tn tr tm tv ug ua ae gb us uy uz vu ve vn ye zm zw
  va`.split(/\s+/);

/** How well known a country is, from 1 (everyone) to 5. Its flag is played at that level. */
const FAME = {
  1: "fr us gb it de es jp ca br ch be cn",
  2: "pt gr nl se no dk ie at pl ru in au ar mx kr tr ma dz tn za il lu fi",
  3: "cz hu ro ua hr is cl co pe ve cu jm sn ci cm ng ke sa ir iq th vn id ph nz pk sy lb mc eg",
  4: `bg rs si sk ee lv lt by md al ba me mk cy mt ad li sm va kz mn np bd lk my sg kh la mm kp af jo kw qa ae
    ye om et gh ml mg tz ug cd ao bo ec py uy cr pa do ht ga cg ne bf td ly sd so rw tw ge am az uz bt`,
};
/** An outline is harder than a flag, but some are the first thing known of a country. */
const SHAPE_LEVEL = { it: 1, fr: 1, us: 1, au: 1, br: 2, gb: 2, es: 2, jp: 2, cl: 2, in: 2, ca: 2, ru: 2, de: 2, gr: 3, nz: 3, is: 3, mg: 3, ch: 3, pt: 3, ie: 3, cu: 3, kr: 4 };

/** Flags told apart by one detail: each other's best wrong answers. */
const LOOKALIKES = [
  "td ro ad md", "id mc pl sg", "nl lu ru fr", "ie ci it", "nz au", "no is dk fi se", "sn ml gn cm",
  "co ec ve", "sv ni hn gt", "ar uy gr", "si sk ru rs hr", "ht li", "ye eg sy iq sd", "jo sd kw ae",
  "be de", "at lv lb", "hu it bg ir", "bo gh lt et", "ga lt rw", "qa bh", "tn tr", "my us lr", "cr th",
  "cl cz cu", "ng it ie", "ma vn", "ke mw ss", "jp bd pw", "kp kr", "in ne ie",
].map((g) => g.split(" "));

const level = (code) => Number(Object.keys(FAME).find((l) => FAME[l].split(/\s+/).includes(code)) ?? 5);

// Names
const FR = new Intl.DisplayNames("fr", { type: "region" });
const EN = new Intl.DisplayNames("en", { type: "region" });
const FR_NAMES = { cd: "RD Congo", cg: "Congo", mm: "Birmanie", va: "Vatican", ci: "Côte d'Ivoire", sv: "Salvador", fm: "Micronésie", vn: "Vietnam", sb: "îles Salomon", mh: "îles Marshall" };
const EN_NAMES = { cd: "DR Congo", cg: "Congo", mm: "Myanmar", va: "Vatican City", ci: "Ivory Coast", fm: "Micronesia", tr: "Turkey", cz: "Czech Republic",
  ag: "Antigua and Barbuda", ba: "Bosnia and Herzegovina", kn: "Saint Kitts and Nevis", lc: "Saint Lucia",
  vc: "Saint Vincent and the Grenadines", st: "São Tomé and Príncipe", tt: "Trinidad and Tobago", tl: "East Timor" };
const frName = (c) => FR_NAMES[c] ?? FR.of(c.toUpperCase());
const enName = (c) => EN_NAMES[c] ?? EN.of(c.toUpperCase());

/** French needs an article, as the answer reads after « C'était ». */
const NONE = "cu mt cy mg ht sg bh il mc sm om dj nr tv ki mu lc ag kn vc tt st".split(" ");
const PLURAL = "us nl ph ae km mv sc bs fj sb mh ws to pw".split(" ");
const MASCULINE = "mx mz kh zw bz sr gb".split(" ");
const FEMININE = "cd sl".split(" ");
const ASPIRATED = "hn hu".split(" ");
function article(code, name) {
  if (NONE.includes(code)) return name;
  if (PLURAL.includes(code)) return `les ${name}`;
  if (/^[aeiouàâéèêëîïôöû]/i.test(name) && !ASPIRATED.includes(code)) return `l'${name}`;
  const first = name.split(/[\s-]/)[0];
  return `${(/e$/.test(first) && !MASCULINE.includes(code)) || FEMININE.includes(code) ? "la" : "le"} ${name}`;
}
const EN_THE = "us gb nl ph ae km mv sc bs gm sb mh cf do cd cg".split(" ");
const enAnswer = (c) => (EN_THE.includes(c) ? `the ${enName(c)}` : enName(c));

// Outlines
const world = read("node_modules/world-atlas/countries-50m.json");
const features = feature(world, world.objects.countries).features;
const flat = (s) => s.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
const ATLAS_NAMES = {
  ba: "Bosnia and Herz.", cd: "Dem. Rep. Congo", cg: "Congo", cf: "Central African Rep.", do: "Dominican Rep.",
  gq: "Eq. Guinea", ss: "S. Sudan", sz: "eSwatini", ci: "Côte d'Ivoire", va: "Vatican", ag: "Antigua and Barb.",
  kn: "St. Kitts and Nevis", vc: "St. Vin. and Gren.", st: "São Tomé and Principe", sb: "Solomon Is.",
  mh: "Marshall Is.", fm: "Micronesia", tl: "Timor-Leste", mk: "Macedonia", cz: "Czechia", mm: "Myanmar",
  kp: "North Korea", kr: "South Korea", la: "Laos", cv: "Cabo Verde", us: "United States of America",
  lc: "Saint Lucia", tt: "Trinidad and Tobago", tr: "Turkey",
};
/** Islands too spread out to make a shape. */
const SCATTERED = "bs fj sb vu".split(" ");
/** Too small for the atlas: where they are, for their neighbours. */
const CENTERS = { tv: [179.2, -8.5] };
function outline(code) {
  const name = flat(ATLAS_NAMES[code] ?? EN.of(code.toUpperCase()));
  const f = features.find((x) => flat(x.properties.name) === name);
  if (!f) return null;
  const polygons = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates).map(
    (coordinates) => ({ type: "Polygon", coordinates }),
  );
  const sized = polygons.map((p) => ({ p, area: geoArea(p), points: sample(p) })).sort((a, b) => b.area - a.area);
  // What is far from the mainland (French Guiana, Alaska, the Canaries) is left out.
  const kept = [sized[0]];
  for (let added = true; added; ) {
    added = false;
    for (const s of sized)
      if (!kept.includes(s) && kept.some((k) => near(k.points, s.points))) {
        kept.push(s);
        added = true;
      }
  }
  const shape = { type: "MultiPolygon", coordinates: kept.map((k) => k.p.coordinates) };
  const km2 = kept.reduce((a, k) => a + k.area, 0) * 6371 ** 2;
  return { shape, km2, center: geoCentroid(shape) };
}
const sample = (p) => {
  const ring = p.coordinates[0];
  const step = Math.max(1, Math.floor(ring.length / 200));
  return ring.filter((_, i) => i % step === 0);
};
const near = (a, b) => a.some((x) => b.some((y) => geoDistance(x, y) * 6371 < 350));

function svg(shape) {
  const projection = geoAzimuthalEqualArea()
    .rotate(geoCentroid(shape).map((d) => -d))
    .fitExtent([[2, 2], [98, 98]], shape);
  const d = geoPath(projection).digits(1)(shape);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><path d="${d}"/></svg>\n`;
}

// Writing
const out = (dir) => {
  rmSync(root + dir, { recursive: true, force: true });
  mkdirSync(root + dir, { recursive: true });
  return root + dir;
};
const flags = out("public/pictures/flags/");
const shapes = out("public/pictures/shapes/");
const where = {};
const outlines = {};
for (const code of COUNTRIES) {
  copyFileSync(root + `node_modules/flag-icons/flags/4x3/${code}.svg`, flags + `${code}.svg`);
  const o = outline(code);
  if (!o && !CENTERS[code]) console.warn(`No outline: ${code} ${enName(code)}`);
  where[code] = o?.center ?? CENTERS[code];
  // Below that, an outline is a dot, or a scatter of them.
  if (o && o.km2 > 8000 && !SCATTERED.includes(code)) {
    writeFileSync(shapes + `${code}.svg`, svg(o.shape));
    outlines[code] = true;
  }
}

/** The ones nearest on the map: from the same part of the world, the wrong answers that tempt. */
const nearest = (code, among) =>
  among
    .filter((c) => c !== code && where[c])
    .sort((a, b) => geoDistance(where[code], where[a]) - geoDistance(where[code], where[b]));

function wrongs(code, own) {
  const picked = own.filter((c) => c !== code && COUNTRIES.includes(c)).slice(0, 3);
  for (const c of nearest(code, COUNTRIES)) if (picked.length < 3 && !picked.includes(c)) picked.push(c);
  return picked;
}

const question = (code, kind, lvl, wrong) => ({
  level: lvl,
  category: "Géographie",
  image: { src: `/pictures/${kind}s/${code}.svg`, kind },
  fr: {
    text: kind === "flag" ? "Quel est ce drapeau\u00a0?" : "Quel est ce pays\u00a0?",
    answer: article(code, frName(code)),
    wrong: wrong.map((c) => article(c, frName(c))),
  },
  en: {
    text: kind === "flag" ? "Whose flag is this?" : "Which country is this?",
    answer: enAnswer(code),
    wrong: wrong.map(enAnswer),
  },
});

const questions = [];
for (const code of COUNTRIES) {
  const own = LOOKALIKES.filter((g) => g.includes(code)).flat();
  questions.push(question(code, "flag", level(code), wrongs(code, own)));
  if (outlines[code])
    questions.push(question(code, "shape", SHAPE_LEVEL[code] ?? Math.min(5, level(code) + 1), wrongs(code, [])));
}
writeFileSync(root + "src/game/questions/images.json", JSON.stringify(questions, null, 2) + "\n");
const by = (kind) => [1, 2, 3, 4, 5].map((l) => questions.filter((q) => q.image.kind === kind && q.level === l).length);
console.log(`${questions.length} questions. Flags by level: ${by("flag")}. Outlines: ${by("shape")}.`);
