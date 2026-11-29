"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/format";

export type Theme = "pixel" | "ascii";
const KEY = "boa-theme";
const EVT = "boa-theme";

function read(): Theme {
  try { return localStorage.getItem(KEY) === "ascii" ? "ascii" : "pixel"; } catch { return "pixel"; }
}
function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); };
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const theme = useSyncExternalStore(subscribe, read, () => "pixel" as Theme);
  const set = (t: Theme) => {
    try { localStorage.setItem(KEY, t); } catch {}
    document.documentElement.dataset.theme = t;
    window.dispatchEvent(new Event(EVT));
  };
  return [theme, set];
}

/** Applied before first paint so the page never flashes the wrong theme. */
export const THEME_BOOT = `try{var t=localStorage.getItem("${KEY}");if(t==="ascii")document.documentElement.dataset.theme="ascii"}catch(e){}`;

export function ThemeToggle({ className, dark }: { className?: string; dark?: boolean }) {
  const [theme, set] = useTheme();
  const ascii = theme === "ascii";
  return (
    <button
      type="button"
      onClick={() => set(ascii ? "pixel" : "ascii")}
      title={ascii ? "Switch to the pixel theme" : "Switch to the ASCII terminal theme"}
      aria-pressed={ascii}
      className={cn("flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 font-mono text-[11px] transition", dark ? "border-white/30 text-white hover:bg-white/10" : "border-line text-ink-2 hover:text-ink", className)}
    >
      <span aria-hidden>{ascii ? "[#]" : "[ ]"}</span> ascii
    </button>
  );
}
