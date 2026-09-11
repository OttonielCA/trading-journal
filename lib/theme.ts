export type SpecTheme = "dark" | "paper";

export const THEME_KEY = "tj-theme";
export const THEME_COOKIE = "tj-theme";
export const THEME_EVENT = "tj-theme";

export function getTheme(): SpecTheme {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.getAttribute("data-theme") === "paper"
    ? "paper"
    : "dark";
}

export function applyTheme(theme: SpecTheme) {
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
    meta.setAttribute("content", theme === "paper" ? "#edeae0" : "#000000");
  }

  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // storage unavailable (private mode) — in-memory toggle still works
  }

  try {
    document.cookie = `${THEME_COOKIE}=${theme};path=/;max-age=31536000;samesite=lax`;
  } catch {
    // cookies unavailable — localStorage still covers persistence
  }

  window.dispatchEvent(new Event(THEME_EVENT));
}
