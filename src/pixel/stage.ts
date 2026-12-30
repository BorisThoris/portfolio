// One clock for every picture on the page: 30 steps a second, only for what is on screen,
// and none at all while the tab is hidden, motion is paused, or the visitor asked for less.
import { useSyncExternalStore } from "react";

export type Sky = "auto" | "day" | "dusk" | "night";
type Settings = { still: boolean; sound: boolean; sky: Sky };

const reduced = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null;
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };
const keep = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* private window */ } };

const savedSky = read("sky");
let settings: Settings = {
  still: read("still") ? read("still") === "1" : Boolean(reduced?.matches),
  sound: false,
  sky: savedSky === "day" || savedSky === "dusk" || savedSky === "night" ? savedSky : "auto",
};
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const getSettings = () => settings;
export const useSettings = () => useSyncExternalStore(subscribe, getSettings, getSettings);

export function change(next: Partial<Settings>) {
  settings = { ...settings, ...next };
  if (next.still !== undefined) keep("still", next.still ? "1" : "0");
  if (next.sky !== undefined) keep("sky", next.sky);
  applySky();
  listeners.forEach((listener) => listener());
  wake();
}
reduced?.addEventListener("change", (event) => change({ still: event.matches }));

/** The hour the pictures show: the visitor's own, unless they picked one. */
export function hour() {
  if (settings.sky === "day") return 13;
  if (settings.sky === "dusk") return 18.9;
  if (settings.sky === "night") return 23;
  const now = new Date();
  return now.getHours() + now.getMinutes() / 60;
}
/** 0 in full day, 1 at night. */
export function darkness(at = hour()) {
  const rise = Math.min(1, Math.max(0, (at - 5.5) / 2.5)), set = Math.min(1, Math.max(0, (at - 17) / 3.5));
  return Math.max(1 - rise, set);
}
export function applySky() {
  document.documentElement.dataset.sky = darkness() > 0.45 ? "night" : "day";
}

type Actor = { step: (dt: number) => void; draw: () => void };
const actors = new Set<Actor>();
let frame = 0, last = 0;
function tick(now: number) {
  frame = 0;
  if (document.hidden || settings.still || !actors.size) return;
  if (now - last >= 31) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    for (const actor of actors) { actor.step(dt); actor.draw(); }
  }
  frame = requestAnimationFrame(tick);
}
function wake() { if (!frame) frame = requestAnimationFrame(tick); }
document.addEventListener("visibilitychange", wake);
export function enter(actor: Actor) { actors.add(actor); wake(); return () => { actors.delete(actor); }; }

let audio: AudioContext | null = null;
/** A short chip-tune note. Silent until the visitor turns sound on. */
export function beep(frequency: number, seconds = 0.08, type: OscillatorType = "square", volume = 0.05, slideTo?: number) {
  if (!settings.sound) return;
  audio ??= new AudioContext();
  const start = audio.currentTime, tone = audio.createOscillator(), gain = audio.createGain();
  tone.type = type;
  tone.frequency.setValueAtTime(frequency, start);
  if (slideTo) tone.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  tone.connect(gain).connect(audio.destination);
  tone.start(start); tone.stop(start + seconds);
}
