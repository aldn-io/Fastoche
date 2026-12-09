import { inCommon, type People, whoIs } from "../people";
import type { Category, Question, Topic } from "../rules";

/** One file per category. Each is a chunk of its own: a phone only downloads again the ones that changed. */
const FILES: Record<Topic, () => Promise<{ default: unknown }>> = {
  Arts: () => import("./arts.json"),
  "Cinéma et séries": () => import("./cinema-et-series.json"),
  Culture: () => import("./culture.json"),
  Gastronomie: () => import("./gastronomie.json"),
  Géographie: () => import("./geographie.json"),
  Histoire: () => import("./histoire.json"),
  Jeux: () => import("./jeux.json"),
  Littérature: () => import("./litterature.json"),
  Musique: () => import("./musique.json"),
  Sciences: () => import("./sciences.json"),
  Société: () => import("./societe.json"),
  Sport: () => import("./sport.json"),
};

/** All the questions, and the pictures to name: too heavy to come with the page. */
export async function loadQuestions(): Promise<readonly Question[]> {
  // Each says its category, one of the albums: Drapeaux, Pays, Animaux.
  const images = Promise.all([import("./images.json"), import("./animals.json")]).then((files) =>
    files.flatMap((file) => file.default as unknown as Question[]),
  );
  // Personnalités: the people, made into questions here, with other wrong names each time.
  const people = import("./people.json").then((file) => {
    const all = file.default as unknown as People;
    return [...whoIs(all), ...inCommon(all)];
  });
  const files = await Promise.all(
    Object.entries(FILES).map(async ([category, load]) => {
      // TypeScript cannot check what is in the JSON: questions.test.ts does.
      const questions = (await load()).default as Omit<Question, "category">[];
      return questions.map((q) => ({ ...q, category: category as Category }));
    }),
  );
  return [...files.flat(), ...(await images), ...(await people)];
}
