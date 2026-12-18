import { useEffect, useState } from "react";
import Icon from "./Icon";
import { THEME_KEY, readTheme } from "../hooks/useTheme";
import { useToast } from "../hooks/useToast";

// The sun and moon button in the navbar
function ThemeToggle() {
  const [theme, setTheme] = useState(readTheme);
  const { toast } = useToast();
  const dark = theme === "dark";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // The choice simply is not remembered
    }
  }, [dark, theme]);

  const handleClick = () => {
    setTheme(dark ? "light" : "dark");
    toast(dark ? "Light mode is on." : "Dark mode is on.", "info");
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      title={dark ? "Light mode" : "Dark mode"}
      className="rounded-lg p-2 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
      <Icon name={dark ? "sun" : "moon"} size={20} />
    </button>
  );
}

export default ThemeToggle;