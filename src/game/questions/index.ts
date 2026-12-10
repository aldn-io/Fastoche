import { type Countries, inCommon as countriesInCommon, most, pictures } from "../countries";
import { inCommon, type People, whoIs } from "../people";
import type { Category, Question, Topic } from "../rules";

/** One file per category. Each is a chunk of its own: a phone only downloads again the ones that changed. */
const FILES: Record<Topic, () => Promise<{ default: unknown }>> = {
  arts: () => import("./arts.json"),
  film: () => import("./film.json"),
  culture: () => import("./culture.json"),
  food: () => import("./food.json"),
  geography: () => import("./geography.json"),
  history: () => import("./history.json"),
  games: () => import("./games.json"),
  literature: () => import("./literature.json"),
  music: () => import("./music.json"),
  science: () => import("./science.json"),
  society: () => import("./society.json"),
  sport: () => import("./sport.json"),
};

/** All the questions, and the pictures to name: too heavy to come with the page. */
export async function loadQuestions(): Promise<readonly Question[]> {
  const animals = import("./animals.json").then((file) => file.default as unknown as Question[]);
  // Flags and countries: made into questions here.
  const countries = import("./countries.json").then((file) => {
    const all = file.default as unknown as Countries;
    return [...pictures(all), ...countriesInCommon(all), ...most(all)];
  });
  // People: made into questions here, with other wrong names each time.
  const people = import("./people.json").then((file) => {
    const all = file.default as unknown as People;
    return [...whoIs(all), ...inCommon(all)];
  });
  // For adults: each in its own category, dealt only when the +18 switch is on.
  const adult = import("./adult.json").then((file) =>
    (file.default as unknown as Question[]).map((q) => ({ ...q, adult: true })),
  );
  const files = await Promise.all(
    Object.entries(FILES).map(async ([category, load]) => {
      // TypeScript cannot check what is in the JSON: questions.test.ts does.
      const questions = (await load()).default as Omit<Question, "category">[];
      return questions.map((q) => ({ ...q, category: category as Category }));
    }),
  );
  return [...files.flat(), ...(await adult), ...(await countries), ...(await animals), ...(await people)];
}
