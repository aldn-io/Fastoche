import { COPY } from "@/i18n";
import { type Category, type Level, LEVELS, type Picture, type Question, shuffle } from "./rules";

/** What in common asks: what a group with it is called, men or mixed then women only, and its family. */
export interface Trait {
  family: string;
  /** Only shown, and only offered, in an adult round. */
  adult?: boolean;
  fr: readonly [string, string];
  en: string;
}

/** Someone or something in common can show. */
interface Member {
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
 * Three traits that not all of the group have, each of its own family and none of the answer's: offered
 * writers, footballers and cyclists, the odd one out is the answer. Families run short only for a
 * few traits: then the answer's, then any.
 */
function decoys(keys: readonly string[], traits: Readonly<Record<string, Trait>>, family: string) {
  const out: string[] = [];
  const families = new Set([family]);
  const take = (fits: (k: string) => boolean) => {
    for (const k of keys)
      if (out.length < 3 && !out.includes(k) && fits(k)) {
        out.push(k);
        families.add(traits[k].family);
      }
  };
  take((k) => !families.has(traits[k].family));
  take((k) => traits[k].family === family || !out.some((o) => traits[o].family === traits[k].family));
  take(() => true);
  return out;
}

/** A few that share a trait, the answer, and three traits not all of them have (decoys). */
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
        // A wrong answer only has to miss one of them: three writers and a singer are not writers.
        // Someone it is true of in a way (also) does not count as missing it.
        const everyone = (k: string) => group.every((m) => m.traits.includes(k) || m.also.includes(k));
        const wrong = decoys(
          shuffle(keys.filter((k) => k !== key && !everyone(k) && !traits[k].adult)),
          traits,
          trait.family,
        );
        if (wrong.length < 3) continue;
        const women = group.every((m) => m.woman);
        const fr = (k: string) => traits[k].fr[women ? 1 : 0];
        const en = (k: string) => traits[k].en;
        out.push({
          level,
          category,
          images: group.map((m) => m.picture),
          ...(trait.adult ? { adult: true } : {}),
          fr: { text: COPY.fr.asks.common, answer: fr(key), wrong: wrong.map(fr) as [string, ...string[]] },
          en: { text: COPY.en.asks.common, answer: en(key), wrong: wrong.map(en) as [string, ...string[]] },
        });
      }
    }
  return out;
}
