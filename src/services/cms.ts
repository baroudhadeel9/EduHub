import { API_BASE_URL, getAdminHeaders, safeJsonParse, extractErrorMessage } from "./apiClient";
import { Locale, Translation } from "@/locales";

export type CmsSectionKey =
  | "navbar"
  | "hero"
  | "dashboard"
  | "pillars"
  | "transparency"
  | "booking"
  | "events"
  | "stories"
  | "faq"
  | "cta"
  | "contact"
  | "footer";

export const DEFAULT_MAIN_SECTION_ORDER: CmsSectionKey[] = [
  "hero",
  "dashboard",
  "pillars",
  "transparency",
  "booking",
  "events",
  "stories",
  "faq",
  "cta",
];

export const CMS_SECTION_META: Record<
  CmsSectionKey,
  {
    titleAr: string;
    titleEn: string;
    descAr: string;
    descEn: string;
    reorderable: boolean;
  }
> = {
  navbar: {
    titleAr: "شريط التنقل العلوي والشعار",
    titleEn: "Navbar & Branding",
    descAr: "تعديل مسميات روابط التنقل، الشعار، وأزرار الدخول والتبرع.",
    descEn: "Edit navigation link labels, logo URL, login and donate CTAs.",
    reorderable: false,
  },
  hero: {
    titleAr: "القسم الترحيبي (Hero) والفيديو",
    titleEn: "Hero Section & Video",
    descAr: "العنوان الرئيسي، الوصف، الأزرار، الشارة، الميزات الأربع، وفيديو الافتتاح.",
    descEn: "Hero headline, description, CTAs, highlights, and opening video.",
    reorderable: true,
  },
  dashboard: {
    titleAr: "لوحة الإحصائيات والأثر",
    titleEn: "Impact Stats & Telemetry",
    descAr: "عناوين بطاقات الإحصائيات وإمكانية تخصيص الأرقام المعروضة.",
    descEn: "Dashboard metric card titles and optional statistic overrides.",
    reorderable: true,
  },
  pillars: {
    titleAr: "ركائز وخدمات المساحة",
    titleEn: "Service Pillars",
    descAr: "إدارة بطاقات الخدمات الأربع وعناوينها وأوصافها.",
    descEn: "Manage the service pillar cards, titles, descriptions, and tags.",
    reorderable: true,
  },
  transparency: {
    titleAr: "الشفافية وحاسبة الكفالة",
    titleEn: "Transparency & Budget Wall",
    descAr: "العنوان، الوصف، بنود الميزانية الشهرية، ورابط التبرع.",
    descEn: "Transparency headline, monthly budget breakdown, and donation URL.",
    reorderable: true,
  },
  booking: {
    titleAr: "قسم حجز المقعد",
    titleEn: "Seat Booking Section",
    descAr: "نصوص وميزات قسم الحجز وتنبيه الزوار.",
    descEn: "Booking section copy, feature bullets, and visitor pass callout.",
    reorderable: true,
  },
  events: {
    titleAr: "قسم الورش والفعاليات",
    titleEn: "Workshops & Events Header",
    descAr: "عنوان وشارة قسم الورش (الورش نفسها تُدار من صفحة الورش).",
    descEn: "Events section header and badge (workshops list comes from Events).",
    reorderable: true,
  },
  stories: {
    titleAr: "قصص الأثر والنجاح",
    titleEn: "Stories of Resilience",
    descAr: "إضافة وتعديل قصص المستفيدين وصورهم واقتباساتهم.",
    descEn: "Manage beneficiary stories, quotes, highlights, and avatars.",
    reorderable: true,
  },
  faq: {
    titleAr: "الأسئلة الشائعة (FAQ)",
    titleEn: "Frequently Asked Questions",
    descAr: "إضافة وتعديل وترتيب الأسئلة والأجوبة الشائعة.",
    descEn: "Add, edit, or remove frequently asked questions and answers.",
    reorderable: true,
  },
  cta: {
    titleAr: "شريط الدعوة النهائي (CTA)",
    titleEn: "Final Call-to-Action Banner",
    descAr: "العنوان والوصف وأزرار الحجز والتبرع قبل الفوتر.",
    descEn: "Pre-footer banner headline, subtitle, and CTA button labels.",
    reorderable: true,
  },
  contact: {
    titleAr: "معلومات التواصل والسوشيال ميديا",
    titleEn: "Contact & Social Links",
    descAr: "البريد الإلكتروني، العنوان، ساعات العمل، وروابط التواصل الاجتماعي.",
    descEn: "Contact email, physical address, hours, and social media URLs.",
    reorderable: false,
  },
  footer: {
    titleAr: "تذييل الصفحة (Footer)",
    titleEn: "Footer Content & Links",
    descAr: "نبذة الفوتر، الشعار، الروابط السريعة، وحقوق النشر.",
    descEn: "Footer about text, quick links, social links, and copyright.",
    reorderable: false,
  },
};

export interface CmsSectionRecord {
  id: number;
  section_key: CmsSectionKey;
  sort_order: number;
  is_visible: boolean;
  draft_content_ar: Record<string, unknown> | null;
  draft_content_en: Record<string, unknown> | null;
  published_content_ar: Record<string, unknown> | null;
  published_content_en: Record<string, unknown> | null;
  has_unpublished_changes: boolean;
  draft_updated_at: string | null;
  published_at: string | null;
  editor?: { id: number; name: string } | null;
}

export interface CmsLandingPayload {
  is_preview: boolean;
  order: CmsSectionKey[];
  visibility: Partial<Record<CmsSectionKey, boolean>>;
  content: {
    ar: Partial<Record<CmsSectionKey, Record<string, unknown>>>;
    en: Partial<Record<CmsSectionKey, Record<string, unknown>>>;
  };
}

export interface CmsMediaItem {
  id: number;
  section_key: string | null;
  media_type: "image" | "video";
  original_name: string;
  mime_type: string;
  size_bytes: number;
  alt_ar: string | null;
  alt_en: string | null;
  url: string;
  created_at: string;
  uploader?: { id: number; name: string } | null;
}

import { sanitizeEmailAddress, sanitizeExternalUrl } from "@/utils/url";

export function normalizeCmsMediaUrl(url?: string | null): string {
  if (!url || typeof url !== "string") return "";
  const trimmed = url.trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/api/proxy/")) return sanitizeExternalUrl(trimmed) || "";
  if (trimmed.startsWith("/api/cms/media/")) {
    return sanitizeExternalUrl(`/api/proxy/cms/media/${trimmed.slice("/api/cms/media/".length)}`) || "";
  }
  const match = trimmed.match(/^https?:\/\/[^/]+\/api\/(cms\/media\/.+)$/i);
  if (match?.[1]) {
    return sanitizeExternalUrl(`/api/proxy/${match[1]}`) || "";
  }
  return sanitizeExternalUrl(trimmed) || "";
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v);
}

const UNSAFE_MERGE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function deepMergeSection<T extends Record<string, unknown>>(base: T, override?: Record<string, unknown> | null): T {
  if (!override || !isPlainObject(override)) return base;
  const out: Record<string, unknown> = { ...base };
  for (const [k, val] of Object.entries(override)) {
    if (UNSAFE_MERGE_KEYS.has(k)) continue;
    if (val === undefined || val === null || val === "") continue;
    if (Array.isArray(val)) {
      out[k] = val;
    } else if (isPlainObject(val) && isPlainObject(out[k])) {
      out[k] = deepMergeSection(out[k] as Record<string, unknown>, val);
    } else {
      out[k] = val;
    }
  }
  return out as T;
}

/**
 * Map a single CMS section key into the active Translation structure cleanly.
 */
export function buildInitialDraftForSection(
  t: Translation,
  sectionKey: CmsSectionKey
): Record<string, unknown> {
  switch (sectionKey) {
    case "navbar":
      return {
        home: t.nav.home,
        impact: t.nav.impact ?? "",
        transparency: t.nav.transparency ?? "",
        bookSeat: t.nav.bookSeat,
        stories: t.nav.stories ?? "",
        faq: t.nav.faq ?? "",
        login: t.nav.login,
        donateNow: t.nav.donateNow,
        logoUrl: "/images/logo.png",
      };
    case "hero": {
      const isArHero = t.nav.home === "الرئيسية";
      return {
        missionBadge:
          t.hero.missionBadge ??
          (isArHero
            ? "مساحة تعليمية وعمل غير ربحية ومجانية للطلاب"
            : "Non-profit Educational & Work Sanctuary in Gaza"),
        titlePart1: t.hero.titlePart1,
        titleHighlight: t.hero.titleHighlight,
        description: t.hero.description,
        sponsorStudentCta: t.hero.sponsorStudentCta ?? t.hero.supportZeffyCta,
        bookSeatFreeCta: t.hero.bookSeatFreeCta,
        trustBadge: t.hero.trustBadge,
        videoSrc: "/videos/opening-day.mp4",
        highlights: { ...t.hero.highlights },
      };
    }
    case "dashboard":
      return {
        badge: t.dashboard.badge,
        title: t.dashboard.title,
        subtitle: t.dashboard.subtitle,
        powerTitle: t.dashboard.powerTitle ?? t.dashboard.powerStatus.title,
        powerCustomValue: "",
        internetTitle: t.dashboard.internetTitle ?? t.dashboard.internetStatus.title,
        internetSpeedOverride: "",
        seatsTitle: t.dashboard.seatsTitle ?? t.dashboard.seatsStatus.title,
        seatsOverride: "",
        beneficiariesTitle: t.dashboard.beneficiariesTitle ?? t.dashboard.hoursStatus.title,
        beneficiariesOverride: "",
      };
    case "pillars":
      return {
        badge: t.pillars.badge,
        title: t.pillars.title,
        subtitle: t.pillars.subtitle,
        cards: t.pillars.cards.map((c) => ({ ...c })),
      };
    case "transparency": {
      const tw = t.transparencyWall;
      const items = (tw?.items ?? []).map((item) => ({
        id: item.id,
        title: item.title,
        amount: item.amount,
        percentage: item.percentage,
        tagline: item.tagline,
      }));
      const computedBudget = items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);
      return {
        badge: tw?.badge ?? t.impactSection.transparency?.badge ?? t.impactSection.badge,
        title: tw?.title ?? t.impactSection.transparency?.title ?? t.impactSection.title,
        subtitle: tw?.subtitle ?? t.impactSection.transparency?.subtitle ?? t.impactSection.subtitle,
        monthlyBudgetTotal:
          tw?.monthlyBudgetTotal ??
          (computedBudget > 0 ? computedBudget : t.impactSection.transparency?.monthlyBudgetTotal ?? 2500),
        studentCostPerMonth: t.impactSection.transparency?.studentCostPerMonth ?? 15,
        donationUrl: t.donationModal?.donationUrl ?? "",
        items,
      };
    }
    case "booking":
      return {
        badge: t.bookingSection.badge,
        title: t.bookingSection.title,
        subtitle: t.bookingSection.subtitle,
        features: [...t.bookingSection.features],
        emergencyBox: { ...t.bookingSection.emergencyBox },
      };
    case "events":
      return {
        badge: t.eventsSection.badge,
        title: t.eventsSection.title,
        viewAll: t.eventsSection.viewAll,
      };
    case "stories":
      return {
        badge: t.storiesSection.badge,
        title: t.storiesSection.title,
        subtitle: t.storiesSection.subtitle,
        items: t.storiesSection.items.map((item) => ({ ...item })),
      };
    case "faq":
      return {
        badge: t.faqSection.badge,
        title: t.faqSection.title,
        subtitle: t.faqSection.subtitle ?? "",
        items: t.faqSection.items.map((item) => ({ ...item })),
      };
    case "cta":
      return {
        title: t.ctaBanner.title,
        subtitle: t.ctaBanner.subtitle,
        bookBtn: t.ctaBanner.bookBtn,
        donateBtn: t.ctaBanner.donateBtn,
      };
    case "contact":
      return {
        email: t.footer.email ?? "eduhubgaza@gmail.com",
        instagramUrl: t.footer.instagramUrl ?? "https://www.instagram.com/gaza_edhub",
        linkedinUrl: t.footer.linkedinUrl ?? "https://www.linkedin.com/company/gaza-edu-hub/",
        facebookUrl: t.footer.facebookUrl ?? "https://www.facebook.com/share/1BrEBigQbH/",
        locationVal: t.contactSection?.locationVal ?? "",
        hoursVal: t.contactSection?.hoursVal ?? "",
      };
    case "footer":
      return {
        aboutDesc: t.footer.aboutDesc,
        nonProfitBadge: t.footer.nonProfitBadge,
        donateMonthly: t.footer.donateMonthly ?? "",
        quickLinksTitle: t.footer.quickLinksTitle,
        quickLinks: [...t.footer.quickLinks],
        contactTitle: t.footer.contactTitle,
        rights: t.footer.rights,
        motto: t.footer.motto ?? "",
        logoUrl: "/images/logo-footer.png",
      };
  }
}

export function mergeCmsIntoTranslation(
  baseT: Translation,
  cmsPayload: CmsLandingPayload | null | undefined,
  locale: Locale
): Translation {
  if (!cmsPayload?.content?.[locale]) return baseT;
  const sections = cmsPayload.content[locale];
  const next: Translation = { ...baseT };

  if (sections.navbar) {
    const navMerged = deepMergeSection(baseT.nav as unknown as Record<string, unknown>, sections.navbar);
    if (typeof navMerged.logoUrl === "string" && navMerged.logoUrl) {
      navMerged.logoUrl = normalizeCmsMediaUrl(navMerged.logoUrl);
    }
    next.nav = navMerged as Translation["nav"];
  }
  if (sections.hero) {
    const heroMerged = deepMergeSection(baseT.hero as unknown as Record<string, unknown>, sections.hero);
    if (!heroMerged.missionBadge && typeof sections.hero.liveStatusBadge === "string" && sections.hero.liveStatusBadge) {
      heroMerged.missionBadge = sections.hero.liveStatusBadge;
    }
    if (typeof heroMerged.videoSrc === "string" && heroMerged.videoSrc) {
      heroMerged.videoSrc = normalizeCmsMediaUrl(heroMerged.videoSrc);
    }
    next.hero = heroMerged as Translation["hero"];
  }
  if (sections.dashboard) {
    next.dashboard = deepMergeSection(baseT.dashboard as unknown as Record<string, unknown>, sections.dashboard) as Translation["dashboard"];
  }
  if (sections.pillars) {
    next.pillars = deepMergeSection(baseT.pillars as unknown as Record<string, unknown>, sections.pillars) as Translation["pillars"];
  }
  if (sections.transparency) {
    const trOverride = { ...sections.transparency };
    if (trOverride.monthlyBudgetTotal !== undefined && trOverride.monthlyBudgetTotal !== "") {
      const parsedBudget = Number(trOverride.monthlyBudgetTotal);
      if (Number.isFinite(parsedBudget) && parsedBudget > 0) {
        trOverride.monthlyBudgetTotal = parsedBudget;
      } else {
        delete trOverride.monthlyBudgetTotal;
      }
    }
    if (baseT.transparencyWall) {
      const mergedWall = deepMergeSection(
        baseT.transparencyWall as unknown as Record<string, unknown>,
        trOverride
      ) as NonNullable<Translation["transparencyWall"]>;
      if (Array.isArray(mergedWall.items)) {
        mergedWall.items = mergedWall.items.map((item) => ({
          ...item,
          amount: Number(item.amount) || 0,
          percentage: Number(item.percentage) || 0,
        }));
      }
      next.transparencyWall = mergedWall;
    }
    if (baseT.impactSection) {
      next.impactSection = {
        ...baseT.impactSection,
        transparency: baseT.impactSection.transparency
          ? (deepMergeSection(baseT.impactSection.transparency as unknown as Record<string, unknown>, trOverride) as NonNullable<Translation["impactSection"]["transparency"]>)
          : baseT.impactSection.transparency,
      };
    }
    if (typeof trOverride.donationUrl === "string" && trOverride.donationUrl && baseT.donationModal) {
      const safeDonation = sanitizeExternalUrl(trOverride.donationUrl);
      if (safeDonation) {
        next.donationModal = {
          ...baseT.donationModal,
          donationUrl: safeDonation,
        };
      }
    }
  }
  if (sections.booking) {
    next.bookingSection = deepMergeSection(baseT.bookingSection as unknown as Record<string, unknown>, sections.booking) as Translation["bookingSection"];
  }
  if (sections.events) {
    next.eventsSection = deepMergeSection(baseT.eventsSection as unknown as Record<string, unknown>, sections.events) as Translation["eventsSection"];
  }
  if (sections.stories) {
    const storiesMerged = deepMergeSection(baseT.storiesSection as unknown as Record<string, unknown>, sections.stories) as Translation["storiesSection"];
    if (Array.isArray(storiesMerged.items)) {
      storiesMerged.items = storiesMerged.items.map((item) => ({
        ...item,
        avatar: item.avatar ? normalizeCmsMediaUrl(item.avatar) : item.avatar,
      }));
    }
    next.storiesSection = storiesMerged;
  }
  if (sections.faq) {
    next.faqSection = deepMergeSection(baseT.faqSection as unknown as Record<string, unknown>, sections.faq) as Translation["faqSection"];
  }
  if (sections.cta) {
    next.ctaBanner = deepMergeSection(baseT.ctaBanner as unknown as Record<string, unknown>, sections.cta) as Translation["ctaBanner"];
  }
  if (sections.contact && baseT.contactSection) {
    next.contactSection = deepMergeSection(baseT.contactSection as unknown as Record<string, unknown>, sections.contact) as Translation["contactSection"];
  }
  if (sections.footer || sections.contact) {
    const contactOverrides = sections.contact
      ? {
          email: sections.contact.email,
          instagramUrl: sections.contact.instagramUrl,
          linkedinUrl: sections.contact.linkedinUrl,
          facebookUrl: sections.contact.facebookUrl,
        }
      : {};
    const footerMerged = deepMergeSection(
      baseT.footer as unknown as Record<string, unknown>,
      { ...contactOverrides, ...(sections.footer || {}) }
    );
    if (typeof footerMerged.logoUrl === "string" && footerMerged.logoUrl) {
      footerMerged.logoUrl = normalizeCmsMediaUrl(footerMerged.logoUrl);
    }
    for (const urlField of ["instagramUrl", "linkedinUrl", "facebookUrl"] as const) {
      if (typeof footerMerged[urlField] === "string" && footerMerged[urlField]) {
        footerMerged[urlField] = sanitizeExternalUrl(footerMerged[urlField] as string) || "";
      }
    }
    if (typeof footerMerged.email === "string" && footerMerged.email) {
      footerMerged.email = sanitizeEmailAddress(footerMerged.email) || baseT.footer.email;
    }
    next.footer = footerMerged as Translation["footer"];
  }

  return next;
}

export async function getPublicCmsLandingApi(): Promise<CmsLandingPayload | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/cms/landing`, {
      method: "GET",
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const json = await safeJsonParse<{ success?: boolean; data?: CmsLandingPayload }>(res);
    return json?.data ?? null;
  } catch {
    return null;
  }
}

export async function getAdminCmsSectionsApi(): Promise<{
  sections: CmsSectionRecord[];
  ephemeralStorageWarning: boolean;
}> {
  const res = await fetch(`${API_BASE_URL}/admin/cms/sections`, {
    method: "GET",
    headers: getAdminHeaders(),
    cache: "no-store",
  });
  const json = await safeJsonParse<{
    success?: boolean;
    message?: string;
    data?: CmsSectionRecord[];
    meta?: { ephemeral_storage_warning?: boolean };
  }>(res);
  if (!res.ok || !json?.data) {
    throw new Error(extractErrorMessage(json, res, "تعذر جلب بيانات أقسام الصفحة الرئيسية."));
  }
  return {
    sections: json.data,
    ephemeralStorageWarning: Boolean(json.meta?.ephemeral_storage_warning),
  };
}

export async function saveCmsDraftApi(
  key: CmsSectionKey,
  payload: { content_ar?: Record<string, unknown>; content_en?: Record<string, unknown>; is_visible?: boolean }
): Promise<CmsSectionRecord> {
  const res = await fetch(`${API_BASE_URL}/admin/cms/sections/${key}/draft`, {
    method: "PUT",
    headers: getAdminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload),
  });
  const json = await safeJsonParse<{ success?: boolean; message?: string; data?: CmsSectionRecord }>(res);
  if (!res.ok || !json?.data) {
    throw new Error(extractErrorMessage(json, res, "تعذر حفظ المسودة."));
  }
  return json.data;
}

export async function publishCmsSectionApi(
  key: CmsSectionKey,
  payload?: { content_ar?: Record<string, unknown>; content_en?: Record<string, unknown> }
): Promise<CmsSectionRecord> {
  const res = await fetch(`${API_BASE_URL}/admin/cms/sections/${key}/publish`, {
    method: "POST",
    headers: getAdminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify(payload ?? {}),
  });
  const json = await safeJsonParse<{ success?: boolean; message?: string; data?: CmsSectionRecord }>(res);
  if (!res.ok || !json?.data) {
    throw new Error(extractErrorMessage(json, res, "تعذر نشر القسم."));
  }
  return json.data;
}

export async function discardCmsDraftApi(key: CmsSectionKey): Promise<CmsSectionRecord> {
  const res = await fetch(`${API_BASE_URL}/admin/cms/sections/${key}/discard-draft`, {
    method: "POST",
    headers: getAdminHeaders(),
  });
  const json = await safeJsonParse<{ success?: boolean; message?: string; data?: CmsSectionRecord }>(res);
  if (!res.ok || !json?.data) {
    throw new Error(extractErrorMessage(json, res, "تعذر التراجع عن المسودة."));
  }
  return json.data;
}

export async function toggleCmsVisibilityApi(key: CmsSectionKey, isVisible: boolean): Promise<CmsSectionRecord> {
  const res = await fetch(`${API_BASE_URL}/admin/cms/sections/${key}/visibility`, {
    method: "PATCH",
    headers: getAdminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ is_visible: isVisible }),
  });
  const json = await safeJsonParse<{ success?: boolean; message?: string; data?: CmsSectionRecord }>(res);
  if (!res.ok || !json?.data) {
    throw new Error(extractErrorMessage(json, res, "تعذر تحديث حالة الظهور."));
  }
  return json.data;
}

export async function reorderCmsSectionsApi(order: CmsSectionKey[]): Promise<CmsSectionRecord[]> {
  const res = await fetch(`${API_BASE_URL}/admin/cms/sections/reorder`, {
    method: "PATCH",
    headers: getAdminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ order }),
  });
  const json = await safeJsonParse<{ success?: boolean; message?: string; data?: CmsSectionRecord[] }>(res);
  if (!res.ok || !json?.data) {
    throw new Error(extractErrorMessage(json, res, "تعذر إعادة ترتيب الأقسام."));
  }
  return json.data;
}

export async function getAdminCmsPreviewApi(): Promise<CmsLandingPayload> {
  const res = await fetch(`${API_BASE_URL}/admin/cms/preview`, {
    method: "GET",
    headers: getAdminHeaders(),
    cache: "no-store",
  });
  const json = await safeJsonParse<{ success?: boolean; message?: string; data?: CmsLandingPayload }>(res);
  if (!res.ok || !json?.data) {
    throw new Error(extractErrorMessage(json, res, "تعذر تحميل معاينة المسودة."));
  }
  return json.data;
}

export async function getAdminCmsMediaApi(type?: "image" | "video"): Promise<CmsMediaItem[]> {
  const query = type ? `?type=${type}` : "";
  const res = await fetch(`${API_BASE_URL}/admin/cms/media${query}`, {
    method: "GET",
    headers: getAdminHeaders(),
    cache: "no-store",
  });
  const json = await safeJsonParse<{ success?: boolean; message?: string; data?: CmsMediaItem[] }>(res);
  if (!res.ok || !json?.data) {
    throw new Error(extractErrorMessage(json, res, "تعذر تحميل مكتبة الوسائط."));
  }
  return json.data.map((m) => ({ ...m, url: normalizeCmsMediaUrl(m.url) }));
}

export async function uploadAdminCmsMediaApi(
  file: File,
  meta?: { section_key?: string; alt_ar?: string; alt_en?: string }
): Promise<CmsMediaItem> {
  const formData = new FormData();
  formData.append("file", file);
  if (meta?.section_key) formData.append("section_key", meta.section_key);
  if (meta?.alt_ar) formData.append("alt_ar", meta.alt_ar);
  if (meta?.alt_en) formData.append("alt_en", meta.alt_en);

  const res = await fetch(`${API_BASE_URL}/admin/cms/media`, {
    method: "POST",
    headers: getAdminHeaders(),
    body: formData,
  });
  const json = await safeJsonParse<{ success?: boolean; message?: string; data?: CmsMediaItem }>(res);
  if (!res.ok || !json?.data) {
    throw new Error(extractErrorMessage(json, res, "تعذر رفع الملف."));
  }
  return { ...json.data, url: normalizeCmsMediaUrl(json.data.url) };
}

export async function deleteAdminCmsMediaApi(id: number): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/admin/cms/media/${id}`, {
    method: "DELETE",
    headers: getAdminHeaders(),
  });
  const json = await safeJsonParse<{ success?: boolean; message?: string }>(res);
  if (!res.ok) {
    throw new Error(extractErrorMessage(json, res, "تعذر حذف الملف."));
  }
}
