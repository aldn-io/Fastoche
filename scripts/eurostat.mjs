/**
 * Writes the questions about Eurostat's figures into src/game/questions/society.json, in place of
 * the ones already there: `node scripts/eurostat.mjs`. Run it again for newer figures, then read the diff.
 *
 * data/eurostat.json holds the words: how a figure reads in each language, the countries' names,
 * and the subjects. Only the sentences are written there: figures, countries and years come from
 * Eurostat. `{y}` is the year.
 * - `figure`: the answer is France's figure, the wrong ones are other countries'.
 * - `most`, `least`: the answer is a country, the wrong ones are clearly behind it.
 * Each is [level, French, English].
 * `top` is how many of the leading countries may be the answer, 5 if it is not there.
 * `gap` is the smallest difference between the right answer and the others, in the unit's terms.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const FILE = new URL("../src/game/questions/society.json", import.meta.url);
const DATA = JSON.parse(readFileSync(new URL("data/eurostat.json", import.meta.url), "utf8"));
const { countries: COUNTRIES, subjects: SUBJECTS } = DATA;
const API = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/";

const LANGS = ["fr", "en"];
const clock = (n) => ({ h: Math.floor(n / 60), m: String(n % 60).padStart(2, "0") });
/** How a figure reads in each language, as its unit says. */
const write = ({ digits, ...unit }) => (n) =>
  LANGS.map((lang) => {
    const parts = digits === undefined ? clock(n) : { n: n.toFixed(digits).replace(".", DATA.decimal[lang]) };
    return unit[lang].replace(/\{(\w)\}/g, (_, k) => parts[k]);
  });

/** The latest year with enough countries, France being one if its figure is asked for. */
async function load({ data, figure }) {
  const [code, filters] = data.split("?");
  const geo = Object.keys(COUNTRIES).map((c) => `geo=${c}`).join("&");
  const response = await fetch(`${API}${code}?${filters}&${geo}&sinceTimePeriod=2010&format=JSON&lang=FR`);
  const body = await response.json();
  if (!response.ok || !body.value) throw new Error(`${data}: ${JSON.stringify(body).slice(0, 300)}`);
  const { id, size, dimension, value, status = {} } = body;
  // One series per country: a filter left out would mix figures up.
  id.forEach((d, i) => {
    if (d !== "geo" && d !== "time" && size[i] !== 1) throw new Error(`${data}: ${d} is not filtered`);
  });
  if (id.at(-2) !== "geo" || id.at(-1) !== "time") throw new Error(`${data}: ${id}`);
  const years = dimension.time.category.index;
  for (const year of Object.keys(years).sort().reverse()) {
    const values = {};
    for (const [country, row] of Object.entries(dimension.geo.category.index)) {
      const cell = row * size.at(-1) + years[year];
      // "u" is Eurostat's flag for a figure it calls unreliable.
      if (value[cell] === undefined || status[cell]?.includes("u")) continue;
      const [hours, minutes] = String(value[cell]).split(":").map(Number);
      values[country] = minutes === undefined ? hours : hours * 60 + minutes;
    }
    if ((!figure || values.FR !== undefined) && Object.keys(values).length >= 8)
      return { year, code, label: body.label, values };
  }
  throw new Error(`${data}: no year with enough countries`);
}

/** A number that only depends on the text, so that running the script again changes nothing. */
const hash = (s) => createHash("sha256").update(s).digest().readUInt32BE();

/** Three other countries' figures, as far from France's and from each other as can be. */
function figures(values, gap, seed) {
  const others = [...new Set(Object.values(values))].sort((a, b) => a - b);
  const sets = [];
  for (const a of others)
    for (const b of others)
      for (const c of others) {
        if (!(a < b && b < c)) continue;
        const all = [values.FR, a, b, c].sort((x, y) => x - y);
        const apart = Math.min(...all.slice(1).map((n, i) => n - all[i]));
        if (apart >= gap) sets.push({ wrong: [a, b, c], apart, rank: all.indexOf(values.FR) });
      }
  if (!sets.length) return;
  // Not always in the middle: France's rank is drawn among the possible ones.
  const ranks = [...new Set(sets.map((s) => s.rank))].sort();
  const rank = ranks[hash(seed) % ranks.length];
  return sets.filter((s) => s.rank === rank).sort((a, b) => b.apart - a.apart)[0].wrong;
}

const used = {};
/** A country ahead of three others. */
function countries(values, gap, sign, seed, top = 5) {
  const ranked = Object.keys(values).sort((a, b) => sign * (values[b] - values[a]));
  const behind = (c) => ranked.filter((o) => sign * (values[c] - values[o]) >= gap);
  // One of the first, the one least often the answer so far.
  const [answer] = ranked
    .slice(0, top)
    .filter((c) => behind(c).length >= 3)
    .sort((a, b) => (used[a] ?? 0) - (used[b] ?? 0));
  if (!answer) return;
  used[answer] = (used[answer] ?? 0) + 1;
  const wrong = behind(answer).sort((a, b) => hash(seed + a) - hash(seed + b));
  return [answer, ...wrong.slice(0, 3)];
}

const made = [];
for (const subject of SUBJECTS) {
  const { year, code, label, values } = await load(subject);
  const unit = DATA.units[subject.unit];
  const gap = subject.gap ?? unit.gap;
  for (const kind of ["figure", "most", "least"]) {
    if (!subject[kind]) continue;
    const [level, ...texts] = subject[kind];
    let answers;
    if (kind === "figure")
      answers = figures(values, gap, texts[0])?.map(write(unit)).toSpliced(0, 0, write(unit)(values.FR));
    else {
      const picked = countries(values, gap, kind === "most" ? 1 : -1, texts[0], subject.top);
      answers = picked?.map((c) => COUNTRIES[c]);
      if (picked) console.log(" ", picked.map((c) => `${c} ${values[c]}`).join(", "));
    }
    if (!answers) {
      console.log(`SKIPPED, answers too close: ${texts[0]}`);
      continue;
    }
    const [fr, en] = texts.map((text, lang) => {
      const [answer, ...wrong] = answers.map((a) => a[lang]);
      return { text: text.replace("{y}", year), answer, wrong };
    });
    const study = {
      by: "Eurostat",
      year: Number(year),
      details: `${label}, ${subject.data}`,
      url: `https://ec.europa.eu/eurostat/databrowser/view/${code}/default/table?lang=fr`,
    };
    console.log(`${level} ${fr.text} ${fr.answer} / ${fr.wrong.join(" / ")}${kind === "figure" ? ` (${values.FR})` : ""}`);
    made.push({ level, study, fr, en });
  }
}

// The other questions keep their text as it is: the ones from here are always last.
const written = readFileSync(FILE, "utf8");
const first = written.search(/,\n {2}\{\n[^\n]*\n {4}"study": \{"by": "Eurostat"/);
const kept = first < 0 ? written.replace(/\n\]\s*$/, "") : written.slice(0, first);
const own = JSON.parse(`${kept}]`);
if (JSON.parse(written).some((q, i) => i >= own.length && q.study?.by !== "Eurostat"))
  throw new Error("A question was added after Eurostat's: move it before them.");

const line = (value) =>
  JSON.stringify(value, null, 1).replace(/\n\s*/g, " ").replace(/([{[]) /g, "$1").replace(/ ([}\]])/g, "$1");
const blocks = made.map(
  ({ level, ...rest }) =>
    `,\n  {\n    "level": ${level},\n` +
    Object.entries(rest).map(([key, value]) => `    "${key}": ${line(value)}`).join(",\n") +
    "\n  }",
);
writeFileSync(FILE, `${kept}${blocks.join("")}\n]\n`);
console.log(`${made.length} questions`);
