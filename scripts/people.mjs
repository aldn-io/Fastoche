/**
 * Builds the album « Personnalités » of Images: a photo, and whose it is.
 *   node scripts/people.mjs
 * Who: people with a photo on Wikidata and an article on French Wikipedia, ranked by how much that
 * article was read when it was among the most read of a month, since 2020; the most read are the
 * easiest. Photos are shown
 * straight from Wikimedia Commons, with their author and licence. Writes
 * src/game/questions/people.json. What it fetches is kept in node_modules/.cache/people/, so a second run is fast:
 * delete that folder to start afresh.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const cache = root + "node_modules/.cache/people/";
mkdirSync(cache, { recursive: true });
const HEADERS = { "User-Agent": "FastocheBuilder/1.0 (https://github.com/aldn-io/Fastoche)" };

/** How many to keep: the most read. */
const MOST = 8000;
/** Born after that, a child: left out. */
const YOUNGEST = 2008;
/** The last full month of reading. */
const TO = "20261130";
/** The width Commons is asked for: about twice what a phone shows. */
const WIDTH = 500;

async function get(url, as = "json") {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.ok) return as === "json" ? res.json() : res.text();
    if (res.status === 404) return null;
    if (tries === 8) throw new Error(`${res.status} ${url}`);
    const wait = Number(res.headers.get("retry-after")) || 2 * (tries + 1);
    await new Promise((r) => setTimeout(r, wait * 1000));
  }
}

/** A step's result, fetched once. */
async function kept(name, fetcher) {
  const file = cache + name;
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const value = await fetcher();
  writeFileSync(file, JSON.stringify(value));
  return value;
}

/** Runs `job` on every item, a few at a time. */
async function each(items, job, at = 8) {
  let next = 0;
  await Promise.all(
    Array.from({ length: at }, async () => {
      while (next < items.length) await job(items[next++]);
    }),
  );
}

const qlever = (query) =>
  get(
    "https://qlever.dev/api/wikidata?query=" +
      encodeURIComponent(
        "PREFIX wd: <http://www.wikidata.org/entity/> PREFIX wdt: <http://www.wikidata.org/prop/direct/> " +
          "PREFIX wikibase: <http://wikiba.se/ontology#> PREFIX schema: <http://schema.org/> " +
          "PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#> " +
          query,
      ),
  ).then((r) => r.results.bindings);
const id = (uri) => uri.slice(uri.lastIndexOf("/") + 1);

// Everyone with a photo and a French article, a little known at least.
const humans = await kept("humans.json", async () =>
  (
    await qlever(`SELECT ?p ?title ?en ?n (SAMPLE(?img) AS ?image) (SAMPLE(?s) AS ?sex) (SAMPLE(?b) AS ?born)
      (SAMPLE(?d) AS ?dead) (GROUP_CONCAT(DISTINCT STR(?job); SEPARATOR=" ") AS ?jobs) WHERE {
      ?p wdt:P31 wd:Q5 ; wikibase:sitelinks ?n ; wdt:P18 ?img . FILTER(?n >= 20)
      ?art schema:about ?p ; schema:isPartOf <https://fr.wikipedia.org/> ; schema:name ?title .
      OPTIONAL { ?p rdfs:label ?en . FILTER(LANG(?en) = "en") }
      OPTIONAL { ?p wdt:P21 ?s } OPTIONAL { ?p wdt:P569 ?b } OPTIONAL { ?p wdt:P570 ?d } OPTIONAL { ?p wdt:P106 ?job }
    } GROUP BY ?p ?title ?en ?n`)
  ).map((b) => ({
    id: id(b.p.value),
    title: b.title.value,
    en: b.en?.value,
    links: Number(b.n.value),
    image: decodeURIComponent(id(b.image.value)),
    sex: b.sex && id(b.sex.value),
    born: b.born && Number(b.born.value.slice(0, b.born.value.indexOf("-", 1))),
    dead: !!b.dead,
    jobs: (b.jobs?.value ?? "").split(" ").filter(Boolean).map(id),
  })),
);

/**
 * What they are known for, in the order it is told: a singer who acts is a singer. The wrong
 * answers come from the same family.
 */
const FAMILIES = {
  // Vloggers, YouTubers, streamers, TikTokers, influencers, internet celebrities, reality TV, socialites.
  online: ["Q4110598", "Q17125263", "Q57414145", "Q94791573", "Q2906862", "Q2045208", "Q27658988", "Q512314"],
  sport: ["Q2066131"],
  music: ["Q639669", "Q177220", "Q2252262", "Q36834"],
  screen: ["Q33999", "Q2526255", "Q947873", "Q245068", "Q17125263", "Q3282637", "Q4610556"],
  power: ["Q82955", "Q116", "Q1097498", "Q2478141", "Q189290", "Q47064"],
  science: ["Q901", "Q205375", "Q81096", "Q11631", "Q11900058"],
  letters: ["Q36180", "Q4964182", "Q1930187"],
  art: ["Q1028181", "Q1281618", "Q42973", "Q33231", "Q483501"],
  business: ["Q43845"],
  faith: ["Q250867"],
  crime: ["Q484188", "Q16266334", "Q2159907", "Q12039"],
};
/** Known for adult films: never shown. */
const NEVER_JOBS = ["Q488111"];
/** Before that, a cleric's picture is a painting of a saint: only those photographed are kept. */
const PHOTOGRAPHED = 1830;
/**
 * Left out by hand, by the title of their French article: the founders of religions, whose pictures
 * are only depictions, and Muhammad's would offend. Popes and other clerics stay, once photographed.
 */
const NEVER = ["Jésus de Nazareth", "Mahomet", "Siddhartha Gautama", "Moïse", "Marie (mère de Jésus)"];

const roots = Object.values(FAMILIES).flat().concat(NEVER_JOBS);
const families = await kept("jobs.json", async () => {
  const rows = await qlever(
    `SELECT DISTINCT ?occ ?root WHERE { VALUES ?root { ${roots.map((r) => `wd:${r}`).join(" ")} } ?occ wdt:P279* ?root }`,
  );
  const map = {};
  for (const r of rows) (map[id(r.occ.value)] ??= []).push(id(r.root.value));
  return map;
});
/** Known for what Wikidata does not say as their occupation. */
const FAMILY_OF = Object.fromEntries(
  [
    "Xavier Dupont de Ligonnès", "Marc Dutroux", "Michel Fourniret", "Nordahl Lelandais", "Guy Georges",
    "Mohammed Merah", "Jacques Mesrine", "Albert Spaggiari", "Rédoine Faïd", "Dominique Pelicot",
    "Joël Le Scouarnec", "Émile Louis", "Francis Heaulme", "Patrice Alègre", "Thierry Paulin", "Jonathann Daval",
    "Cédric Jubillar", "Jean-Claude Romand",
  ].map((t) => [t, "crime"]),
);
function family({ title, jobs }) {
  if (FAMILY_OF[title]) return FAMILY_OF[title];
  const under = new Set(jobs.flatMap((j) => families[j] ?? []));
  if (NEVER_JOBS.some((r) => under.has(r))) return null;
  return Object.keys(FAMILIES).find((f) => FAMILIES[f].some((r) => under.has(r))) ?? null;
}

// Who French readers look up: the most read articles of each month, then each one's twelve months.
/** Views over the months an article was among the most read. */
const tops = new Map();
for (let y = 2020; y <= 2026; y++)
  for (let m = 1; m <= 12; m++) {
    const month = `${y}/${String(m).padStart(2, "0")}`;
    if (`${y}${String(m).padStart(2, "0")}` > TO.slice(0, 6)) continue;
    const top = await kept(`top-${y}-${m}.json`, () =>
      get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top/fr.wikipedia/all-access/${month}/all-days`),
    );
    for (const a of top?.items?.[0]?.articles ?? []) tops.set(a.article, (tops.get(a.article) ?? 0) + a.views);
  }
/** Read about through the article on their case, not their own: its reading counts for them. */
const READ_AS = {
  "Xavier Dupont de Ligonnès": "Affaire_Dupont_de_Ligonnès",
  "Marc Dutroux": "Affaire_Dutroux",
  "Jonathann Daval": "Affaire_Daval",
  "Cédric Jubillar": "Affaire_Delphine_Jubillar",
  "Joël Le Scouarnec": "Affaire_Joël_Le_Scouarnec",
  "Jean-Claude Romand": "Affaire_Romand",
  "Dominique Pelicot": "Affaire_des_viols_de_Mazan",
};
for (const [person, article] of Object.entries(READ_AS))
  if (tops.has(article)) tops.set(person.replaceAll(" ", "_"), (tops.get(person.replaceAll(" ", "_")) ?? 0) + tops.get(article));

// Known in France mostly, so in few languages: looked up one by one among the most read.
const known = new Set(humans.map((h) => h.title.replaceAll(" ", "_")));
const extra = await kept("extra2.json", async () => {
  const titles = [...tops.keys()].filter((t) => !known.has(t) && !/^[^:_]+:/.test(t));
  const out = [];
  const batches = [];
  for (let i = 0; i < titles.length; i += 50) batches.push(titles.slice(i, i + 50));
  await each(
    batches,
    async (batch) => {
      const r = await get(
        "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&sites=frwiki&props=claims|sitelinks|labels" +
          `&languages=en&titles=${encodeURIComponent(batch.join("|"))}`,
      );
      for (const e of Object.values(r?.entities ?? {})) {
        const c = e.claims ?? {};
        const ids = (p) => (c[p] ?? []).map((x) => x.mainsnak.datavalue?.value).filter(Boolean);
        if (!ids("P31").some((v) => v.id === "Q5") || !ids("P18").length || !e.sitelinks?.frwiki) continue;
        const year = (t) => t && Number(t.time.slice(0, t.time.indexOf("-", 1)));
        out.push({
          id: e.id,
          title: e.sitelinks.frwiki.title,
          en: e.labels?.en?.value,
          links: Object.keys(e.sitelinks).length,
          image: ids("P18")[0],
          sex: ids("P21")[0]?.id,
          born: year(ids("P569")[0]),
          dead: ids("P570").length > 0,
          jobs: ids("P106").map((v) => v.id),
        });
      }
    },
    2,
  );
  return out;
});
humans.push(...extra);
const candidates = humans.filter(
  (h) =>
    (tops.has(h.title.replaceAll(" ", "_")) || h.links >= 60) &&
    !NEVER.includes(h.title) &&
    !(h.born > YOUNGEST) &&
    family(h) &&
    !(family(h) === "faith" && !(h.born >= PHOTOGRAPHED)),
);
/**
 * How well known: the views of the months they were among the 1,000 most read; below those, the
 * famous of the past, by how many Wikipedias have an article on them.
 */
const fame = (h) => tops.get(h.title.replaceAll(" ", "_")) ?? h.links / 1000;
const ranked = candidates.sort((a, b) => fame(b) - fame(a)).slice(0, MOST);

// The photos: their size, and who to credit.
// Kept across runs: only the photos not looked up yet are asked for.
const filesFile = cache + "files.json";
const files = existsSync(filesFile) ? JSON.parse(readFileSync(filesFile, "utf8")) : {};
{
  const out = files;
  const missing = ranked.filter((h) => !(h.id in files));
  const batches = [];
  for (let i = 0; i < missing.length; i += 40) batches.push(missing.slice(i, i + 40));
  await each(
    batches,
    async (batch) => {
      const titles = batch.map((h) => `File:${h.image}`).join("|");
      const r = await get(
        "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo" +
          `&iiprop=url|size|mime|extmetadata&iiurlwidth=${WIDTH}&titles=${encodeURIComponent(titles)}`,
      );
      const normal = Object.fromEntries((r.query.normalized ?? []).map((n) => [n.from, n.to]));
      const pages = Object.values(r.query.pages);
      for (const h of batch) {
        const title = normal[`File:${h.image}`] ?? `File:${h.image}`;
        const info = pages.find((p) => p.title === title)?.imageinfo?.[0];
        if (!info) continue;
        const meta = info.extmetadata ?? {};
        out[h.id] = {
          src: info.thumburl,
          ratio: Math.round((info.thumbwidth / info.thumbheight) * 1000) / 1000,
          mime: info.mime,
          url: info.descriptionurl,
          licence: text(meta.LicenseShortName?.value),
          author: text(meta.Artist?.value),
        };
      }
    },
    4,
  );
  writeFileSync(filesFile, JSON.stringify(files));
}
function text(html = "") {
  return html
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

// The questions
/** « Charles de Gaulle », not « Charles de Gaulle (homme politique) ». */
const name = (title) => title.replace(/\s*\(.*\)$/, "");
const free = (licence) => /public domain|^PD|CC0|no restrictions/i.test(licence);
/** Commons writes it when the author is not known, or is in the description. */
const unknown = (author) =>
  !author || author.length > 60 || /^(unknown|see |inconnu|anonym)|https?:|www\.|@/i.test(author);
/** « Karon Liu at https://www.flickr.com/… » → « Karon Liu ». */
const who = (author) => author?.replace(/\s+(at|from|on|via)\s+\S*(https?:|www\.|flickr)\S*.*$/i, "").replace(/^Photo:?\s*/i, "").replace(/\s+\d\d:\d\d, .*\(UTC\)$/, "").replace(/\.$/, "").trim();

/** A photo shown for two people is of a band: who to name? */
const shared = new Set(
  ranked.map((h) => h.image).filter((image, i, all) => all.indexOf(image) !== i),
);
const people = ranked.filter((h) => {
  const f = files[h.id];
  if (shared.has(h.image)) return false;
  return f && /^image\/(jpeg|png|webp)$/.test(f.mime) && f.ratio > 0.4 && f.ratio < 1.6;
});
const LEVELS = [200, 600, 1500, 3500];
const level = (rank) => 1 + LEVELS.filter((n) => rank >= n).length;

/** Three others of the same family and sex, born around the same time and about as well known. */
function wrongs(h, rank) {
  const like = (o) => o !== h && family(o) === family(h) && o.sex === h.sex && name(o.title) !== name(h.title);
  const era = (o) => (h.born && o.born ? Math.abs(h.born - o.born) / 15 : 2);
  return people
    .map((o, i) => [o, i])
    .filter(([o]) => like(o))
    .sort(([a, i], [b, j]) => era(a) + Math.abs(i - rank) / 150 - (era(b) + Math.abs(j - rank) / 150))
    .slice(0, 3)
    .map(([o]) => o);
}

const questions = [];
people.forEach((h, rank) => {
  const wrong = wrongs(h, rank);
  if (wrong.length < 3) return;
  const f = files[h.id];
  // Shown under the answer even when the licence does not ask for it: the photo is someone's.
  const credit = { licence: free(f.licence) ? "domaine public" : f.licence, url: f.url, ...(unknown(who(f.author)) ? {} : { author: who(f.author) }) };
  const en = (o) => o.en ?? name(o.title);
  questions.push({
    level: level(rank),
    category: "Personnalités",
    image: { src: f.src.replace(/\?.*$/, ""), kind: "photo", ratio: f.ratio, credit },
    fr: { text: "Qui est-ce ?", answer: name(h.title), wrong: wrong.map((o) => name(o.title)) },
    en: { text: "Who is this?", answer: en(h), wrong: wrong.map(en) },
  });
});
writeFileSync(root + "src/game/questions/people.json", JSON.stringify(questions, null, 1) + "\n");
const by = [1, 2, 3, 4, 5].map((l) => questions.filter((q) => q.level === l).length);
console.log(`${humans.length} people with a photo, ${candidates.length} candidates, ${questions.length} questions by level: ${by}.`);
console.log(readdirSync(cache).length, "files in", cache);
