/**
 * Writes the questions about Eurostat's figures into src/game/questions.json, in place of the ones
 * already there: `node scripts/eurostat.mjs`. Run it again for newer figures, then read the diff.
 * The subjects are in eurostat-subjects.mjs.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { SUBJECTS } from "./eurostat-subjects.mjs";

const FILE = new URL("../src/game/questions.json", import.meta.url);
const API = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/";

const COUNTRIES = {
  FR: ["la France", "France"],
  DE: ["l'Allemagne", "Germany"],
  IT: ["l'Italie", "Italy"],
  ES: ["l'Espagne", "Spain"],
  PT: ["le Portugal", "Portugal"],
  BE: ["la Belgique", "Belgium"],
  NL: ["les Pays-Bas", "the Netherlands"],
  IE: ["l'Irlande", "Ireland"],
  AT: ["l'Autriche", "Austria"],
  DK: ["le Danemark", "Denmark"],
  SE: ["la Suède", "Sweden"],
  FI: ["la Finlande", "Finland"],
  NO: ["la Norvège", "Norway"],
  PL: ["la Pologne", "Poland"],
  HU: ["la Hongrie", "Hungary"],
  RO: ["la Roumanie", "Romania"],
  BG: ["la Bulgarie", "Bulgaria"],
  HR: ["la Croatie", "Croatia"],
  EL: ["la Grèce", "Greece"],
};

const french = (n, digits) => n.toFixed(digits).replace(".", ",");
const clock = (n) => [Math.floor(n / 60), String(n % 60).padStart(2, "0")];
/** Per unit: the smallest gap between answers, and how a figure reads in French and in English. */
const UNITS = {
  percent: { gap: 8, write: (n) => [`${french(n, 0)} %`, `${n.toFixed(0)}%`] },
  age: { write: (n) => [`${french(n, 0)} ans`, n.toFixed(0)] },
  years: { write: (n) => [`${french(n, 0)} ans`, `${n.toFixed(0)} years`] },
  children: { write: (n) => [french(n, 2), n.toFixed(2)] },
  rating: { write: (n) => [french(n, 1), n.toFixed(1)] },
  hours: { write: (n) => [`${french(n, 1)} heures`, `${n.toFixed(1)} hours`] },
  time: { write: (n) => [clock(n).join(" h "), `${clock(n)[0]}h ${clock(n)[1]}m`] },
  count: { gap: 10, write: (n) => [french(n, 0), n.toFixed(0)] },
  kilos: { write: (n) => [`${french(n, 0)} kilos`, `${n.toFixed(0)} kilos`] },
};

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
  const { write, gap: usual } = UNITS[subject.unit];
  const gap = subject.gap ?? usual;
  for (const kind of ["figure", "most", "least"]) {
    if (!subject[kind]) continue;
    const [level, ...texts] = subject[kind];
    let answers;
    if (kind === "figure")
      answers = figures(values, gap, texts[0])?.map(write).toSpliced(0, 0, write(values.FR));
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
    made.push({ level, category: "Société", study, fr, en });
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
  ({ level, category, ...rest }) =>
    `,\n  {\n    "level": ${level}, "category": "${category}",\n` +
    Object.entries(rest).map(([key, value]) => `    "${key}": ${line(value)}`).join(",\n") +
    "\n  }",
);
writeFileSync(FILE, `${kept}${blocks.join("")}\n]\n`);
console.log(`${made.length} questions`);
