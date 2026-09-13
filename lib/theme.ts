export type SpecTheme = "dark" | "paper";
export type ThemeMode = "dark" | "light" | "system";

export const THEME_KEY = "chrt-theme";
export const THEME_COOKIE = "chrt-theme";
export const THEME_EVENT = "chrt-theme";

const MODES: ThemeMode[] = ["dark", "light", "system"];

/** The user's stored preference. Defaults to following the device. */
export function getMode(): ThemeMode {
  if (typeof window === "undefined") return "system";
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored === "dark" || stored === "light" || stored === "system") {
      return stored;
    }
    // Legacy: earlier builds stored the resolved theme ("paper").
    if (stored === "paper") return "light";
  } catch {
    // storage unavailable (private mode) — fall back to the device
  }
  return "system";
}

/** Resolve the device's current colour scheme. */
export function systemTheme(): SpecTheme {
  if (typeof window === "undefined" || !window.matchMedia) return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "paper"
    : "dark";
}

export function resolveMode(mode: ThemeMode): SpecTheme {
  if (mode === "system") return systemTheme();
  return mode === "light" ? "paper" : "dark";
}

/** Resolved theme currently applied to the document. */
export function getTheme(): SpecTheme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") === "paper"
    ? "paper"
    : "dark";
}

export function applyTheme(theme: SpecTheme) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === "paper") {
    root.setAttribute("data-theme", "paper");
    root.classList.remove("dark");
    root.style.colorScheme = "light";
  } else {
    root.removeAttribute("data-theme");
    root.classList.add("dark");
    root.style.colorScheme = "dark";
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute("content", theme === "paper" ? "#e8e8e8" : "#1e1e1e");
  }
}

export function setMode(mode: ThemeMode) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    // storage unavailable — in-memory toggle still works
  }
  try {
    document.cookie = `${THEME_COOKIE}=${mode};path=/;max-age=31536000;samesite=lax`;
  } catch {
    // cookies unavailable — localStorage still covers persistence
  }
  applyTheme(resolveMode(mode));
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function nextMode(mode: ThemeMode): ThemeMode {
  return MODES[(MODES.indexOf(mode) + 1) % MODES.length];
}

// While the stored mode is "system", follow live changes to the device scheme.
if (typeof window !== "undefined" && window.matchMedia) {
  window
    .matchMedia("(prefers-color-scheme: light)")
    .addEventListener("change", () => {
      if (getMode() !== "system") return;
      applyTheme(systemTheme());
      window.dispatchEvent(new Event(THEME_EVENT));
    });
}
