import { settings } from "./settings";

let audio: AudioContext | null = null;

/** Call it from a tap: a browser only lets a page make noise after one. */
export function allowSound() {
  audio ??= new AudioContext();
  audio.resume().catch(() => {});
}

function beep(type: OscillatorType, from: number, to: number, seconds: number, volume: number) {
  if (!audio || !settings().sound) return;
  const now = audio.currentTime;
  const tone = new OscillatorNode(audio, { type, frequency: from });
  const gain = new GainNode(audio, { gain: volume });
  tone.frequency.exponentialRampToValueAtTime(to, now + seconds);
  gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
  tone.connect(gain).connect(audio.destination);
  tone.start();
  tone.stop(now + seconds);
}

export const tick = () => beep("square", 1100, 800, 0.04, 0.15);

/** Time is up. An iPhone cannot vibrate from a page: it only gets the sound. */
export function buzz() {
  beep("sawtooth", 190, 150, 0.6, 0.4);
  if (settings().sound) navigator.vibrate?.(300);
}

export function boom() {
  beep("sawtooth", 220, 30, 0.9, 0.7);
  beep("square", 90, 25, 1.1, 0.6);
  if (settings().sound) navigator.vibrate?.([400, 80, 400]);
}
