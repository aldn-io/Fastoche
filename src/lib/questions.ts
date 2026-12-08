import { useEffect, useState } from "react";
import { loadQuestions } from "@/game/questions";
import type { Question } from "@/game/rules";

const RETRY = 3000;
let loaded: readonly Question[] | null = null;
let loading: Promise<readonly Question[]> | null = null;

/** Keeps trying: the network may be down for a while. */
async function load(): Promise<readonly Question[]> {
  for (;;) {
    try {
      return (loaded = await loadQuestions());
    } catch {
      await new Promise((resolve) => setTimeout(resolve, RETRY));
    }
  }
}

/** The questions, fetched once the page shows; null until they are all there. */
export function useQuestions() {
  const [questions, setQuestions] = useState(loaded);
  useEffect(() => {
    let mounted = true;
    loading ??= load();
    loading.then((all) => {
      if (mounted) setQuestions(all);
    });
    return () => {
      mounted = false;
    };
  }, []);
  return questions;
}
