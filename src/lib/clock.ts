import { useEffect, useState } from "react";
import { buzz } from "./sound";

/** Time to read the theme before the clock starts, in milliseconds. */
const READING = 1500;

/** Counts down from `total` seconds while `on`, then buzzes. `started` is false during the reading. */
export function useClock(total: number, on: boolean) {
  const [left, setLeft] = useState(total + 2);
  useEffect(() => {
    if (!on) return;
    const end = performance.now() + READING + total * 1000;
    const timer = setInterval(() => {
      const now = Math.max(0, Math.ceil((end - performance.now()) / 1000));
      setLeft(now);
      if (now) return;
      clearInterval(timer);
      buzz();
    }, 100);
    return () => clearInterval(timer);
  }, [total, on]);
  return { left: Math.min(total, left), started: left <= total };
}

/** Keeps the phone from going to sleep while `on`: nobody touches it then. */
export function useAwake(on: boolean) {
  useEffect(() => {
    if (!on || !("wakeLock" in navigator)) return;
    // Refused (low battery), the phone simply sleeps as usual.
    const lock = navigator.wakeLock.request("screen").catch(() => null);
    return () => void lock.then((l) => l?.release());
  }, [on]);
}
