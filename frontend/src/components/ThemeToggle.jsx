import { Moon, Sun } from "lucide-react";
import useTheme from "../hooks/useTheme.js";

export default function ThemeToggle({ className = "" }) {
  const { theme, toggleTheme } = useTheme();
  const nextTheme = theme === "light" ? "dark" : "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={`Switch to ${nextTheme} mode`}
      aria-pressed={theme === "dark"}
      title={`Switch to ${nextTheme} mode`}
      className={`theme-toggle inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 ${
        theme === "dark"
          ? "border-gray-700 bg-gray-800 text-white hover:bg-gray-700"
          : "border-gray-200 bg-white text-gray-600 hover:bg-gray-100 hover:text-gray-900"
      } ${className}`}
    >
      {theme === "light" ? <Moon size={18} /> : <Sun size={18} />}
    </button>
  );
}
