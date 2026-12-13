"use client";

import { useCallback, useEffect, useState } from "react";
import { DEFAULT_LOCALE, DICTS, LOCALES, getLocale, type LocaleCode } from "@/lib/i18n";

/** Selected language/region. Remembered in localStorage; `?lang=de` also works for demo links. */
export function useLocale() {
  const [code, setCode] = useState<LocaleCode>(DEFAULT_LOCALE);

  useEffect(() => {
    const t = setTimeout(() => {
      let saved: string | null = null;
      try {
        saved = new URLSearchParams(window.location.search).get("lang") || localStorage.getItem("saasstarter-locale");
      } catch {}
      if (saved && LOCALES.some((l) => l.code === saved)) setCode(saved as LocaleCode);
    }, 0);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    document.documentElement.lang = code;
  }, [code]);

  const set = useCallback((c: LocaleCode) => {
    setCode(c);
    try {
      localStorage.setItem("saasstarter-locale", c);
    } catch {}
  }, []);

  return { loc: getLocale(code), t: DICTS[code], setLocale: set };
}
