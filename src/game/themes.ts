import type { Theme } from "./rules";
import themes from "./themes.json";

/** TypeScript cannot check the JSON's levels: themes.test.ts does. */
export const THEMES = themes as readonly Theme[];
