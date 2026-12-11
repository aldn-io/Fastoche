# Fastoche

A French-language party game, a quiz above all, for a group, played by passing one phone around.

There are five levels of question and two modes, which set what a question is worth:

| Level | Fastoche | Balèze |
| --- | --- | --- |
| Bébé Cadum | 5 | 1 |
| Facile | 4 | 2 |
| Moyen | 3 | 3 |
| Difficile | 2 | 4 |
| Impossible | 1 | 5 |

- **Fastoche**: the easier the question, the more it costs to get it wrong. A right answer costs nothing.
- **Balèze**: the harder the question, the more a miss costs, but a right answer lets you hand out that amount to the other players.

A game is a quiz by default. Under Jeux on the home screen, seven other games can be mixed in or replace it; the ones switched on share the rounds equally:

| Game | How it goes |
| --- | --- |
| Images | A flag, a country's outline, a famous face or an animal, and four answers to choose from. |
| Point commun | Two to four famous faces, or countries named under their flags: tell what they share (footballers, royals, NATO members, Spanish-speaking countries…). |
| 7 secondes | Name a few things that fit a theme before the clock runs out. The others judge. |
| Patate chaude | Name something that fits the theme and pass the phone, which blows up after 15 to 40 seconds. Whoever holds it loses the round. |
| Juste chiffre | Everyone calls out a number or a year. The furthest off loses the round. |
| Enchères | Bet on how many things you can name in 30 seconds. The highest bid plays, and a bet won always hands out the stake. |
| Qui le premier | The game draws two to seven players. Someone else holds the phone, reads them the question and sees the answer. The first one right hands out the stake. From 3 players. |

They use the same levels and stakes.

Événements is switched on with the games but makes no rounds of its own; it needs two players, and Catégories sorts which events there can be. Between two rounds, 15 times in 100, one starts and lasts 4 to 10 rounds: two players linked (when one drinks, so does the other), a word someone can no longer say, a head that must not move… The game says when each starts and ends, and counts the sips the links move (`src/game/events.ts`). Rooms where everyone answers on their own phone have none.

The screen fills up with what is at stake, so everyone sees it before reading the question.

- 2 to 16 players, who answer in turn.
- Games of 10, 20, 30 or 50 questions, spread evenly over the levels and the categories. On the home screen, tap a glass to leave its level out, or open Catégories to choose the subjects; the lengths there are not enough questions for are switched off. Categories only sort the quiz and Qui le premier. No question or theme comes up twice in a game, and in a replay each category starts with the ones not asked yet.
- An adult switch (+18) at the bottom of Catégories, off by default. When on, one round in four is for adults, as long as the games chosen have some: adult trivia in the quiz and Qui le premier (`src/game/questions/adultes.json`, each question with its own category), and adult-film actors in Images and Point commun. A question for adults has `adult: true`; nothing else ever deals it.
- On a computer, « Grand écran » (`/salle`): the game shows on the big screen and everyone answers from their own phone. The players scan the QR code (or type the four-letter code) and give a name; the computer chooses the games (Quiz, Images, Point commun), the levels, the categories, the length and the time to answer. The first right answer wins the round; wrong answers, and the last one, lose it. Several rooms can play at once. On the phone, « Scanner un QR code » under the settings reads a big screen's QR code with the camera (or takes its four-letter code), so that a site added to the home screen stays in the app. Or, in its other mode, one phone runs the usual game, opened from the screen's QR code (`/?ecran=CODE`), and the screen shows each round as the phone does.
- About 10,000 questions with shuffled answers, across geography, history, science, film, food, sport and more.
- On a phone the liquid follows the tilt of the screen (an iPhone asks for permission when the game starts).
- The game is played upright: a phone held sideways is asked to turn back.
- On a computer, the home page shows a QR code that opens the game on a phone; it can be played there too.
- The questions load in the background once the home screen shows. After that, a game needs no network.
- The flag on a question switches the game to English, and back.
- The totals stay hidden until the end: what each player took and, in Balèze, what they handed out.

## Run it

Built with Next.js, React and TypeScript. Needs Node 24.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Player names are remembered in the browser and never leave it. A phone can add the game to its home screen and open it full screen.

Checks, as CI runs them: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

## Where things are

- `src/game`: the rules, the questions and the game's state, with no interface code. Tested.
- `src/components`: one component per screen.
- `src/lib/sea.ts`: the animated liquid, drawn on a canvas. `tilt.ts` leans it with the phone, `soak.ts` keeps the texts readable in and out of it.
- `src/app`: the page, the stylesheet, the manifest and `/version`.

## Add questions

Questions are in `src/game/questions`, one file per category:

```json
{
  "level": 1,
  "fr": { "text": "Question ?", "answer": "right answer", "wrong": ["wrong", "wrong", "wrong"] },
  "en": { "text": "Question?", "answer": "right answer", "wrong": ["wrong", "wrong", "wrong"] }
}
```

`en` is optional: without it the question stays in French. It has as many wrong answers as the French, in the same order. A question takes any number of them from one up: a true or false has a single wrong answer.

A new category goes in `src/game/rules.ts`, `src/game/copy.ts` and `src/game/questions/index.ts`. Level goes from 1 (Bébé Cadum) to 5 (Impossible). Write answers the way they read after "C'était": `le Mali`, `blanc`, `1789`. The buttons add the capital letter.

`Société` questions are about what people do and think, in France above all. Put the year in the question, so that it stays true. Each one needs a `study`, shown as a link under the answer ("Source : Ifop, 2019"):

```json
"study": { "by": "Ifop", "year": 2019, "details": "for whom, how many people, when", "url": "https://where-the-figure-can-be-read" }
```

The ones from Eurostat, at the end of `societe.json`, are written by a script, so don't edit them there: the sentences are in `scripts/eurostat-subjects.mjs`, and `node scripts/eurostat.mjs` fills in the latest figures. Add your own questions before them.

`source` is only there for a question taken from a quiz API (see [Credits](#credits)). Its name is shown under the answer.

`npm test` checks that every question has a known level and different answers, as many in each language, that none is there twice, and that each level has enough for the longest game.

## Add themes

The themes of 7 secondes, Patate chaude and Enchères are in `src/game/themes.json`:

```json
{"level": 3, "n": 3, "fr": "fromages qui puent", "en": "smelly cheeses"}
```

`n` is how many to name in 7 seconds. Write them to read after a number ("Cite 3 fromages qui puent"), and choose ones with plenty of answers: Patate chaude goes round the whole group.

## Add pictures

The flags of Images are fetched by `node scripts/flags.mjs`, in their real proportions. Then `node scripts/pictures.mjs` draws the outlines into `public/pictures` and writes `src/game/questions/countries.json`, one country a line: its name, flag, outline, levels, the flags that look like it, its neighbours, its figures from Wikidata (population, area, GDP, capital) and from the World Bank (forest cover, life expectancy, and the mean temperature and rain of 1991-2020), and its traits (continent, official languages, money, the clubs it belongs to, island or landlocked, monarchy, size, wealth, forest, climate, life expectancy). Clubs everyone knows (EU, euro, NATO, G7, G20, OPEC, BRICS…) are listed by hand in the script, as of 2026: Wikidata misses a member now and then. `src/game/countries.ts` makes the countries into the flags and outlines of Images, the flag groups of Point commun, and the quiz questions that ask which of four countries has the most people, forest, rain… (the first always well ahead of the next). Change the levels, the names or the traits in the script, not in the JSON. A picture question is a question with an `image` (or `images` for Point commun), and its own `category`; the other games never play it.

The famous people are written by `node scripts/people.mjs` into `src/game/questions/people.json`, one person a line: everyone with a photo on Wikidata and an article on French Wikipedia, ranked by how much French readers looked them up since 2020, with what they are known for (read in their short description on Wikidata) and what else they did (their occupations there). Adult-film actors, known as such by their description, are ranked apart (the 400 best known, with a lower bar) and marked `adult`; each of their photos was looked at, and the few that show more than a portrait are listed in the script. They are not questions: `src/game/people.ts` makes them into « Qui est-ce ? » for Images, the wrong names sharing their sex, their trade and their era and changing at each visit, and into the groups of Point commun, whose wrong answers none of them is. Their photos are shown straight from Wikimedia Commons. The animals are written the same way by `node scripts/animals.mjs` into `src/game/questions/animals.json`: species with a French name, ranked by how much their article was read over the last year, the wrong answers of the same class. What the script fetches is kept in `node_modules/.cache/people`: delete it to fetch afresh.

Juste chiffre has no list of its own: it takes the questions whose answers are all numbers, when they come from a study or ask for a year (`isFigure` in `src/game/rules.ts`). Qui le premier takes the ones that can follow « peut me dire… » and make sense without their choices, up to Difficile (`isOpen`).

## Credits

Questions with a `source` in `src/game/questions` were translated, sorted and sometimes reworded from these, with the help of an AI model. Each keeps its source's terms:

- `opentdb`: [Open Trivia DB](https://opentdb.com/), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), and so are the adapted versions here.
- `the-trivia-api`: [The Trivia API](https://the-trivia-api.com/), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).
- `quizapi`: Quiz API v2 - Jonathan Moreschi (https://quizzapi.jomoreschi.fr/), under its [terms of use](https://github.com/Eromnoj/quizzAPIv2/blob/HEAD/TERMS.md), for non-commercial use.

Flags come from [Wikimedia Commons](https://commons.wikimedia.org/), the file Wikidata gives for each country; they are in the public domain but for Oman's, whose licence is shown under the answer. Photos of people and animals come from Wikimedia Commons too, each with its author and licence under the answer. Outlines from [Natural Earth](https://www.naturalearthdata.com/) (public domain) through [world-atlas](https://github.com/topojson/world-atlas) (ISC). Countries' figures come from [Wikidata](https://www.wikidata.org/) (CC0) and the [World Bank](https://data.worldbank.org/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)): forest and life expectancy from its open data, temperature and rain from its [Climate Change Knowledge Portal](https://climateknowledgeportal.worldbank.org/) (CRU data).

Fastoche is free and without ads. The last two do not allow commercial use.

## Deploying

CI (`.github/workflows/ci.yml`) runs the checks. On pull requests it also builds the arm64 image and smoke-tests it. On main, once the repository variable `DEPLOY` is `true`, it builds, tests and pushes the image to `ghcr.io/aldn-io/fastoche`.

GitHub never reaches the Kubernetes cluster. Next to it, `npm run k8s:follow` runs every minute, sees the new image and rolls it out from `deploy/k8s`. The set-up commands are described at the top of `scripts/k8s.mjs`.

`GET /version` returns the running image, its commit and when it was rolled out. Health checks use it too.

## License

The code is under the [PolyForm Noncommercial License 1.0.0](LICENSE): you can read, use and change it for any non-commercial purpose, but not for commercial use.

If you use it, please credit Antonin Laudon ([aldn.io](https://aldn.io)).

The questions, flags and photos that come from other sources keep the terms listed under Credits, and are not covered by it. All other text, and the name and icon, are all rights reserved.

## Grand écran

The computer runs the game (`src/components/party/Host.tsx`, rules in `src/party/match.ts` and `src/party/sips.ts`); the server only passes messages (`src/app/api/salle`, rooms in `src/party/rooms.ts`). Each screen keeps a server-sent event stream open and posts what it says. Rooms live in the server's memory, so there must be one replica, and a restart ends the games under way. An idle room goes after 30 minutes. Answers are timed by the server when it gets them. The big screen chooses a game with the phone's own settings (`src/components/GameSettings.tsx`, shared with the home screen). In the screen mode, the phone sends what it shows (`src/party/mirror.ts`) after every change.
