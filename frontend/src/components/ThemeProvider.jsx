import { useEffect, useState } from "react";
import { Preferences } from "@capacitor/preferences";
import { Capacitor } from "@capacitor/core";
import ThemeContext from "./ThemeContext.jsx";

const THEME_KEY = "must-aog-theme";

function getInitialTheme() {
  const savedTheme = window.localStorage.getItem(THEME_KEY);
  const theme =
    savedTheme === "light" || savedTheme === "dark"
      ? savedTheme
      : Capacitor.isNativePlatform()
        ? "light"
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle("dark", theme === "dark");
  return theme;
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme === "dark");
    window.localStorage.setItem(THEME_KEY, theme);
  }, [theme]);

  useEffect(() => {
    let active = true;

    if (Capacitor.isNativePlatform()) {
      Preferences.get({ key: THEME_KEY })
        .then(({ value }) => {
          if (
            active &&
            (value === "light" || value === "dark")
          ) {
            setTheme(value);
          }
        })
        .catch(() => {});
    }

    return () => {
      active = false;
    };
  }, []);

  const value = {
    theme,
    toggleTheme: () =>
      setTheme((currentTheme) => {
        const nextTheme =
          currentTheme === "light" ? "dark" : "light";

        window.localStorage.setItem(THEME_KEY, nextTheme);
        if (Capacitor.isNativePlatform()) {
          Preferences.set({
            key: THEME_KEY,
            value: nextTheme,
          }).catch(() => {});
        }

        return nextTheme;
      }),
  };

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
