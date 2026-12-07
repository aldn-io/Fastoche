# Fastoche

A French-language quiz for a group, played by passing one phone around.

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

The screen fills up with what is at stake, so everyone sees it before reading the question.

- 2 to 16 players, who answer in turn.
- Games of 10, 20, 30 or 50 questions, spread evenly over the levels. On the home screen, tap a glass to leave its level out, or open Catégories to choose the subjects; the lengths there are not enough questions for are switched off. No question comes up twice in a game, and a replay starts with the ones not asked yet.
- 80 questions with four shuffled answers, across geography, history, science, film, food, sport and more.
- On a phone the liquid follows the tilt of the screen (an iPhone asks for permission when the game starts).
- On a computer, the home page shows a QR code that opens the game on a phone; it can be played there too.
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

Questions are in `src/game/questions.json`:

```json
{
  "level": 1, "category": "Culture",
  "fr": { "text": "Question ?", "answer": "right answer", "wrong": ["wrong", "wrong", "wrong"] },
  "en": { "text": "Question?", "answer": "right answer", "wrong": ["wrong", "wrong", "wrong"] }
}
```

`en` is optional: without it the question stays in French. Its wrong answers go in the same order as the French ones.

Categories are listed in `src/game/rules.ts`. Level goes from 1 (Bébé Cadum) to 5 (Impossible). Write answers the way they read after "C'était": `le Mali`, `blanc`, `1789`. The buttons add the capital letter.

`npm test` checks that every question has a known level and category and four different answers, that none is there twice, and that each level has enough for the longest game.

## Deploying

CI (`.github/workflows/ci.yml`) runs the checks. On pull requests it also builds the arm64 image and smoke-tests it. On main, once the repository variable `DEPLOY` is `true`, it builds, tests and pushes the image to `ghcr.io/aldn-io/fastoche`.

GitHub never reaches the Kubernetes cluster. Next to it, `npm run k8s:follow` runs every minute, sees the new image and rolls it out from `deploy/k8s`. The set-up commands are described at the top of `scripts/k8s.mjs`.

`GET /version` returns the running image, its commit and when it was rolled out. Health checks use it too.
