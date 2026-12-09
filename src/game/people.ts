import { type Level, LEVELS, type Picture, type Question, shuffle } from "./rules";

/** Someone « Images » and « Point commun » show, as scripts/people.mjs writes them. */
export interface Person {
  name: string;
  /** When English writes it otherwise. */
  en?: string;
  level: Level;
  /** What they are known for, broadly: the wrong names in « Images » do the same. */
  family: string;
  woman?: true;
  sex?: "other";
  born?: number;
  /** What their description on Wikidata says they are, what they are known for first. */
  traits: readonly string[];
  /** Other things they did, by their occupations on Wikidata: never a wrong answer for them either. */
  also: readonly string[];
  photo: { src: string; ratio: number; credit: NonNullable<Picture["credit"]> };
}

/** What a group of people with a trait is called: men or mixed, then women only. */
export interface Trait {
  family: string;
  fr: readonly [string, string];
  en: string;
}

export interface People {
  traits: Readonly<Record<string, Trait>>;
  /** The best known first. */
  people: readonly Person[];
}

const photo = ({ photo }: Person): Picture => ({ ...photo, kind: "photo" });
const english = (p: Person) => p.en ?? p.name;

/** How far down the list a wrong name can be: about as well known. */
const NEAR = 120;
/** The wrong names are drawn from that many of the closest, so that they change from a game to the next. */
const CLOSEST = 6;
/** And the next ones, for when some share a name. */
const KEPT = CLOSEST + 4;

/** « Qui est-ce ? »: a photo, and three others of the same family and sex, born around the same time. */
export function whoIs({ people }: People): Question[] {
  const groups = new Map<string, number[]>();
  const key = (p: Person) => `${p.family} ${p.woman ? "f" : (p.sex ?? "m")}`;
  people.forEach((p, i) => {
    const group = groups.get(key(p));
    if (group) group.push(i);
    else groups.set(key(p), [i]);
  });
  const at = new Map<number, number>();
  for (const group of groups.values()) group.forEach((rank, i) => at.set(rank, i));

  return people.flatMap((p, rank): Question[] => {
    const group = groups.get(key(p))!;
    const i = at.get(rank)!;
    const names = new Set([p.name, english(p)]);
    // The closest few, kept in order as the group is read: sorting it all, for each, takes too long on a phone.
    const best: { o: Person; far: number }[] = [];
    for (let j = Math.max(0, i - NEAR); j < Math.min(group.length, i + NEAR); j++) {
      const o = people[group[j]];
      const far = (p.born && o.born ? Math.abs(p.born - o.born) / 15 : 2) + Math.abs(group[j] - rank) / 150;
      if (best.length === KEPT && far >= best[KEPT - 1].far) continue;
      if (names.has(o.name) || names.has(english(o))) continue;
      let k = Math.min(best.length, KEPT - 1);
      while (k > 0 && best[k - 1].far > far) k--;
      best.splice(k, 0, { o, far });
      if (best.length > KEPT) best.pop();
    }
    const wrong: Person[] = [];
    for (const { o } of shuffle(best.slice(0, CLOSEST)).concat(best.slice(CLOSEST))) {
      if (wrong.length === 3) break;
      if (wrong.some((w) => w.name === o.name || english(w) === english(o))) continue;
      wrong.push(o);
    }
    if (wrong.length < 3) return [];
    return [
      {
        level: p.level,
        category: "Personnalités",
        image: photo(p),
        fr: { text: "Qui est-ce ?", answer: p.name, wrong: wrong.map((o) => o.name) as [string, ...string[]] },
        en: { text: "Who is this?", answer: english(p), wrong: wrong.map(english) as [string, ...string[]] },
      },
    ];
  });
}

/** How many photos « Point commun » shows: fewer to go by, the harder. */
export const SHOWN: Record<Level, number> = { 1: 4, 2: 4, 3: 4, 4: 3, 5: 2 };
/** At most that many groups per trait and level: or actors and politicians would make up most of them. */
const GROUPS = 8;

/**
 * « Point commun »: a few people who share a trait, the answer, and three traits none of them has,
 * of the same family first (footballers against other sportsmen).
 */
export function inCommon({ traits, people }: People): Question[] {
  const out: Question[] = [];
  const keys = Object.keys(traits);
  for (const [key, trait] of Object.entries(traits))
    for (const level of LEVELS) {
      const n = SHOWN[level];
      // Known for it first: an actor who once sang is no singer.
      const pool = shuffle(people.filter((p) => p.level === level && p.traits[0] === key));
      for (let i = 0; i + n <= pool.length && i < GROUPS * n; i += n) {
        const group = pool.slice(i, i + n);
        const held = new Set(group.flatMap((p) => [...p.traits, ...p.also]));
        const kin = (k: string) => Number(traits[k].family === trait.family);
        const wrong = shuffle(keys.filter((k) => !held.has(k)))
          .sort((a, b) => kin(b) - kin(a))
          .slice(0, 3);
        if (wrong.length < 3) continue;
        const women = group.every((p) => p.woman);
        const fr = (k: string) => traits[k].fr[women ? 1 : 0];
        const en = (k: string) => traits[k].en;
        out.push({
          level,
          category: "Personnalités",
          images: group.map(photo),
          fr: { text: "Quel est leur point commun ?", answer: fr(key), wrong: wrong.map(fr) as [string, ...string[]] },
          en: { text: "What do they have in common?", answer: en(key), wrong: wrong.map(en) as [string, ...string[]] },
        });
      }
    }
  return out;
}
