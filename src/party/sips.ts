import type { Result } from "./protocol";

export interface Answer {
  /** Right or not. */
  right: boolean;
  /** The answer picked, as shown on the phones. */
  pick: number;
  /** When the server got it. */
  at: number;
}

/**
 * Who drinks, and who hands out, once a round is over:
 * - the first right answer hands out the sips;
 * - a wrong answer drinks them, and no answer counts as a wrong one;
 * - the last to answer drinks them too, so a wrong last answer drinks twice. Without an answer, all
 *   of those are last. Alone, nobody is.
 */
export function settle(
  playing: readonly string[],
  answers: ReadonlyMap<string, Answer>,
  sips: number,
): { results: Record<string, Result>; giver: string | null } {
  const given = playing.filter((id) => answers.has(id)).sort((a, b) => answers.get(a)!.at - answers.get(b)!.at);
  const silent = playing.filter((id) => !answers.has(id));
  const giver = given.find((id) => answers.get(id)!.right) ?? null;
  const last = new Set(playing.length < 2 ? [] : silent.length ? silent : given.slice(-1));
  const results: Record<string, Result> = {};
  for (const id of playing) {
    const answer = answers.get(id);
    const right = !!answer?.right;
    results[id] = {
      pick: answer?.pick ?? null,
      right,
      drink: (right ? 0 : sips) + (last.has(id) ? sips : 0),
      ...(id === giver ? { first: true as const } : {}),
      ...(last.has(id) ? { last: true as const } : {}),
    };
  }
  return { results, giver };
}

/** A hand-out is fair: whole sips, to others in the round, as many as there are to give. */
export function isFair(to: Readonly<Record<string, number>>, giver: string, playing: readonly string[], sips: number) {
  const entries = Object.entries(to);
  return (
    entries.every(([id, n]) => id !== giver && playing.includes(id) && Number.isInteger(n) && n > 0) &&
    entries.reduce((sum, [, n]) => sum + n, 0) === sips
  );
}
