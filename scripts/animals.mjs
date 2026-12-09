/**
 * Builds the album « Animaux » of Images: a photo, and which animal it is.
 *   node scripts/animals.mjs
 * Which: species (and subspecies, for the dog or the cat) with a photo on Wikidata and an article on
 * French Wikipedia under a French name, ranked by how much that article was read over the last year;
 * the most read are the easiest. The wrong answers are animals of the same class: a bird for a bird.
 * Photos are shown straight from Wikimedia Commons, with their author and licence. Writes
 * src/game/questions/animals.json. What it fetches is kept in node_modules/.cache/animals/, so a
 * second run is fast: delete that folder to start afresh.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

const root = new URL("../", import.meta.url).pathname;
const cache = root + "node_modules/.cache/animals/";
mkdirSync(cache, { recursive: true });
const HEADERS = { "User-Agent": "FastocheBuilder/1.0 (https://github.com/aldn-io/Fastoche)" };

/** How many to keep: the most read. */
const MOST = 1500;
/** The year of reading. */
const [FROM, TO] = ["20251201", "20261130"];
/** The width Commons is asked for: about twice what a phone shows. */
const WIDTH = 500;
/** By how many places in the ranking the levels change. */
const LEVELS = [100, 250, 500, 900];

/**
 * The classes, or what stands for one, and how they are told apart: the wrong answers come from
 * the same. The first that applies wins, so the sharks are not counted with the other fish.
 */
const CLASSES = {
  Q7377: "mammifère",
  Q5113: "oiseau",
  Q10811: "reptile",
  Q10908: "amphibien",
  Q25371: "requin ou raie",
  Q127282: "poisson",
  Q1390: "insecte",
  Q1358: "arachnide",
  Q25364: "crustacé",
  Q25326: "mollusque",
  Q25441: "cnidaire",
  Q44631: "échinoderme",
};

async function get(url) {
  for (let tries = 0; ; tries++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.ok) return res.json();
    if (res.status === 404) return null;
    if (tries === 8) throw new Error(`${res.status} ${url}`);
    // QLever says how long to wait in its message; the others in a header.
    const said = (await res.text()).match(/retry in (\d+)s/)?.[1];
    const wait = Number(said ?? res.headers.get("retry-after")) || 5 * (tries + 1);
    await new Promise((r) => setTimeout(r, (wait + 1) * 1000));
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
async function each(items, job, at = 3) {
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

// Every animal with a photo and a French article, a little known at least: species, subspecies and
// genera, and the domestic animals Wikidata tells apart by their common name, the cat or the sheep.
// One class at a time: QLever gives each client only so much time a minute.
const taxa = [];
for (const c of Object.keys(CLASSES))
  taxa.push(
    ...(await kept(`taxa-${c}.json`, async () =>
      (
        await qlever(`SELECT ?t ?title ?fr ?latin ?en ?enwiki ?n (SAMPLE(?img) AS ?image) WHERE {
          { VALUES ?rank { wd:Q7432 wd:Q68947 wd:Q34740 } ?t wdt:P105 ?rank . }
          UNION { VALUES ?kind { wd:Q55983715 wd:Q116742203 } ?t wdt:P31 ?kind . }
          ?t wikibase:sitelinks ?n . FILTER(?n >= 30)
          ?t wdt:P18 ?img ; (wdt:P171|wdt:P279)+ wd:${c} .
          ?a schema:about ?t ; schema:isPartOf <https://fr.wikipedia.org/> ; schema:name ?title .
          ?t rdfs:label ?fr . FILTER(LANG(?fr) = "fr")
          OPTIONAL { ?t wdt:P225 ?latin }
          OPTIONAL { ?t rdfs:label ?en . FILTER(LANG(?en) = "en") }
          OPTIONAL { ?e schema:about ?t ; schema:isPartOf <https://en.wikipedia.org/> ; schema:name ?enwiki }
        } GROUP BY ?t ?title ?fr ?latin ?en ?enwiki ?n`)
      ).map((b) => ({
        id: id(b.t.value),
        title: b.title.value,
        fr: b.fr.value,
        latin: b.latin?.value,
        en: b.en?.value,
        enwiki: b.enwiki?.value,
        links: Number(b.n.value),
        image: decodeURIComponent(id(b.image.value)),
        classes: [c],
      })),
    )),
  );

/**
 * Known by a name Wikidata gives to no species, a family or an order, or the domestic form: looked up
 * by the title of their French article, with their class.
 */
const EXTRA = {
  Chien: "Q7377", Vache: "Q7377", Baleine: "Q7377", "Chauve-souris": "Q7377",
  Poule: "Q5113", Pingouin: "Q5113",
  Serpent: "Q10811", Tortue: "Q10811",
  Grenouille: "Q10908",
  "Grand requin blanc": "Q25371", Requin: "Q25371",
  Fourmi: "Q1390", Papillon: "Q1390", Moustique: "Q1390", Libellule: "Q1390", Sauterelle: "Q1390",
  Araignée: "Q1358", Scorpion: "Q1358",
  Crabe: "Q25364", Homard: "Q25364",
  Méduse: "Q25441",
  "Étoile de mer": "Q44631", Oursin: "Q44631",
};
const extra = await kept("extra.json", async () => {
  const titles = Object.keys(EXTRA);
  const r = await get(
    "https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&sites=frwiki&props=claims|sitelinks|labels" +
      `&languages=fr|en&titles=${encodeURIComponent(titles.join("|"))}`,
  );
  return Object.values(r.entities)
    .filter((e) => e.claims?.P18 && e.sitelinks?.frwiki)
    .map((e) => ({
      id: e.id,
      title: e.sitelinks.frwiki.title,
      fr: e.sitelinks.frwiki.title,
      en: e.labels?.en?.value,
      enwiki: e.sitelinks.enwiki?.title,
      links: Object.keys(e.sitelinks).length,
      image: e.claims.P18[0].mainsnak.datavalue.value,
      classes: [EXTRA[e.sitelinks.frwiki.title]],
    }));
});
for (const e of extra) if (!taxa.some((t) => t.id === e.id)) taxa.push(e);

/** « Lion », not « Lion (animal) ». */
const plain = (title) => title?.replace(/\s*\(.*\)$/, "");
const kind = (t) => CLASSES[Object.keys(CLASSES).find((c) => t.classes.includes(c))];
const capital = (s) => s[0].toUpperCase() + s.slice(1);

// Many articles are under the Latin name, « Canis lupus »: then the label, « loup », or the common
// name Wikidata gives, « hippopotame ».
const common = await kept("common2.json", async () => {
  const out = {};
  const ids = taxa.map((t) => t.id);
  const batches = [];
  for (let i = 0; i < ids.length; i += 50) batches.push(ids.slice(i, i + 50));
  await each(batches, async (batch) => {
    const r = await get(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims|labels&languages=en&ids=${batch.join("|")}`,
    );
    for (const [q, e] of Object.entries(r?.entities ?? {})) {
      const fr = (e.claims?.P1843 ?? [])
        .map((c) => c.mainsnak.datavalue?.value)
        .find((v) => v?.language === "fr");
      const en = (e.claims?.P1843 ?? []).map((c) => c.mainsnak.datavalue?.value).find((v) => v?.language === "en");
      out[q] = { fr: fr?.text, en: en?.text, label: e.labels?.en?.value };
    }
  });
  return out;
});
const latin = (t, s) =>
  !s || (t.latin && s.toLowerCase() === t.latin.toLowerCase()) || /^[A-Z][a-z]+ [a-z]+$/.test(s) && /[a-z]us$|[a-z]um$|[a-z]is$/.test(s);
const french = (t) => [t.title, t.fr, common[t.id]?.fr].map(plain).find((s) => !latin(t, s));
// Our own kind, Neanderthal and the others, are not animals to name in a party game.
const named = taxa.filter(
  (t) => french(t) && kind(t) && !/^(Homo|Australopithecus|Paranthropus|Ardipithecus)\b/.test(t.latin ?? "") && !/^Homme\b/.test(french(t)),
);

// How much each article was read: saved as it goes, as the API slows down whoever asks too fast.
const viewsFile = cache + "views.json";
const views = existsSync(viewsFile) ? JSON.parse(readFileSync(viewsFile, "utf8")) : {};
let fetched = 0;
await each(
  named.filter((t) => !(t.id in views)),
  async (t) => {
    const title = encodeURIComponent(t.title.replaceAll(" ", "_"));
    const r = await get(
      `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/fr.wikipedia/all-access/user/${title}/monthly/${FROM}/${TO}`,
    );
    // The middle month, times twelve: a month a bot spent on a page does not count.
    const months = (r?.items ?? []).map((i) => i.views).sort((x, y) => x - y);
    views[t.id] = 12 * (months[Math.floor(months.length / 2)] ?? 0);
    if (++fetched % 200 === 0) writeFileSync(viewsFile, JSON.stringify(views));
  },
  6,
);
writeFileSync(viewsFile, JSON.stringify(views));

// One article may stand for several taxa, the dog for instance: the most read keeps it.
const seen = new Set();
const ranked = named
  .sort((a, b) => views[b.id] - views[a.id])
  .filter((t) => !seen.has(french(t)) && seen.add(french(t)) && !seen.has(t.image) && seen.add(t.image))
  .slice(0, MOST);

// The photos: their size, and who to credit. Kept across runs.
const filesFile = cache + "files.json";
const files = existsSync(filesFile) ? JSON.parse(readFileSync(filesFile, "utf8")) : {};
{
  const missing = ranked.filter((t) => !(t.id in files));
  const batches = [];
  for (let i = 0; i < missing.length; i += 40) batches.push(missing.slice(i, i + 40));
  await each(batches, async (batch) => {
    const titles = batch.map((t) => `File:${t.image}`).join("|");
    const r = await get(
      "https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo" +
        `&iiprop=url|size|mime|extmetadata&iiurlwidth=${WIDTH}&titles=${encodeURIComponent(titles)}`,
    );
    const normal = Object.fromEntries((r.query.normalized ?? []).map((n) => [n.from, n.to]));
    const pages = Object.values(r.query.pages);
    for (const t of batch) {
      const title = normal[`File:${t.image}`] ?? `File:${t.image}`;
      const info = pages.find((p) => p.title === title)?.imageinfo?.[0];
      files[t.id] = info
        ? {
            src: info.thumburl.replace(/\?.*$/, ""),
            ratio: Math.round((info.thumbwidth / info.thumbheight) * 1000) / 1000,
            mime: info.mime,
            url: info.descriptionurl,
            licence: text(info.extmetadata?.LicenseShortName?.value),
            author: text(info.extmetadata?.Artist?.value),
          }
        : null;
    }
  });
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
const free = (licence) => /public domain|^PD|CC0|no restrictions/i.test(licence);
/** « Karon Liu at https://www.flickr.com/… » → « Karon Liu ». */
const who = (author) =>
  author
    ?.replace(/\s+(at|from|on|via)\s+\S*(https?:|www\.|flickr)\S*.*$/i, "")
    .replace(/^Photo:?\s*/i, "")
    .replace(/\s+\d\d:\d\d, .*\(UTC\)$/, "")
    .replace(/\.$/, "")
    .trim();
const unknown = (author) =>
  !author || author.length > 60 || /^(unknown|see |inconnu|anonym)|https?:|www\.|@/i.test(author);

/** What the file is named when it shows bones, a stuffed animal or a drawing: no photo of a living one. */
const NOT_ALIVE = /skelet|squelet|fossil|skull|crâne|cr[aâ]ne|holotype|specimen|spécimen|museum|muséum|mount|taxiderm|naturalis|illustration|drawing|dessin|plate|planche|painting|lithograph|engraving|gravure|reconstruction|restoration|model|replica|statue|display|exhibit|journal\.p|cast\b/i;

// A photo of a living animal, not a drawing nor bones, and each once: two names may lead to one file.
const shown = new Set();
const animals = ranked.filter((t) => {
  const f = files[t.id];
  if (!f || shown.has(f.src)) return false;
  shown.add(f.src);
  if (NOT_ALIVE.test(t.image) || NOT_ALIVE.test(decodeURIComponent(f?.url ?? ""))) return false;
  return f && /^image\/(jpeg|png|webp)$/.test(f.mime) && f.ratio > 0.5 && f.ratio < 2.2;
});
const level = (rank) => 1 + LEVELS.filter((n) => rank >= n).length;

/** Three others of the same class, about as well known. */
function wrongs(t, rank) {
  return animals
    .map((o, i) => [o, i])
    .filter(([o]) => o !== t && kind(o) === kind(t))
    .sort(([, i], [, j]) => Math.abs(i - rank) - Math.abs(j - rank))
    .slice(0, 3)
    .map(([o]) => o);
}
/** Where Wikidata only has the Latin name in English, mostly for genera. */
const ENGLISH = {
  Chimpanzé: "Chimpanzee", Cigogne: "Stork", "Poisson-pierre": "Stonefish", "Coccinelle asiatique": "Asian lady beetle",
  Ormeau: "Abalone", Nautile: "Nautilus", Allosaure: "Allosaurus", "Cuboméduse d'Australie": "Australian box jellyfish",
  "Argiope frelon": "Wasp spider", Hydre: "Hydra", Bouvreuil: "Bullfinch", Drosophile: "Fruit fly",
  Anophèle: "Anopheles mosquito", "Fer de lance commun": "Fer-de-lance", Gigantopithèque: "Gigantopithecus",
  "Lion des cavernes eurasiatique": "Eurasian cave lion", "Pie-grièche": "Shrike", Poulpe: "Octopus",
  "Escargot de bourgogne": "Roman snail", Sarcopte: "Scabies mite", Potamochère: "Red river hog",
  Spermophile: "Ground squirrel", Æpyornis: "Elephant bird", Marabout: "Marabou stork",
  "Squille multicolore": "Peacock mantis shrimp", Alose: "Shad", Tadorne: "Shelduck", "Bousier sacré": "Sacred scarab",
  Rollier: "Roller", Thon: "Tuna", "Vipère de Schlegel": "Eyelash viper", Cœlophysis: "Coelophysis",
  Babouk: "King baboon spider", "Mante orchidée": "Orchid mantis", "Pieuvre mimétique": "Mimic octopus",
};
const english = (t) =>
  ENGLISH[capital(french(t))] ??
  capital([t.enwiki, common[t.id]?.en, t.en, common[t.id]?.label].map(plain).find((s) => !latin(t, s)) ?? french(t));

const questions = [];
animals.forEach((t, rank) => {
  const wrong = wrongs(t, rank);
  if (wrong.length < 3) return;
  const f = files[t.id];
  // Shown under the answer even when the licence does not ask for it: the photo is someone's.
  const author = who(f.author);
  const credit = {
    licence: free(f.licence) ? "domaine public" : f.licence,
    url: f.url,
    ...(unknown(author) ? {} : { author }),
  };
  questions.push({
    level: level(rank),
    category: "Animaux",
    image: { src: f.src, kind: "photo", ratio: f.ratio, credit },
    fr: { text: "Quel est cet animal\u00a0?", answer: capital(french(t)), wrong: wrong.map((o) => capital(french(o))) },
    en: { text: "What animal is this?", answer: english(t), wrong: wrong.map(english) },
  });
});
writeFileSync(root + "src/game/questions/animals.json", JSON.stringify(questions, null, 1) + "\n");
const by = [1, 2, 3, 4, 5].map((l) => questions.filter((q) => q.level === l).length);
console.log(`${taxa.length} animals, ${named.length} with a French name, ${questions.length} questions by level: ${by}.`);
