import { COPY, bare } from "@/i18n";
import { groups, type Trait } from "./common";
import { capitalize } from "@/lib/text";
import { type Level, type Picture, type Question, shuffle } from "./rules";

/** A country, as scripts/pictures.mjs writes them. */
export interface Country {
  code: string;
  /** As it reads after "It was": "the Netherlands". */
  fr: string;
  en: string;
  /** How well known its flag is. */
  level: Level;
  /** Afghanistan's is disputed: none. */
  flag?: Picture;
  /** Too small or too scattered: none. */
  shape?: { src: string; level: Level };
  /** Flags told apart by a detail. */
  lookalikes: readonly string[];
  /** The nearest on the map, the nearest first. */
  near: readonly string[];
  traits: readonly string[];
  also: readonly string[];
  population?: number;
  area?: number;
  gdp?: number;
  capital?: string;
}

export interface Countries {
  traits: Readonly<Record<string, Trait>>;
  countries: readonly Country[];
}

/** The nearest are drawn from that many, so that the wrong answers change from a game to the next. */
const CLOSEST = 5;

/** "Whose flag is this?", "Which country is this?": the lookalikes first, then neighbours. */
export function pictures({ countries }: Countries): Question[] {
  const by = new Map(countries.map((c) => [c.code, c]));
  const wrongs = (c: Country, own: readonly string[]) => {
    const near = [...shuffle(c.near.slice(0, CLOSEST)), ...c.near.slice(CLOSEST)];
    return [...new Set([...own, ...near])]
      .filter((code) => code !== c.code && by.has(code))
      .slice(0, 3)
      .map((code) => by.get(code)!);
  };
  const ask = (c: Country, picture: Picture, level: Level, wrong: Country[], flag: boolean): Question => ({
    level,
    category: flag ? "flags" : "countries",
    image: picture,
    fr: {
      text: flag ? COPY.fr.asks.flag : COPY.fr.asks.country,
      answer: c.fr,
      wrong: wrong.map((w) => w.fr) as [string, ...string[]],
    },
    en: {
      text: flag ? COPY.en.asks.flag : COPY.en.asks.country,
      answer: c.en,
      wrong: wrong.map((w) => w.en) as [string, ...string[]],
    },
  });
  return countries.flatMap((c) => [
    ...(c.flag ? [ask(c, c.flag, c.level, wrongs(c, c.lookalikes), true)] : []),
    ...(c.shape ? [ask(c, { src: c.shape.src, kind: "shape" }, c.shape.level, wrongs(c, []), false)] : []),
  ]);
}

/** How many flags in common shows. */
export const SHOWN: Record<Level, number> = { 1: 4, 2: 4, 3: 4, 4: 3, 5: 3 };

/** In common: flags that share a continent, a language, a money, a club. The well known go with the harder. */
export const inCommon = ({ traits, countries }: Countries): Question[] =>
  groups(
    // Named: what they share is asked, not whose flags they are.
    countries.flatMap((c) => (c.flag ? [{ ...c, picture: { ...c.flag, name: { fr: capitalize(bare(c.fr)), en: capitalize(bare(c.en)) } } }] : [])),
    traits,
    {
      category: "flags",
      shown: SHOWN,
      pool: (c, level) => c.level <= level && c.level >= level - 1,
      has: (c, trait) => c.traits.includes(trait),
    },
  );
