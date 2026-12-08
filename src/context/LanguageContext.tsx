"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useSyncExternalStore,
  useCallback,
  useMemo,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Locale, Translation, translations, defaultLocale } from "../locales";

interface LanguageContextType {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: Translation;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
  listeners.add(callback);
  if (typeof window !== "undefined") {
    window.addEventListener("storage", callback);
  }
  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", callback);
    }
  };
}

function getSnapshot(): Locale {
  if (typeof window === "undefined") return defaultLocale;
  try {
    const saved = localStorage.getItem("eduhub_user_locale");
    if (saved === "ar" || saved === "en") {
      return saved;
    }
  } catch {
    // Ignore restricted storage
  }
  return defaultLocale;
}

function getServerSnapshot(): Locale {
  return defaultLocale;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isArabicRoute = pathname === "/ar" || pathname?.startsWith("/ar/");
  const storedLocale = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const locale: Locale = isArabicRoute ? "ar" : storedLocale;

  const setLocale = useCallback(
    (newLocale: Locale) => {
      try {
        localStorage.setItem("eduhub_user_locale", newLocale);
      } catch {
        // Ignore
      }
      listeners.forEach((listener) => listener());

      if (isArabicRoute && newLocale === "en") {
        const target = pathname.replace(/^\/ar/, "") || "/";
        router.push(target);
      }
    },
    [isArabicRoute, pathname, router]
  );

  const toggleLocale = useCallback(() => {
    const next = locale === "ar" ? "en" : "ar";
    setLocale(next);
  }, [locale, setLocale]);

  const dir: "rtl" | "ltr" = locale === "ar" ? "rtl" : "ltr";
  const t = translations[locale];

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const value = useMemo<LanguageContextType>(
    () => ({ locale, dir, t, setLocale, toggleLocale }),
    [locale, dir, t, setLocale, toggleLocale]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
