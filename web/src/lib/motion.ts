import { useSyncExternalStore } from "react";

const query = () => window.matchMedia("(prefers-reduced-motion: reduce)");
const subscribe = (cb: () => void) => {
  const m = query();
  m.addEventListener("change", cb);
  const o = new MutationObserver(cb); // the Reduce motion setting writes data-motion on <html>
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
  return () => { m.removeEventListener("change", cb); o.disconnect(); };
};
const read = () => query().matches || document.documentElement.dataset.motion === "reduce";

/** True when the person prefers less motion (system setting or the app's own switch). False while prerendering, so hydration matches. */
export const useReducedMotion = () => useSyncExternalStore(subscribe, read, () => false);
