/**
 * Builds the countries that the picture and in-common games show: a flag, an outline, a name, and
 * what can be told of them (continent, languages, money, figures, the groups they belong to).
 *   node scripts/pictures.mjs
 * Writes public/pictures/shapes/<code>.svg and src/game/questions/countries.json, one country a line:
 * the game makes the questions out of them (src/game/countries.ts). Outlines come from world-atlas
 * (Natural Earth, public domain), figures from Wikidata, and forest, life expectancy, temperature and
 * rain from the World Bank (CC BY 4.0). Flags are fetched beforehand by flags.mjs.
 * What Wikidata and the World Bank give is kept in node_modules/.cache/countries/: delete it to fetch
 * afresh.
 * The names in each language, and what a group of countries is called, are in data/countries.json.
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { geoArea, geoAzimuthalEqualArea, geoCentroid, geoDistance, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { COUNTRIES } from "./countries.mjs";

const root = new URL("../", import.meta.url).pathname;
const read = (path) => JSON.parse(readFileSync(root + path, "utf8"));
const WORDS = read("scripts/data/countries.json");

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
const { fr: FR_WORDS, en: EN_WORDS } = WORDS;
const frName = (c) => FR_WORDS.names[c] ?? FR.of(c.toUpperCase());
const enName = (c) => EN_WORDS.names[c] ?? EN.of(c.toUpperCase());

/**
 * French needs an article, as the answer reads after "It was": none for some islands, plural, elided
 * before a vowel unless the h is aspirated, else by gender, which the final e mostly tells.
 */
function article(code, name) {
  const { article, none, plural, masculine, feminine, aspirated } = FR_WORDS;
  if (none.includes(code)) return name;
  if (plural.includes(code)) return `${article.plural} ${name}`;
  if (/^[aeiou]/i.test(name.normalize("NFD")) && !aspirated.includes(code)) return `${article.vowel}${name}`;
  const first = name.split(/[\s-]/)[0];
  const isFeminine = (/e$/.test(first) && !masculine.includes(code)) || feminine.includes(code);
  return `${isFeminine ? article.feminine : article.masculine} ${name}`;
}
const enAnswer = (c) => (EN_WORDS.the.includes(c) ? `${EN_WORDS.article} ${enName(c)}` : enName(c));

// Outlines
const world = read("node_modules/world-atlas/countries-50m.json");
const features = feature(world, world.objects.countries).features;
const flat = (s) => s.normalize("NFD").replace(/[^a-z]/gi, "").toLowerCase();
const ATLAS_NAMES = {
  ba: "Bosnia and Herz.", cd: "Dem. Rep. Congo", cg: "Congo", cf: "Central African Rep.", do: "Dominican Rep.",
  gq: "Eq. Guinea", ss: "S. Sudan", sz: "eSwatini", ci: "Cote d'Ivoire", va: "Vatican", ag: "Antigua and Barb.",
  kn: "St. Kitts and Nevis", vc: "St. Vin. and Gren.", st: "Sao Tome and Principe", sb: "Solomon Is.",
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
const shapes = out("public/pictures/shapes/");
const where = {};
const outlines = {};
for (const code of COUNTRIES) {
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

/** Its proportions, and its credit when it is not in the public domain. */
const FLAGS = read("scripts/flags.json");
/** Two flags claim it: the game takes no side. */
const DISPUTED = ["af"];
function flag(code) {
  const { ratio, file, licence, author } = FLAGS[code];
  // Commons fills it in with "see below" when the file has no single author.
  const credit = licence && { licence, url: file, ...(/^see /i.test(author) ? {} : { author }) };
  // Nepal's is not a rectangle: no frame around it.
  const bare = code === "np" ? { bare: true } : {};
  return { src: `/pictures/flags/${code}.png`, kind: "flag", ratio, ...bare, ...(credit && { credit }) };
}

// What Wikidata says of each: figures, languages, continents.
const cache = root + "node_modules/.cache/countries/";
mkdirSync(cache, { recursive: true });
async function facts() {
  const file = cache + "facts.tsv";
  if (existsSync(file)) return readFileSync(file, "utf8");
  const query = `PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/>
    PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
    PREFIX p: <http://www.wikidata.org/prop/> PREFIX ps: <http://www.wikidata.org/prop/statement/> PREFIX pq: <http://www.wikidata.org/prop/qualifier/>
    SELECT ?iso ?prop ?v ?rank ?date WHERE {
      ?c wdt:P297 ?iso ; wdt:P31 wd:Q3624078 .
      { ?c p:P1082 ?st . ?st ps:P1082 ?v ; wikibase:rank ?rank . OPTIONAL { ?st pq:P585 ?date } BIND("pop" AS ?prop) }
      UNION { ?c p:P2046 ?st . ?st ps:P2046 ?v ; wikibase:rank ?rank . BIND("area" AS ?prop) }
      UNION { ?c p:P2131 ?st . ?st ps:P2131 ?v ; wikibase:rank ?rank . OPTIONAL { ?st pq:P585 ?date } BIND("gdp" AS ?prop) }
      UNION { ?c wdt:P36 ?cap . ?cap rdfs:label ?v . FILTER(LANG(?v) = "fr") BIND("capital" AS ?prop) }
      UNION { ?c wdt:P37 ?v . BIND("lang" AS ?prop) }
      UNION { ?c wdt:P30 ?v . BIND("cont" AS ?prop) }
      UNION { ?c wdt:P31 ?v . VALUES ?v { wd:Q112099 wd:Q123480 wd:Q51576574 } BIND("is" AS ?prop) }
      UNION { ?c wdt:P463 ?v . VALUES ?v { wd:Q7785 wd:Q134102 } BIND("member" AS ?prop) }
    }`;
  for (;;) {
    const res = await fetch("https://qlever.dev/api/wikidata?query=" + encodeURIComponent(query), {
      headers: { Accept: "text/tab-separated-values", "User-Agent": "FastocheBuilder/1.0 (https://github.com/aldn-io/Fastoche)" },
    });
    const text = await res.text();
    // QLever gives each client a time budget: it says how long to wait.
    const wait = text.match(/retry in (\d+)s/)?.[1] ?? (res.status === 429 ? 30 : null);
    if (!wait && res.ok) {
      writeFileSync(file, text);
      return text;
    }
    if (!wait) throw new Error(`${res.status} ${text.slice(0, 200)}`);
    await new Promise((done) => setTimeout(done, (Number(wait) + 1) * 1000));
  }
}
const said = {};
for (const line of (await facts()).trim().split("\n").slice(1)) {
  const [iso, prop, v, rank = "", date = ""] = line.split("\t").map((x) => x.replace(/^"|"(@fr)?$/g, "").replace(/^<http:\/\/www\.wikidata\.org\/entity\/|>$/g, ""));
  const c = (said[iso.toLowerCase()] ??= { pop: [], area: [], gdp: [], capital: [], lang: [], cont: [], is: [], member: [] });
  c[prop].push({ v: prop === "capital" ? v : prop === "pop" || prop === "area" || prop === "gdp" ? Number(v) : v, best: /Preferred/.test(rank), date });
}
/**
 * What the World Bank says of each, by ISO code: its latest forest cover and life expectancy, and the
 * mean temperature and rain of 1991-2020 (Climate Change Knowledge Portal, CRU data).
 */
async function worldBank() {
  const file = cache + "worldbank.json";
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const json = async (url) => {
    const res = await fetch(url, { headers: { "User-Agent": "FastocheBuilder/1.0 (https://github.com/aldn-io/Fastoche)" } });
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res.json();
  };
  const api = "https://api.worldbank.org/v2/";
  const [, list] = await json(`${api}country?format=json&per_page=400`);
  const iso2 = Object.fromEntries(list.map((c) => [c.id, c.iso2Code.toLowerCase()]));
  const out = {};
  const put = (iso3, key, v) => iso2[iso3] && v !== null && ((out[iso2[iso3]] ??= {})[key] = Math.round(v * 10) / 10);
  for (const [key, id] of [["forest", "AG.LND.FRST.ZS"], ["life", "SP.DYN.LE00.IN"]]) {
    // The latest year each country has a figure for.
    const [, rows] = await json(`${api}country/all/indicator/${id}?format=json&mrnev=1&per_page=400`);
    for (const r of rows) put(r.countryiso3code, key, r.value);
  }
  const cckp = "https://cckpapi.worldbank.org/cckp/v1/cru-x0.5_climatology_";
  for (const [key, v] of [["temperature", "tas"], ["rain", "pr"]]) {
    const { data } = await json(`${cckp}${v}_climatology_annual_1991-2020_mean_historical_cru_ts4.08_mean/all_countries?_format=json`);
    for (const [iso3, years] of Object.entries(data)) put(iso3, key, Object.values(years)[0]);
  }
  writeFileSync(file, JSON.stringify(out));
  return out;
}
const bank = await worldBank();

/** The figure Wikidata prefers, or the latest. */
const figure = (list = []) => {
  const best = list.filter((x) => x.best);
  const from = best.length ? best : list;
  return from.sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : b.v - a.v))[0]?.v;
};

/**
 * What the in-common game asks of flags, by family: wrong answers of the same family first. What a
 * group of them is called is in data/countries.json. Groups everyone knows are listed by hand:
 * Wikidata misses a member now and then, and a wrong answer must be wrong.
 */
const FAMILY = {
  continent: "africa europe asia americas south oceania",
  language: "english french arabic spanish portuguese german",
  money: "euro dollar cfa",
  member: "eu nato g7 g20 opec brics arab commonwealth nuclear",
  regime: "monarchy",
  geo: "island landlocked mediterranean",
  size: "crowded tiny huge dense",
  economy: "trillion wealthy poor",
  nature: "wooded treeless",
  climate: "hot cold rainy dry",
  health: "longlived shortlived",
};
const TRAITS = Object.fromEntries(
  Object.entries(FAMILY).flatMap(([family, keys]) =>
    keys.split(" ").map((k) => [k, [family, FR_WORDS.traits[k], EN_WORDS.traits[k]]]),
  ),
);
/** By hand, as of 2026. A country in `ALSO` is neither shown for the trait nor offered it as a wrong answer. */
const LISTS = {
  eu: "at be bg hr cy cz dk ee fi fr de gr hu ie it lv lt lu mt nl pl pt ro sk si es se",
  euro: "at be bg hr cy ee fi fr de gr ie it lv lt lu mt nl pt sk si es mc sm va ad me",
  nato: "al be bg ca hr cz dk ee fi fr de gr hu is it lv lt lu me nl mk no pl pt ro sk si es se tr gb us",
  g7: "ca fr de it jp gb us",
  g20: "ar au br ca cn fr de in id it jp kr mx ru sa za tr gb us",
  opec: "dz cg gq ga ir iq kw ly ng sa ae ve",
  brics: "br ru in cn za eg et ir ae id",
  arab: "dz bh km dj eg iq jo kw lb ly mr ma om qa sa so sd sy tn ae ye",
  nuclear: "us ru gb fr cn in pk kp",
  monarchy: "ae ag au bh be bt bn bs bz ca dk es gb gd jm jo jp kh kn kw lc li ls lu ma mc my nl no nz om pg qa sa sb se sz th to tv vc",
  dollar: "us ec sv pa tl zw pw fm mh",
  commonwealth: `ag au bs bd bb bz bw bn cm ca cy dm sz fj gm ga gh gd gy in jm ke ki ls mw my mv mt mu mz na nr nz ng
    pk pg rw kn lc vc ws sc sl sg sb za lk tz to tt tv ug gb vu zm tg`,
  island: `ag bh bb bs cv km cu cy dm do fj gd ht is id ie jm jp ki mg mv mh mt mu fm nr nz pw pg ph kn lc vc ws st sc sg
    sb lk tl to tt tv gb vu`,
  landlocked: "af ad am at by bt bo bw bf bi cf td cz sz et hu kz kg la ls li lu mw ml md mn np ne mk py rw sm rs sk ss ch tj tm ug uz va zm zw",
  mediterranean: "es fr mc it mt si hr ba me al gr tr cy sy lb il eg ly tn dz ma",
  cfa: "bj bf ci gw ml ne sn tg cm cf td cg gq ga",
};
const ALSO = { brics: "sa", nuclear: "il", monarchy: "ad va", landlocked: "az" };
const WIKIDATA = {
  africa: ["cont", "Q15"], europe: ["cont", "Q46"], asia: ["cont", "Q48"], americas: ["cont", "Q49"],
  south: ["cont", "Q18"], oceania: ["cont", "Q55643", "Q538"], english: ["lang", "Q1860"], french: ["lang", "Q150"],
  arabic: ["lang", "Q13955"], spanish: ["lang", "Q1321"], portuguese: ["lang", "Q5146"], german: ["lang", "Q188"],
};
/**
 * Traits read off a figure: the figure, the line, which side has it, and how far from the line a figure
 * could be either side (estimates, years apart): left out of that trait both ways.
 */
const STATS = {
  crowded: ["population", 100e6, 1, 0.15],
  tiny: ["population", 1e6, -1, 0.15],
  huge: ["area", 2e6, 1, 0.15],
  dense: ["density", 300, 1, 0.15],
  trillion: ["gdp", 1e12, 1, 0.15],
  wealthy: ["gdpPerHead", 50000, 1, 0.15],
  poor: ["gdpPerHead", 2000, -1, 0.15],
  wooded: ["forest", 50, 1, 0.1],
  treeless: ["forest", 5, -1, 0.3],
  hot: ["temperature", 25, 1, 0.06],
  cold: ["temperature", 8, -1, 0.15],
  rainy: ["rain", 2000, 1, 0.1],
  dry: ["rain", 250, -1, 0.15],
  longlived: ["life", 80, 1, 0.02],
  shortlived: ["life", 65, -1, 0.03],
};
/** What can be told of a country in figures, rounded as the game shows them. */
function figuresOf(code, c) {
  const population = figure(c.pop);
  const area = figure(c.area);
  const gdp = figure(c.gdp);
  return {
    ...(population ? { population: Math.round(population) } : {}),
    ...(area ? { area: Math.round(area) } : {}),
    ...(gdp ? { gdp: Math.round(gdp) } : {}),
    ...bank[code],
  };
}
/** The figures the traits are read off, those worked out of others included. */
function measures(f) {
  return {
    ...f,
    ...(f.population && f.area ? { density: f.population / f.area } : {}),
    ...(f.population && f.gdp ? { gdpPerHead: f.gdp / f.population } : {}),
  };
}
function traitsOf(code) {
  const c = said[code] ?? { pop: [], area: [], gdp: [], capital: [], lang: [], cont: [], is: [], member: [] };
  const traits = [];
  const also = [];
  for (const k of Object.keys(TRAITS)) {
    if (ALSO[k]?.split(" ").includes(code)) also.push(k);
    else if (LISTS[k]) {
      if (LISTS[k].split(/\s+/).includes(code)) traits.push(k);
    } else if (WIKIDATA[k]) {
      const [prop, ...ids] = WIKIDATA[k];
      if (c[prop].some((x) => ids.includes(x.v))) traits.push(k);
    } else if (STATS[k]) {
      const [key, line, side, margin] = STATS[k];
      const v = measures(figuresOf(code, c))[key];
      if (v === undefined || Math.abs(v - line) / line < margin) also.push(k);
      else if ((v - line) * side > 0) traits.push(k);
    }
  }
  return { traits, also, figures: c };
}

const LEVELS = [1, 2, 3, 4, 5];
const lines = [];
for (const code of COUNTRIES) {
  const { traits, also, figures } = traitsOf(code);
  const own = LOOKALIKES.filter((g) => g.includes(code)).flat().filter((c) => c !== code && COUNTRIES.includes(c));
  const country = {
    code,
    fr: article(code, frName(code)),
    en: enAnswer(code),
    level: level(code),
    ...(DISPUTED.includes(code) ? {} : { flag: flag(code) }),
    ...(outlines[code] ? { shape: { src: `/pictures/shapes/${code}.svg`, level: SHAPE_LEVEL[code] ?? Math.min(5, level(code) + 1) } } : {}),
    // The wrong answers that tempt: flags told apart by a detail, then the nearest on the map.
    lookalikes: [...new Set(own)],
    near: nearest(code, COUNTRIES).slice(0, 8),
    traits,
    also,
    ...figuresOf(code, figures),
    ...(figures.capital.length ? { capital: figures.capital[0].v } : {}),
  };
  lines.push(JSON.stringify(country));
}
const traitsOut = Object.fromEntries(Object.entries(TRAITS).map(([k, [family, fr, en]]) => [k, { family, fr: [fr, fr], en }]));
writeFileSync(
  root + "src/game/questions/countries.json",
  `{\n"traits": ${JSON.stringify(traitsOut)},\n"countries": [\n${lines.join(",\n")}\n]}\n`,
);
const all = lines.map((l) => JSON.parse(l));
console.log(Object.keys(TRAITS).map((k) => `${k} ${all.filter((c) => c.traits.includes(k)).length}`).join(", "));
console.log(`${all.length} countries, ${all.filter((c) => c.flag).length} flags, ${all.filter((c) => c.shape).length} outlines by level: ${LEVELS.map((l) => all.filter((c) => c.level === l).length)}.`);
