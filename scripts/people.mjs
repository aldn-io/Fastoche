/**
 * Builds the people that the picture and in-common games show: a photo, a name, what they do.
 *   node scripts/people.mjs
 * Who: people with a photo on Wikidata and an article on French Wikipedia, ranked by how much that
 * article was read when it was among the most read of a month, since 2020; the most read are the
 * easiest. Photos are shown
 * straight from Wikimedia Commons, with their author and licence. Writes
 * src/game/questions/people.json: what each trait is called, then one person a line, the best known
 * first. The game makes the questions out of them (src/game/people.ts). What it fetches is kept in
 * node_modules/.cache/people/, so a second run is fast: delete that folder to start afresh. The
 * words, and the French Wikipedia titles chosen by hand, are in data/people.json.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const cache = root + "node_modules/.cache/people/";
mkdirSync(cache, { recursive: true });
const read = (path) => JSON.parse(readFileSync(root + path, "utf8"));
const WORDS = read("scripts/data/people.json");
const COMMONS = read("scripts/data/commons.json");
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
/** Known for adult films: only shown in the adult rounds, ranked apart. */
const NEVER_JOBS = ["Q488111"];
/** How many of them to keep, the best known. */
const ADULTS = 400;
/** Before that, a cleric's picture is a painting of a saint: only those photographed are kept. */
const PHOTOGRAPHED = 1830;
/**
 * Left out by hand, by the title of their French article: the founders of religions, whose pictures
 * are only depictions, and Muhammad's would offend. Popes and other clerics stay, once photographed.
 */
const NEVER = WORDS.never;

/**
 * What the in-common game asks: an occupation on Wikidata, or one under it, in its family. What a
 * group of them is called, men or mixed and women only, is in data/people.json.
 */
const TRAITS = {
  football: ["sport", ["Q937857"]],
  tennis: ["sport", ["Q10833314"]],
  basket: ["sport", ["Q3665646"]],
  rugby: ["sport", ["Q14089670"]],
  cycling: ["sport", ["Q2309784"]],
  racing: ["sport", ["Q10841764", "Q378622", "Q3014296"]],
  boxing: ["sport", ["Q11338576"]],
  swimming: ["sport", ["Q10843402"]],
  athletics: ["sport", ["Q11513337"]],
  judo: ["sport", ["Q6665249"]],
  handball: ["sport", ["Q12840545"]],
  golf: ["sport", ["Q11303721"]],
  skiing: ["sport", ["Q4144610"]],
  hockey: ["sport", ["Q11774891"]],
  mma: ["sport", ["Q11607585"]],
  wrestling: ["sport", ["Q13474373"]],
  chess: ["sport", ["Q10873124"]],
  singer: ["music", ["Q177220"]],
  rapper: ["music", ["Q2252262"]],
  dj: ["music", ["Q130857"]],
  pianist: ["music", ["Q486748"]],
  composer: ["music", ["Q36834"]],
  guitarist: ["music", ["Q855091"]],
  conductor: ["music", ["Q158852"]],
  actor: ["screen", ["Q33999"]],
  director: ["screen", ["Q2526255"]],
  comedian: ["screen", ["Q245068"]],
  host: ["screen", ["Q947873"]],
  model: ["screen", ["Q4610556"]],
  youtuber: ["online", ["Q17125263"]],
  streamer: ["online", ["Q57414145"]],
  politician: ["power", ["Q82955"]],
  soldier: ["power", ["Q47064"]],
  astronaut: ["science", ["Q11631"]],
  physicist: ["science", ["Q169470"]],
  mathematician: ["science", ["Q170790"]],
  chemist: ["science", ["Q593644"]],
  physician: ["science", ["Q39631"]],
  philosopher: ["science", ["Q4964182"]],
  economist: ["science", ["Q188094"]],
  inventor: ["science", ["Q205375"]],
  writer: ["letters", ["Q36180"]],
  poet: ["letters", ["Q49757"]],
  journalist: ["letters", ["Q1930187"]],
  cartoonist: ["letters", ["Q1114448", "Q715301"]],
  painter: ["art", ["Q1028181"]],
  sculptor: ["art", ["Q1281618"]],
  photographer: ["art", ["Q33231"]],
  architect: ["art", ["Q42973"]],
  fashion: ["art", ["Q3501317"]],
  cook: ["art", ["Q3499072"]],
  business: ["business", ["Q43845"]],
  musician: ["music", ["Q639669"]],
  dancer: ["art", ["Q5716684"]],
  skater: ["sport", ["Q13219587"]],
  gymnast: ["sport", ["Q16947675"]],
  pingpong: ["sport", ["Q13382519"]],
  sailor: ["sport", ["Q476246"]],
  referee: ["sport", ["Q202648"]],
  aviator: ["science", ["Q2095549"]],
  scientist: ["science", ["Q901"]],
  engineer: ["science", ["Q81096"]],
  historian: ["letters", ["Q201788"]],
  lawyer: ["power", ["Q40348", "Q16533"]],
  diplomat: ["power", ["Q193391"]],
  aristocrat: ["power", ["Q2478141"]],
  spouse: ["power", []],
  miss: ["online", ["Q18581305"]],
  celebrity: ["online", ["Q512314"]],
  nfl: ["sport", ["Q19204627"]],
  fencing: ["sport", ["Q13381863"]],
  volley: ["sport", ["Q15117302"]],
  kin: ["online", []],
  porn: ["adult", NEVER_JOBS],
  criminal: ["crime", ["Q484188", "Q2159907"]],
  coach: ["sport", ["Q41583", "Q628099"]],
  royal: ["power", []],
  religious: ["faith", ["Q250867"]],
  explorer: ["science", ["Q11900058"]],
  activist: ["power", ["Q15253558"]],
  reality: ["online", ["Q27658988"]],
  influencer: ["online", ["Q2906862", "Q94791573", "Q2045208"]],
};
/**
 * How the short French description on Wikidata says it, as patterns in data/people.json. That is what
 * someone is known for; the occupations on Wikidata list all they ever did (Tom Cruise is a
 * musician there).
 */
const SAID = Object.fromEntries(Object.entries(WORDS.said).map(([k, source]) => [k, new RegExp(source)]));

const roots = Object.values(FAMILIES).flat().concat(NEVER_JOBS);
const families = await kept("jobs.json", async () => {
  const rows = await qlever(
    `SELECT DISTINCT ?occ ?root WHERE { VALUES ?root { ${roots.map((r) => `wd:${r}`).join(" ")} } ?occ wdt:P279* ?root }`,
  );
  const map = {};
  for (const r of rows) (map[id(r.occ.value)] ??= []).push(id(r.root.value));
  return map;
});
const under = await kept("traits.json", async () => {
  const all = Object.values(TRAITS).flatMap(([, ids]) => ids);
  const rows = await qlever(
    `SELECT DISTINCT ?occ ?root WHERE { VALUES ?root { ${all.map((r) => `wd:${r}`).join(" ")} } ?occ wdt:P279* ?root }`,
  );
  const map = {};
  for (const r of rows) (map[id(r.occ.value)] ??= []).push(id(r.root.value));
  return map;
});
/** The in-common traits someone has, by their occupations. */
const traitsOf = ({ jobs }) => {
  const roots = new Set(jobs.flatMap((j) => under[j] ?? []));
  return Object.keys(TRAITS).filter((k) => TRAITS[k][1].some((r) => roots.has(r)));
};

/** Known for what Wikidata does not say as their occupation. */
const FAMILY_OF = Object.fromEntries(WORDS.crime.map((t) => [t, "crime"]));
function family({ title, jobs }) {
  if (FAMILY_OF[title]) return FAMILY_OF[title];
  const under = new Set(jobs.flatMap((j) => families[j] ?? []));
  if (NEVER_JOBS.some((r) => under.has(r))) return "adult";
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
const READ_AS = WORDS.readAs;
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
    // The adult ones are read in fewer languages: they are ranked apart.
    (tops.has(h.title.replaceAll(" ", "_")) || h.links >= (family(h) === "adult" ? 25 : 60)) &&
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
const sorted = candidates.sort((a, b) => fame(b) - fame(a));
// The adult ones apart: they take no one else's place.
const ranked = [
  ...sorted.filter((h) => family(h) !== "adult").slice(0, MOST),
  ...sorted.filter((h) => family(h) === "adult").slice(0, ADULTS),
];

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
// What each is known for: the short description in French.
const saidFile = cache + "descriptions.json";
const said = existsSync(saidFile) ? JSON.parse(readFileSync(saidFile, "utf8")) : {};
{
  const missing = ranked.filter((h) => !(h.id in said));
  const batches = [];
  for (let i = 0; i < missing.length; i += 50) batches.push(missing.slice(i, i + 50));
  await each(
    batches,
    async (batch) => {
      const r = await get(
        "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=descriptions&languages=fr" +
          `&ids=${batch.map((h) => h.id).join("|")}`,
      );
      for (const h of batch) said[h.id] = r?.entities?.[h.id]?.descriptions?.fr?.value ?? "";
    },
    2,
  );
  writeFileSync(saidFile, JSON.stringify(said));
}
/** What the description says they are, in the order it says it: the first is what they are known for. */
const knownFor = (h) =>
  Object.keys(SAID)
    .map((k) => [k, (said[h.id] ?? "").replaceAll("\u2019", "'").search(new RegExp(SAID[k].source, "iu"))])
    .filter(([, at]) => at >= 0)
    .sort((a, b) => a[1] - b[1])
    .map(([k]) => k);
/** Told by the description first; without one, by the occupations. */
const familyOf = (h) => {
  const first = knownFor(h)[0];
  return first ? TRAITS[first][0] : family(h);
};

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
/** "Charles de Gaulle", not "Charles de Gaulle (politician)". */
const name = (title) => title.replace(/\s*\(.*\)$/, "");
const free = (licence) => /public domain|^PD|CC0|no restrictions/i.test(licence);
/** Commons writes it when the author is not known, or is in the description. */
const UNKNOWN = new RegExp(COMMONS.unknownAuthor, "i");
const unknown = (author) => !author || author.length > 60 || UNKNOWN.test(author);
/** "Karon Liu at https://www.flickr.com/..." becomes "Karon Liu". */
const who = (author) => author?.replace(/\s+(at|from|on|via)\s+\S*(https?:|www\.|flickr)\S*.*$/i, "").replace(/^Photo:?\s*/i, "").replace(/\s+\d\d:\d\d, .*\(UTC\)$/, "").replace(/\.$/, "").trim();

/** A photo shown for two people is of a band: who to name? */
const shared = new Set(
  ranked.map((h) => h.image).filter((image, i, all) => all.indexOf(image) !== i),
);
/** Known for adult films, by their description: an occupation on Wikidata can be one film (George Floyd). */
const adult = (h) => knownFor(h).includes("porn");
/** Their photo on Commons shows more than a portrait: left out, by the name shown. Seen one by one. */
const UNDRESSED_PHOTOS = WORDS.undressedPhotos;
/** Their photos are portraits on Commons; a file named like this could show more. */
const UNDRESSED = /nud|naked|nackt|topless|nsfw|sex|porn|xxx|boob|breast|lingerie|bikini|bath|shower|bed\b|erotic/i;
const people = ranked.filter((h) => {
  const f = files[h.id];
  if (shared.has(h.image)) return false;
  // Listed as such on Wikidata but known for something else: left out, as before.
  if (family(h) === "adult" && !adult(h)) return false;
  if (adult(h) && UNDRESSED_PHOTOS.includes(name(h.title))) return false;
  if (adult(h) && (UNDRESSED.test(h.image) || UNDRESSED.test(decodeURIComponent(f?.url ?? "")))) return false;
  return f && /^image\/(jpeg|png|webp)$/.test(f.mime) && f.ratio > 0.4 && f.ratio < 1.6;
});
const LEVELS = [200, 600, 1500, 3500];
/** The adult ones are fewer: their levels are their own. */
const ADULT_LEVELS = [15, 40, 75, 110];
const plain = people.filter((h) => !adult(h));
const grown = people.filter(adult);
const level = (h) => {
  const [list, steps] = adult(h) ? [grown, ADULT_LEVELS] : [plain, LEVELS];
  const rank = list.indexOf(h);
  return 1 + steps.filter((n) => rank >= n).length;
};

const lines = [...plain, ...grown].map((h) => {
  const f = files[h.id];
  // Shown under the answer even when the licence does not ask for it: the photo is someone's.
  const credit = { licence: free(f.licence) ? COMMONS.publicDomain : f.licence, url: f.url, ...(unknown(who(f.author)) ? {} : { author: who(f.author) }) };
  const fr = name(h.title);
  const en = h.en && h.en !== fr ? h.en : undefined;
  const person = {
    name: fr,
    ...(en ? { en } : {}),
    level: level(h),
    family: adult(h) ? "adult" : familyOf(h),
    ...(adult(h) ? { adult: true } : {}),
    ...(h.sex === "Q6581072" ? { woman: true } : h.sex === "Q6581097" ? {} : { sex: "other" }),
    ...(h.born ? { born: h.born } : {}),
    // Known for adult films first, whatever else they did.
    traits: adult(h) ? ["porn", ...knownFor(h).filter((k) => k !== "porn")] : knownFor(h),
    // Some other thing they did: never a wrong answer for them either.
    also: traitsOf(h).filter((k) => !knownFor(h).includes(k) && !(adult(h) && k === "porn")),
    photo: { src: f.src.replace(/\?.*$/, ""), ratio: f.ratio, credit },
  };
  return JSON.stringify(person);
});
const traitsOut = Object.fromEntries(
  Object.entries(TRAITS).map(([k, [familyOf]]) => [
    k,
    { family: familyOf, ...WORDS.traits[k], ...(familyOf === "adult" ? { adult: true } : {}) },
  ]),
);
writeFileSync(
  root + "src/game/questions/people.json",
  `{\n"traits": ${JSON.stringify(traitsOut)},\n"people": [\n${lines.join(",\n")}\n]}\n`,
);
const by = [1, 2, 3, 4, 5].map((l) => plain.filter((h) => level(h) === l).length);
const adultBy = [1, 2, 3, 4, 5].map((l) => grown.filter((h) => level(h) === l).length);
console.log(`${grown.length} adult, by level: ${adultBy}.`);
const counts = Object.keys(TRAITS).map((k) => `${k} ${people.filter((h) => knownFor(h).includes(k)).length}`);
console.log(`${people.filter((h) => !knownFor(h).length).length} without a trait.`);
console.log(counts.join(", "));
console.log(`${humans.length} people with a photo, ${candidates.length} candidates, ${people.length} kept by level: ${by}.`);
console.log(readdirSync(cache).length, "files in", cache);
