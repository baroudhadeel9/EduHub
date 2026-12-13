"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  useCallback,
  useMemo,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { Locale, Translation, translations, defaultLocale } from "../locales";
import {
  CmsLandingPayload,
  getPublicCmsLandingApi,
  mergeCmsIntoTranslation,
} from "../services/cms";

interface LanguageContextType {
  locale: Locale;
  dir: "rtl" | "ltr";
  t: Translation;
  cmsPayload: CmsLandingPayload | null;
  setLocale: (locale: Locale) => void;
  toggleLocale: () => void;
  setPreviewCmsPayload: (payload: CmsLandingPayload | null) => void;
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
  const isAdminRoute = pathname === "/admin" || Boolean(pathname?.startsWith("/admin/"));
  const isPreviewRoute = pathname === "/admin/cms/preview";
  const [adminDicts, setAdminDicts] = useState<Partial<Record<Locale, Record<string, unknown>>>>({});
  const [publishedCmsPayload, setPublishedCmsPayload] = useState<CmsLandingPayload | null>(null);
  const [previewCmsPayload, setPreviewCmsPayload] = useState<CmsLandingPayload | null>(null);

  useEffect(() => {
    if (isAdminRoute && !isPreviewRoute) return;
    let active = true;
    getPublicCmsLandingApi().then((payload) => {
      if (active && payload) {
        setPublishedCmsPayload(payload);
      }
    });
    return () => {
      active = false;
    };
  }, [isAdminRoute, isPreviewRoute]);

  useEffect(() => {
    if (!isAdminRoute || adminDicts[locale]) return;
    let active = true;
    const loader =
      locale === "ar"
        ? import("../locales/admin-ar.json")
        : import("../locales/admin-en.json");
    loader
      .then((mod) => {
        if (!active) return;
        const dict = (mod.default ?? mod) as Record<string, unknown>;
        setAdminDicts((prev) => (prev[locale] ? prev : { ...prev, [locale]: dict }));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isAdminRoute, locale, adminDicts]);

  const activeCmsPayload = isPreviewRoute && previewCmsPayload ? previewCmsPayload : publishedCmsPayload;
  const baseT = translations[locale];
  const t = useMemo<Translation>(() => {
    const mergedCms = mergeCmsIntoTranslation(baseT, activeCmsPayload, locale);
    return isAdminRoute && adminDicts[locale]
      ? { ...mergedCms, admin: adminDicts[locale] }
      : mergedCms;
  }, [baseT, activeCmsPayload, locale, isAdminRoute, adminDicts]);

  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  const value = useMemo<LanguageContextType>(
    () => ({
      locale,
      dir,
      t,
      cmsPayload: activeCmsPayload,
      setLocale,
      toggleLocale,
      setPreviewCmsPayload,
    }),
    [locale, dir, t, activeCmsPayload, setLocale, toggleLocale]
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
