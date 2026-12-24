"use client";
import { useEffect } from "react";
import { initSettings } from "@/lib/settings";
import { initStore } from "@/lib/store";

export default function StoreInit() {
  useEffect(() => {
    const stopStore = initStore();
    const stopSettings = initSettings();
    return () => {
      stopStore();
      stopSettings();
    };
  }, []);
  return null;
}
