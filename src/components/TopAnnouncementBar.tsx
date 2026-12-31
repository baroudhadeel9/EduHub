"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useLanguage } from "@/context/LanguageContext";
import {
  AnnouncementConfig,
  EventItem,
  getPublicAnnouncementApi,
} from "@/services/events";
import { sanitizeExternalUrl } from "@/utils/url";
import { getGazaTodayDateString } from "@/utils/dateTime";
import { getLocalizedEventFields } from "@/utils/eventLocalization";

const EventRegistrationModal = dynamic(
  () => import("@/components/events/EventRegistrationModal"),
  { ssr: false }
);
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  X,
  CalendarCheck,
  ExternalLink,
} from "lucide-react";

export default function TopAnnouncementBar() {
  const { locale, dir } = useLanguage();
  const isRTL = locale === "ar" || dir === "rtl";

  const [config, setConfig] = useState<AnnouncementConfig | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isRegModalOpen, setIsRegModalOpen] = useState(false);
  const lastFetchAtRef = useRef<number>(0);

  const handleDismiss = () => {
    setIsDismissed(true);
  };

  useEffect(() => {
    let isMounted = true;

    Promise.resolve().then(() => {
      if (!isMounted) return;
      try {
        const stored = localStorage.getItem("eduhub_active_announcement");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (parsed && (parsed.enabled || parsed.is_active) && parsed.text) {
            setConfig(parsed);
          }
        }
      } catch {}
    });

    async function fetchAnnouncement(force = false) {
      const now = Date.now();
      if (!force && lastFetchAtRef.current > 0 && now - lastFetchAtRef.current < 60_000) {
        return;
      }
      lastFetchAtRef.current = now;
      try {
        const res = await getPublicAnnouncementApi();
        if (!isMounted) return;

        if (res.success) {
          const banner = res.data;
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const isEnabled = Boolean(banner && (banner.enabled || (banner as any).is_active));

          if (isEnabled && banner?.text && banner.text.trim()) {
            setConfig(banner);
            setIsDismissed(false);
            try {
              localStorage.setItem("eduhub_active_announcement", JSON.stringify(banner));
            } catch {}
          } else {
            setConfig(null);
            try {
              localStorage.removeItem("eduhub_active_announcement");
            } catch {}
          }
        }
      } catch {
        // Graceful silent fallback
      }
    }

    fetchAnnouncement(true);

    const handleFocus = () => fetchAnnouncement(false);
    const handleForcedSync = () => fetchAnnouncement(true);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "eduhub_active_announcement" || e.key === "eduhub_events_last_sync" || e.key === null) {
        fetchAnnouncement(true);
      }
    };
    window.addEventListener("focus", handleFocus);
    window.addEventListener("eduhub_announcement_updated", handleForcedSync);
    window.addEventListener("storage", handleStorage);

    return () => {
      isMounted = false;
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("eduhub_announcement_updated", handleForcedSync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const isEnabled = Boolean(config && (config.enabled || (config as any)?.is_active));
  if (isDismissed || !config || !isEnabled || !config.text) {
    return null;
  }

  const badgeText =
    (locale === "ar" ? config.badge_ar : config.badge_en) ||
    config.badge ||
    (isRTL ? "ورشة عمل قادمة" : "Workshop Alert");

  const mainText =
    locale === "en"
      ? config.text_en?.trim() ||
        (config.event?.title_en?.trim()
          ? `Workshop: ${config.event.title_en.trim()} — Free Registration Open`
          : config.text)
      : config.text_ar?.trim() || config.text;

  const actionType =
    config.action_type ||
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (config as any).link_type ||
    "event_registration";

  const btnText =
    (locale === "ar" ? config.button_label_ar : config.button_label_en) ||
    config.button_label ||
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (config as any).button_text ||
    (actionType === "event_registration"
      ? isRTL
        ? "سجّل الآن"
        : "Register"
      : isRTL
      ? "التفاصيل"
      : "Details");

  const rawEvent: EventItem = config.event || {
    id: config.event_id || 0,
    title: config.text_ar || config.text || "ورشة عمل تدريبية",
    title_en: config.text_en || undefined,
    type: "تدريب عملي",
    tag: "EduHub",
    event_date: getGazaTodayDateString(),
    image: "/images/hero-workspace.jpg",
    image_url: "/images/hero-workspace.jpg",
    status: "scheduled",
    allow_registration: true,
  };
  const locEvent = getLocalizedEventFields(rawEvent, locale);
  const activeEvent: EventItem = {
    ...rawEvent,
    title: locEvent.title,
    desc: locEvent.desc,
    dateBadge: locEvent.dateBadge,
    registration_deadline_badge: locEvent.registrationDeadlineBadge,
  };

  return (
    <>
      {/* Sleek, Compact, Cute Announcement Ribbon */}
      <aside
        aria-label={isRTL ? "إشعار الموقع الرسمي" : "Announcement Ribbon"}
        dir={isRTL ? "rtl" : "ltr"}
        className="relative z-50 w-full bg-gradient-to-r from-emerald-950 via-slate-900 to-emerald-950 text-white border-b border-emerald-500/20 shadow-2xs animate-in fade-in slide-in-from-top-1 duration-200"
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 py-1.5 sm:py-2 flex items-center justify-between gap-2.5 sm:gap-4">
          
          {/* Left/Start: Mini Glowing Badge + Text */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-1">
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-extrabold text-[10px] sm:text-[11px] border border-emerald-400/30 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
              <Sparkles className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="whitespace-nowrap">{badgeText}</span>
            </span>

            {activeEvent.image_url && (
              <div className="relative w-6 h-6 rounded-md overflow-hidden shrink-0 border border-emerald-500/30 hidden md:block">
                <Image
                  src={activeEvent.image_url}
                  alt=""
                  fill
                  sizes="24px"
                  className="object-cover"
                  unoptimized={Boolean(
                    activeEvent.image_url.startsWith("/api/") ||
                    activeEvent.image_url.startsWith("http")
                  )}
                />
              </div>
            )}

            <p className="font-semibold text-slate-100 text-[11px] sm:text-xs leading-tight truncate">
              {mainText}
            </p>
          </div>

          {/* Right/End: Compact Cute Action Button + Close */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {actionType === "event_registration" && (
              sanitizeExternalUrl(activeEvent.custom_url) ? (
                <a
                  href={sanitizeExternalUrl(activeEvent.custom_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] sm:text-xs transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <span>{btnText}</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsRegModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] sm:text-xs transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer whitespace-nowrap"
                >
                  <CalendarCheck className="w-3 h-3" />
                  <span>{btnText}</span>
                  {isRTL ? <ArrowLeft className="w-3 h-3" /> : <ArrowRight className="w-3 h-3" />}
                </button>
              )
            )}

            {actionType === "custom_url" && sanitizeExternalUrl(config.custom_url) && (
              <a
                href={sanitizeExternalUrl(config.custom_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-[11px] sm:text-xs transition-all shadow-2xs hover:shadow-xs active:scale-95 cursor-pointer whitespace-nowrap"
              >
                <span>{btnText}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}

            {/* Quick Cute Dismiss Button */}
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={isRTL ? "إغلاق الإشعار" : "Close announcement"}
              title={isRTL ? "إغلاق" : "Close"}
              className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

        </div>
      </aside>

      {/* Registration Modal (Lazy loaded only when opened) */}
      {actionType === "event_registration" && isRegModalOpen && (
        <EventRegistrationModal
          isOpen={true}
          onClose={() => setIsRegModalOpen(false)}
          event={activeEvent}
        />
      )}
    </>
  );
}
