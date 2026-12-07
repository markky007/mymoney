"use client";
import { useSyncExternalStore } from "react";

type Theme = "system" | "light" | "dark";
const KEY = "mymoney-theme";
const options: { value: Theme; label: string }[] = [
  { value: "system", label: "ตามระบบ" },
  { value: "light", label: "สว่าง" },
  { value: "dark", label: "มืด" },
];
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
function read(): Theme {
  const value = document.documentElement.dataset.theme;
  return value === "light" || value === "dark" ? value : "system";
}
function apply(value: Theme) {
  const root = document.documentElement;
  if (value === "system") delete root.dataset.theme;
  else root.dataset.theme = value;
  try {
    if (value === "system") localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, value);
  } catch {}
  listeners.forEach((listener) => listener());
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, read, () => "system" as Theme);
  return (
    <div className="theme-toggle section-tabs" role="group" aria-label="โหมดสี">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={theme === o.value} onClick={() => apply(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
