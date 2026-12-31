"use client";
import { create } from "zustand";

export type Settings = { theme: "dark" | "light" | "system"; textSize: "normal" | "large" | "xlarge"; reduceMotion: boolean; popups: boolean; rxLang: "en" | "hi" };
const DEFAULTS: Settings = { theme: "dark", textSize: "normal", reduceMotion: false, popups: true, rxLang: "en" };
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
  const dark = s.theme === "dark" || (s.theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
  root.dataset.theme = dark ? "dark" : "light";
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
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  const onScheme = () => apply(useSettings.getState());
  scheme.addEventListener("change", onScheme);
  return () => { window.removeEventListener("storage", onStorage); scheme.removeEventListener("change", onScheme); };
}

export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]) {
  const next = { ...useSettings.getState(), [k]: v };
  useSettings.setState(next);
  localStorage.setItem(KEY, JSON.stringify(next));
  apply(next);
}
