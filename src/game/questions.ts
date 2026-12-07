import type { Question } from "./rules";
import questions from "./questions.json";

/** TypeScript cannot check the JSON's levels and categories: questions.test.ts does. */
export const QUESTIONS = questions as unknown as readonly Question[];
