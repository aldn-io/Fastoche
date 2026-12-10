import { type Category, type Level, LEVELS, type Picture, type Question, shuffle } from "./rules";

/** What « Point commun » asks: what a group with it is called, men or mixed then women only, and its family. */
export interface Trait {
  family: string;
  /** Only shown, and only offered, in an adult round. */
  adult?: boolean;
  fr: readonly [string, string];
  en: string;
}

/** Someone or something « Point commun » can show. */
export interface Member {
  traits: readonly string[];
  /** Never a wrong answer when it is shown: true of it in a way, or too close to tell. */
  also: readonly string[];
  picture: Picture;
  woman?: boolean;
  adult?: boolean;
}

/** At most that many groups per trait and level: or the commonest traits would make up most of them. */
const GROUPS = 8;

/**
 * A few that share a trait, the answer, and three traits none of them has, of the same family
 * first (footballers against other sportsmen, Africa against other continents).
 */
export function groups<M extends Member>(
  members: readonly M[],
  traits: Readonly<Record<string, Trait>>,
  {
    category,
    shown,
    pool,
    has,
  }: {
    category: Category;
    /** How many each level shows: fewer to go by, the harder. */
    shown: Record<Level, number>;
    /** Who can be shown at a level. */
    pool: (m: M, level: Level) => boolean;
    /** Whether a member can be shown for a trait. */
    has: (m: M, trait: string) => boolean;
  },
): Question[] {
  const out: Question[] = [];
  const keys = Object.keys(traits);
  // The same few can share two traits (the G7 are in NATO): shown once.
  const seen = new Set<string>();
  for (const [key, trait] of Object.entries(traits))
    for (const level of LEVELS) {
      const n = shown[level];
      // The adult ones only for an adult trait, and only them.
      const all = shuffle(members.filter((m) => !!m.adult === !!trait.adult && pool(m, level) && has(m, key)));
      for (let i = 0; i + n <= all.length && i < GROUPS * n; i += n) {
        const group = all.slice(i, i + n);
        const id = group.map((m) => m.picture.src).sort().join();
        if (seen.has(id)) continue;
        seen.add(id);
        const held = new Set(group.flatMap((m) => [...m.traits, ...m.also]));
        const kin = (k: string) => Number(traits[k].family === trait.family);
        const wrong = shuffle(keys.filter((k) => !held.has(k) && !traits[k].adult))
          .sort((a, b) => kin(b) - kin(a))
          .slice(0, 3);
        if (wrong.length < 3) continue;
        const women = group.every((m) => m.woman);
        const fr = (k: string) => traits[k].fr[women ? 1 : 0];
        const en = (k: string) => traits[k].en;
        out.push({
          level,
          category,
          images: group.map((m) => m.picture),
          ...(trait.adult ? { adult: true } : {}),
          fr: { text: "Quel est leur point commun ?", answer: fr(key), wrong: wrong.map(fr) as [string, ...string[]] },
          en: { text: "What do they have in common?", answer: en(key), wrong: wrong.map(en) as [string, ...string[]] },
        });
      }
    }
  return out;
}
