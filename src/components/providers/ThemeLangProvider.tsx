"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import type { Lang } from "@/lib/i18n";

type Theme = "dark" | "light";

interface ThemeLangContextValue {
  theme: Theme;
  toggleTheme: () => void;
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
}

const ThemeLangContext = createContext<ThemeLangContextValue>({
  theme: "dark",
  toggleTheme: () => {},
  lang: "en",
  setLang: () => {},
  toggleLang: () => {},
});

export function ThemeLangProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const savedTheme = localStorage.getItem("sovereign_theme") as Theme | null;
    const savedLang = localStorage.getItem("sovereign_lang") as Lang | null;
    const initialTheme = savedTheme === "light" ? "light" : "dark";
    setTheme(initialTheme);
    document.documentElement.classList.toggle("dark", initialTheme === "dark");

    if (savedLang === "hi" || savedLang === "en") {
      setLangState(savedLang);
    }
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      localStorage.setItem("sovereign_theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  };

  const setLang = (next: Lang) => {
    setLangState(next);
    localStorage.setItem("sovereign_lang", next);
  };

  const toggleLang = () => {
    setLang(lang === "en" ? "hi" : "en");
  };

  return (
    <ThemeLangContext.Provider
      value={{ theme, toggleTheme, lang, setLang, toggleLang }}
    >
      {children}
    </ThemeLangContext.Provider>
  );
}

export function useThemeLang() {
  return useContext(ThemeLangContext);
}
