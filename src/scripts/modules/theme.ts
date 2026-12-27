const STORAGE_KEY = "theme";
type Theme = "light" | "dark";

export function preferredTheme(): Theme {
  try {
    return localStorage.getItem(STORAGE_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function switchTheme(): void {
  const next: Theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
  }
}

export function toggleTheme(): void {
  if (document.startViewTransition) document.startViewTransition(switchTheme).ready.catch(() => undefined);
  else switchTheme();
}

export function initTheme(): void {
  document.documentElement.dataset.theme = preferredTheme();
  document.addEventListener("DOMContentLoaded", () => {
    document.querySelector("[data-theme-toggle]")?.addEventListener("click", toggleTheme);
  });
}
