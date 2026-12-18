export const THEME_KEY = "hirehub_theme";

// The saved choice, or the computer's own preference
export function readTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "dark" || saved === "light") return saved;
  } catch {
    // Storage can be blocked. We fall back to the preference below.
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}