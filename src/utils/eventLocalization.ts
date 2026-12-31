import type { EventItem } from "@/services/events";

export const EVENT_TYPE_TRANSLATIONS: Record<string, string> = {
  "تدريب عملي": "Hands-on Training",
  "ورشة عمل": "Workshop",
  "كورس تدريبي": "Training Course",
  "جلسة تقنية": "Tech Session",
  "لقاء ريادي": "Entrepreneurship Meetup",
};

export const EVENT_TYPE_OPTIONS = Object.entries(EVENT_TYPE_TRANSLATIONS).map(
  ([ar, en]) => ({ ar, en })
);

export function formatEnglishDate(raw?: string | null): string {
  if (!raw) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, d] = raw.split("-").map(Number);
    const months = [
      "January", "February", "March", "April", "May", "June",
      "July", "August", "September", "October", "November", "December",
    ];
    if (!Number.isFinite(m) || m < 1 || m > 12 || !Number.isFinite(d) || !Number.isFinite(y)) {
      return raw;
    }
    return `${months[m - 1]} ${d}, ${y}`;
  }
  const arMonths: Record<string, string> = {
    يناير: "January", فبراير: "February", مارس: "March", أبريل: "April",
    مايو: "May", يونيو: "June", يوليو: "July", أغسطس: "August",
    سبتمبر: "September", أكتوبر: "October", نوفمبر: "November", ديسمبر: "December",
  };
  let formatted = raw;
  for (const [ar, en] of Object.entries(arMonths)) {
    if (formatted.includes(ar)) {
      const match = formatted.match(/(\d+)\s+([^\s]+)\s+(\d{4})/);
      if (match) {
        return `${en} ${match[1]}, ${match[3]}`;
      }
      formatted = formatted.replace(ar, en);
    }
  }
  return formatted;
}

export function hasEnglishTranslation(event: EventItem): boolean {
  return Boolean(
    event.title_en?.trim() ||
      event.description_en?.trim() ||
      event.desc_en?.trim()
  );
}

export function getLocalizedEventFields(event: EventItem, locale: string) {
  const isEn = locale === "en";
  if (!isEn) {
    return {
      title: event.title,
      desc: event.desc || event.description || "",
      dateBadge: event.dateBadge || event.event_date,
      tag: event.tag || "EduHub",
      type: event.type,
      meta: event.meta || event.type,
      location: event.location || "مساحة إديوهب",
      instructor: event.instructor || "",
      registrationDeadlineBadge: event.registration_deadline_badge || null,
      publishStartBadge: event.publish_start_badge || null,
      publishEndBadge: event.publish_end_badge || null,
      statusBadge: event.statusBadge || "",
    };
  }

  const rawType = event.type || "";
  const rawMeta = event.meta || rawType;

  return {
    title: event.title_en?.trim() || event.title,
    desc: event.description_en?.trim() || event.desc_en?.trim() || event.desc || event.description || "",
    dateBadge: event.dateBadge_en?.trim() || formatEnglishDate(event.event_date || event.dateBadge),
    tag: event.tag_en?.trim() || event.tag || "EduHub",
    type: event.type_en?.trim() || EVENT_TYPE_TRANSLATIONS[rawType] || rawType,
    meta: event.meta_en?.trim() || event.type_en?.trim() || EVENT_TYPE_TRANSLATIONS[rawMeta] || rawMeta,
    location: event.location_en?.trim() || event.location || "EduHub Space",
    instructor: event.instructor_en?.trim() || event.instructor || "",
    registrationDeadlineBadge:
      event.registration_deadline_badge_en || event.registration_deadline_badge || null,
    publishStartBadge: event.publish_start_badge_en || event.publish_start_badge || null,
    publishEndBadge: event.publish_end_badge_en || event.publish_end_badge || null,
    statusBadge:
      event.statusBadge_en ||
      (event.status === "completed" ? "Completed" : event.status === "archived" ? "Archived" : event.statusBadge || "Open"),
  };
}

export function buildEventAnnouncementPayload(event: {
  id: number;
  title: string;
  title_en?: string | null;
  custom_url?: string | null;
}) {
  const arTitle = event.title.trim();
  const enTitle = event.title_en?.trim() || arTitle;
  const customUrl = event.custom_url?.trim() || "";
  const textAr = `انطلاق ورشة: ${arTitle} — التسجيل متاح مجاناً الآن`;
  const textEn = `Workshop: ${enTitle} — Free Registration Open`;

  return {
    enabled: true,
    badge: "ورشة عمل قادمة",
    badge_ar: "ورشة عمل قادمة",
    badge_en: "Upcoming Workshop",
    text: textAr,
    text_ar: textAr,
    text_en: textEn,
    action_type: customUrl ? ("custom_url" as const) : ("event_registration" as const),
    custom_url: customUrl,
    event_id: event.id,
    button_label: "سجّل الآن مجاناً",
    button_label_ar: "سجّل الآن مجاناً",
    button_label_en: "Register Free",
  };
}
