"use client";
import { create } from "zustand";

export type Settings = { textSize: "normal" | "large" | "xlarge"; reduceMotion: boolean; popups: boolean; rxLang: "en" | "hi" };
const DEFAULTS: Settings = { textSize: "normal", reduceMotion: false, popups: true, rxLang: "en" };
const KEY = "clinova:settings"; // per browser, shared by all roles and tabs
const SIZE = { normal: "100%", large: "112.5%", xlarge: "125%" };

function read(): Settings {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULTS; // corrupt storage falls back to defaults
  }
}

function apply(s: Settings) {
  const root = document.documentElement;
  root.style.fontSize = SIZE[s.textSize];
  if (s.reduceMotion) root.dataset.motion = "reduce";
  else delete root.dataset.motion;
}

export const useSettings = create<Settings>(() => DEFAULTS);

export function initSettings() {
  const s = read();
  useSettings.setState(s);
  apply(s);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    const next = read();
    useSettings.setState(next);
    apply(next);
  };
  window.addEventListener("storage", onStorage);
  return () => window.removeEventListener("storage", onStorage);
}

export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
  const next = { ...useSettings.getState(), [k]: v };
  useSettings.setState(next);
  localStorage.setItem(KEY, JSON.stringify(next));
  apply(next);
}
