"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  Trophy,
  Search,
  RefreshCw,
  Users,
  ImageIcon,
  Layers,
  AlertCircle,
  CheckCircle2,
  Loader2,
  Filter,
  Star,
  ArrowUp,
  ArrowDown,
  Globe2,
  Settings2,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import FeaturedAchievementModal from "@/components/admin/achievements/FeaturedAchievementModal";
import {
  MemberAchievementItem,
  AdminAchievementsStats,
  UpdateAchievementPayload,
  UpdateFeaturedAchievementPayload,
  getAdminAllAchievementsApi,
  updateAdminAchievementApi,
  updateAdminFeaturedAchievementApi,
  reorderAdminFeaturedAchievementsApi,
  deleteAdminMemberAchievementApi,
} from "@/services/achievements";
import {
  AchievementCard,
  AchievementDetailsModal,
  AchievementFormView,
  CATEGORY_METAS,
} from "@/components/achievements/AchievementShowcase";
import { sanitizeExternalUrl } from "@/utils/url";

const CATEGORY_FILTERS = [
  { key: "all", labelAr: "الكل", labelEn: "All" },
  { key: "project", labelAr: "مشاريع برمجية", labelEn: "Projects" },
  { key: "freelance_job", labelAr: "عمل حر", labelEn: "Freelance" },
  { key: "certificate", labelAr: "شهادات", labelEn: "Certificates" },
  { key: "employment", labelAr: "توظيف", labelEn: "Employment" },
  { key: "competition", labelAr: "مسابقات", labelEn: "Competitions" },
  { key: "other", labelAr: "أخرى", labelEn: "Other" },
];

function broadcastFeaturedSync() {
  try {
    window.dispatchEvent(new Event("eduhub_featured_achievements_updated"));
    localStorage.setItem("eduhub_featured_achievements_sync", String(Date.now()));
  } catch {}
}

export default function AdminAchievementsView() {
  const { dir, locale } = useLanguage();
  const isRTL = dir === "rtl" || locale === "ar";

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [achievements, setAchievements] = useState<MemberAchievementItem[]>([]);
  const [featuredList, setFeaturedList] = useState<MemberAchievementItem[]>([]);
  const [stats, setStats] = useState<AdminAchievementsStats>({
    total: 0,
    unique_students: 0,
    featured_count: 0,
    with_images: 0,
    total_images: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [onlyWithImages, setOnlyWithImages] = useState(false);
  const [onlyFeatured, setOnlyFeatured] = useState(false);

  const [selectedAchievement, setSelectedAchievement] = useState<MemberAchievementItem | null>(null);
  const [editingAchievement, setEditingAchievement] = useState<MemberAchievementItem | null>(null);
  const [featuringItem, setFeaturingItem] = useState<MemberAchievementItem | null>(null);
  const [featuringSubmitting, setFeaturingSubmitting] = useState(false);
  const [featuringError, setFeaturingError] = useState<string | null>(null);
  const [reordering, setReordering] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fetchSeqRef = useRef(0);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearFeedback = useCallback(() => {
    if (feedbackTimerRef.current) {
      clearTimeout(feedbackTimerRef.current);
      feedbackTimerRef.current = null;
    }
    setFeedback(null);
  }, []);

  const showFeedback = useCallback(
    (type: "success" | "error", message: string, autoClearMs?: number) => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
        feedbackTimerRef.current = null;
      }
      setFeedback({ type, message });
      if (autoClearMs && autoClearMs > 0) {
        feedbackTimerRef.current = setTimeout(() => {
          setFeedback(null);
          feedbackTimerRef.current = null;
        }, autoClearMs);
      }
    },
    []
  );

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) {
        clearTimeout(feedbackTimerRef.current);
      }
    };
  }, []);

  const loadFeaturedQueue = useCallback(async () => {
    const res = await getAdminAllAchievementsApi({ featured: true });
    if (res.success) {
      setFeaturedList(res.data);
    }
  }, []);

  const loadAchievements = useCallback(async () => {
    const seq = ++fetchSeqRef.current;
    setLoading(true);
    try {
      const res = await getAdminAllAchievementsApi({
        search: searchQuery,
        category: categoryFilter,
        hasImages: onlyWithImages,
        featured: onlyFeatured,
      });
      if (seq !== fetchSeqRef.current) return;

      if (res.success) {
        setAchievements(res.data);
        setStats(res.stats);
      } else {
        showFeedback(
          "error",
          res.message || (isRTL ? "تعذر تحميل إنجازات الطلاب." : "Failed to load achievements.")
        );
      }
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  }, [searchQuery, categoryFilter, onlyWithImages, onlyFeatured, isRTL, showFeedback]);

  useEffect(() => {
    void loadFeaturedQueue();
  }, [loadFeaturedQueue]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAchievements();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadAchievements]);

  const handleUpdate = async (payload: UpdateAchievementPayload): Promise<boolean> => {
    if (!editingAchievement) return false;
    setSubmitting(true);
    clearFeedback();

    const res = await updateAdminAchievementApi(editingAchievement.id, payload);
    setSubmitting(false);

    if (res.success && res.data) {
      setAchievements((prev) => prev.map((a) => (a.id === res.data!.id ? res.data! : a)));
      setEditingAchievement(null);
      showFeedback(
        "success",
        res.message || (isRTL ? "تم تحديث الإنجاز بنجاح!" : "Achievement updated!"),
        5000
      );
      broadcastFeaturedSync();
      void loadAchievements();
      void loadFeaturedQueue();
      return true;
    }

    showFeedback(
      "error",
      res.message || (isRTL ? "تعذر تحديث الإنجاز." : "Failed to update achievement.")
    );
    return false;
  };

  const handleSaveFeatured = async (payload: UpdateFeaturedAchievementPayload) => {
    if (!featuringItem) return;
    setFeaturingSubmitting(true);
    setFeaturingError(null);

    const res = await updateAdminFeaturedAchievementApi(featuringItem.id, payload);
    setFeaturingSubmitting(false);

    if (res.success && res.data) {
      setFeaturingItem(null);
      showFeedback(
        "success",
        res.message ||
          (payload.is_highlighted
            ? isRTL
              ? "تم نشر الإنجاز في الصفحة الرئيسية!"
              : "Published to homepage!"
            : isRTL
            ? "تمت إزالة الإنجاز من الصفحة الرئيسية."
            : "Removed from homepage."),
        5000
      );
      broadcastFeaturedSync();
      void loadAchievements();
      void loadFeaturedQueue();
    } else {
      setFeaturingError(
        res.message || (isRTL ? "تعذر حفظ إعدادات الصفحة الرئيسية." : "Failed to save showcase settings.")
      );
    }
  };

  const handleRemoveFromHome = async (item: MemberAchievementItem) => {
    if (
      !window.confirm(
        isRTL
          ? `إزالة "${item.title}" من الصفحة الرئيسية؟ (يبقى محفوظاً في ملف الطالب)`
          : `Remove "${item.title}" from the homepage? (It remains in the student's profile)`
      )
    ) {
      return;
    }
    setReordering(true);
    const res = await updateAdminFeaturedAchievementApi(item.id, { is_highlighted: false });
    setReordering(false);
    if (res.success) {
      broadcastFeaturedSync();
      void loadAchievements();
      void loadFeaturedQueue();
      showFeedback(
        "success",
        res.message || (isRTL ? "تمت إزالة الإنجاز من الصفحة الرئيسية." : "Removed from homepage."),
        4000
      );
    } else {
      showFeedback(
        "error",
        res.message || (isRTL ? "تعذرت إزالة الإنجاز من الرئيسية." : "Failed to unpublish.")
      );
    }
  };

  const handleMoveFeatured = async (index: number, direction: "up" | "down") => {
    const swapIndex = direction === "up" ? index - 1 : index + 1;
    if (swapIndex < 0 || swapIndex >= featuredList.length || reordering) return;

    const prev = [...featuredList];
    const next = [...featuredList];
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
    setFeaturedList(next.map((it, idx) => ({ ...it, featured_order: idx + 1 })));
    setReordering(true);

    const res = await reorderAdminFeaturedAchievementsApi(next.map((it) => it.id));
    setReordering(false);

    if (res.success && res.data) {
      setFeaturedList(res.data);
      broadcastFeaturedSync();
      void loadAchievements();
      showFeedback(
        "success",
        res.message || (isRTL ? "تم حفظ ترتيب الصفحة الرئيسية بنجاح." : "Order saved."),
        3500
      );
    } else {
      setFeaturedList(prev);
      showFeedback(
        "error",
        res.message || (isRTL ? "تعذر حفظ الترتيب." : "Failed to save order.")
      );
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (
      !window.confirm(
        isRTL
          ? `هل أنت متأكد من حذف إنجاز "${title}"؟`
          : `Are you sure you want to delete "${title}"?`
      )
    ) {
      return;
    }

    setDeletingId(id);
    clearFeedback();
    const res = await deleteAdminMemberAchievementApi(id);
    setDeletingId(null);

    if (res.success) {
      setAchievements((prev) => prev.filter((a) => a.id !== id));
      if (selectedAchievement?.id === id) {
        setSelectedAchievement(null);
      }
      broadcastFeaturedSync();
      showFeedback(
        "success",
        res.message || (isRTL ? "تم حذف الإنجاز بنجاح." : "Achievement deleted."),
        4000
      );
      void loadAchievements();
      void loadFeaturedQueue();
    } else {
      showFeedback(
        "error",
        res.message || (isRTL ? "تعذر حذف الإنجاز." : "Failed to delete achievement.")
      );
    }
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#f8fafc] text-slate-800 antialiased selection:bg-emerald-600 selection:text-white"
    >
      <AdminSidebar
        currentTab="achievements"
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      <div className={`min-h-screen transition-all duration-300 ${isRTL ? "lg:mr-72" : "lg:ml-72"}`}>
        <main className="p-3.5 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-4 sm:space-y-6">
          <AdminHeader
            title={isRTL ? "إنجازات الطلاب والأعضاء" : "Student Achievements"}
            subtitle={
              isRTL
                ? "استعراض الإنجازات واختيار وترتيب المشاريع التي تظهر في الصفحة الرئيسية بالعربي والإنجليزي"
                : "Browse student achievements and curate & order homepage highlights in AR/EN"
            }
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            actionButton={
              <button
                type="button"
                onClick={() => {
                  void loadAchievements();
                  void loadFeaturedQueue();
                }}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:border-emerald-300 text-slate-700 hover:text-emerald-700 text-xs font-bold shadow-2xs transition-all cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
                <span>{isRTL ? "تحديث" : "Refresh"}</span>
              </button>
            }
          />

          {editingAchievement ? (
            <AchievementFormView
              key={editingAchievement.id}
              initialItem={editingAchievement}
              targetName={editingAchievement.member?.name}
              onBack={() => {
                setEditingAchievement(null);
                clearFeedback();
              }}
              onSubmit={handleUpdate}
              isSubmitting={submitting}
              feedback={feedback}
            />
          ) : (
            <>
              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200/80 flex items-center justify-center shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-500 truncate">
                      {isRTL ? "إجمالي الإنجازات" : "Total Achievements"}
                    </p>
                    <p className="text-xl font-black text-slate-950 font-mono">{stats.total}</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-amber-300/80 shadow-2xs flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 border border-amber-300/80 flex items-center justify-center shrink-0">
                    <Globe2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-amber-900 truncate">
                      {isRTL ? "منشور بالرئيسية" : "On Homepage"}
                    </p>
                    <p className="text-xl font-black text-amber-950 font-mono">{stats.featured_count}</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/80 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-500 truncate">
                      {isRTL ? "الطلاب الموثّقين" : "Students"}
                    </p>
                    <p className="text-xl font-black text-slate-950 font-mono">{stats.unique_students}</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-600 border border-sky-200/80 flex items-center justify-center shrink-0">
                    <ImageIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-500 truncate">
                      {isRTL ? "بصور مرفقة" : "With Images"}
                    </p>
                    <p className="text-xl font-black text-slate-950 font-mono">{stats.with_images}</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-3 col-span-2 lg:col-span-1">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-200/80 flex items-center justify-center shrink-0">
                    <Layers className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold text-slate-500 truncate">
                      {isRTL ? "إجمالي الصور" : "Total Photos"}
                    </p>
                    <p className="text-xl font-black text-slate-950 font-mono">{stats.total_images}</p>
                  </div>
                </div>
              </div>

              {/* Homepage Ordered Showcase Panel (1, 2, 3...) */}
              {featuredList.length > 0 && (
                <section className="bg-gradient-to-br from-amber-50/80 via-white to-emerald-50/40 rounded-2xl sm:rounded-3xl border border-amber-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 border border-amber-300 flex items-center justify-center shrink-0">
                        <Star className="w-4 h-4 fill-amber-400" />
                      </span>
                      <div>
                        <h2 className="text-sm sm:text-base font-black text-slate-950">
                          {isRTL
                            ? "ترتيب الإنجازات المعروضة في الصفحة الرئيسية"
                            : "Homepage Showcase Order"}
                        </h2>
                        <p className="text-[11px] text-slate-500 font-medium">
                          {isRTL
                            ? "رتّب الظهور (1، 2، 3...) واضغط أيقونة الإعدادات لإضافة أو تعديل الترجمة الإنجليزية."
                            : "Reorder items (1, 2, 3...) and click Settings to edit English translations."}
                        </p>
                      </div>
                    </div>

                    {reordering && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{isRTL ? "جارٍ حفظ الترتيب..." : "Saving order..."}</span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-2">
                    {featuredList.map((item, idx) => {
                      const safeThumb = sanitizeExternalUrl(item.cover_image_url || item.image_url);
                      const hasEn = Boolean(item.title_en?.trim() || item.description_en?.trim());
                      return (
                        <div
                          key={item.id}
                          className="bg-white rounded-2xl border border-slate-200/90 p-2.5 sm:p-3 flex items-center gap-3 shadow-2xs"
                        >
                          <span className="w-8 h-8 rounded-xl bg-amber-400 text-slate-950 font-mono font-black text-sm flex items-center justify-center shrink-0 shadow-2xs">
                            {idx + 1}
                          </span>

                          {safeThumb ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={safeThumb}
                              alt={item.title}
                              className="w-12 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                              <Trophy className="w-4 h-4" />
                            </div>
                          )}

                          <div className="min-w-0 flex-1">
                            <p className="text-xs sm:text-sm font-black text-slate-900 truncate">
                              {item.title}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] text-slate-500">
                              <span className="font-semibold text-emerald-800 truncate">
                                {item.public_display_name || item.member?.name || "-"}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-black border ${
                                  hasEn
                                    ? "bg-sky-50 text-sky-800 border-sky-200"
                                    : "bg-amber-50 text-amber-800 border-amber-200"
                                }`}
                              >
                                {hasEn ? "AR + EN" : (isRTL ? "AR فقط" : "AR only")}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={idx === 0 || reordering}
                              onClick={() => void handleMoveFeatured(idx, "up")}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 disabled:opacity-30 cursor-pointer"
                              title={isRTL ? "تقديم لأعلى" : "Move up"}
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === featuredList.length - 1 || reordering}
                              onClick={() => void handleMoveFeatured(idx, "down")}
                              className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 disabled:opacity-30 cursor-pointer"
                              title={isRTL ? "تأخير لأسفل" : "Move down"}
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFeaturingError(null);
                                setFeaturingItem(item);
                              }}
                              className="p-1.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-700 cursor-pointer"
                              title={isRTL ? "تعديل الاسم والترجمة الإنجليزية والترتيب" : "Edit showcase settings"}
                            >
                              <Settings2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={reordering}
                              onClick={() => void handleRemoveFromHome(item)}
                              className="p-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              title={isRTL ? "إزالة من الصفحة الرئيسية" : "Remove from homepage"}
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Search & Category Filters */}
              <div className="bg-white rounded-2xl p-3.5 sm:p-4 border border-slate-200 shadow-2xs space-y-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={
                        isRTL
                          ? "ابحث باسم الطالب، الإيميل، عنوان المشروع، أو التقنيات..."
                          : "Search by student name, email, title, or skills..."
                      }
                      className="w-full ps-10 pe-4 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-semibold text-slate-900"
                    />
                  </div>

                  <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-amber-200 bg-amber-50/70 hover:bg-amber-50 text-xs font-bold text-amber-900 cursor-pointer shrink-0 select-none">
                    <input
                      type="checkbox"
                      checked={onlyFeatured}
                      onChange={(e) => setOnlyFeatured(e.target.checked)}
                      className="w-4 h-4 rounded text-amber-500 focus:ring-amber-400"
                    />
                    <span>{isRTL ? "المنشور بالرئيسية فقط" : "Homepage Only"}</span>
                  </label>

                  <label className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer shrink-0 select-none">
                    <input
                      type="checkbox"
                      checked={onlyWithImages}
                      onChange={(e) => setOnlyWithImages(e.target.checked)}
                      className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                    />
                    <span>{isRTL ? "المشاريع المصوّرة فقط" : "With Photos Only"}</span>
                  </label>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
                  <Filter className="w-3.5 h-3.5 text-slate-400 shrink-0 ms-1" />
                  {CATEGORY_FILTERS.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setCategoryFilter(cat.key)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                        categoryFilter === cat.key
                          ? "bg-emerald-600 text-white shadow-2xs"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                      }`}
                    >
                      {isRTL ? cat.labelAr : cat.labelEn}
                    </button>
                  ))}
                </div>
              </div>

              {/* Feedback Banner */}
              {feedback && (
                <div
                  className={`p-3.5 rounded-2xl border text-xs sm:text-sm font-bold flex items-center gap-2.5 shadow-2xs ${
                    feedback.type === "success"
                      ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                      : "bg-rose-50 text-rose-800 border-rose-200"
                  }`}
                >
                  {feedback.type === "success" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>{feedback.message}</span>
                </div>
              )}

              {/* Achievements Grid */}
              {loading ? (
                <div className="py-20 flex flex-col items-center justify-center gap-3 text-slate-500">
                  <Loader2 className="w-8 h-8 animate-spin text-emerald-600" />
                  <span className="text-xs font-bold">
                    {isRTL ? "جارٍ تحميل إنجازات الطلاب..." : "Loading student achievements..."}
                  </span>
                </div>
              ) : achievements.length === 0 ? (
                <div className="bg-white rounded-3xl border-2 border-dashed border-slate-200 p-12 text-center space-y-3 shadow-2xs">
                  <div className="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-100">
                    <Trophy className="w-8 h-8" />
                  </div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    {isRTL ? "لا توجد إنجازات مطابقة للبحث" : "No matching achievements found"}
                  </h3>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {searchQuery || categoryFilter !== "all" || onlyWithImages || onlyFeatured
                      ? isRTL
                        ? "جرّب تغيير الفلاتر أو مسح البحث لعرض جميع إنجازات الطلاب."
                        : "Try clearing filters or search query to view all achievements."
                      : isRTL
                      ? "بمجرد أن يضيف الطلاب مشاريعهم وإنجازاتهم من حساباتهم، ستظهر جميعها هنا مع صورها وتفاصيلها."
                      : "When students add achievements from their portal, they will appear here."}
                  </p>
                  {categoryFilter !== "all" && (
                    <p className="text-[11px] font-bold text-slate-400">
                      {CATEGORY_METAS[categoryFilter]?.label}
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                  {achievements.map((item) => (
                    <AchievementCard
                      key={item.id}
                      item={item}
                      showMemberBadge={true}
                      onOpenDetails={(ach) => setSelectedAchievement(ach)}
                      onToggleFeatured={(ach) => {
                        setFeaturingError(null);
                        setFeaturingItem(ach);
                      }}
                      onEdit={(ach) => setEditingAchievement(ach)}
                      onDelete={handleDelete}
                      isDeleting={deletingId === item.id}
                      canDelete={true}
                    />
                  ))}
                </div>
              )}

              <AchievementDetailsModal
                item={selectedAchievement}
                isOpen={!!selectedAchievement}
                onClose={() => setSelectedAchievement(null)}
                onEdit={(ach) => setEditingAchievement(ach)}
                onDelete={handleDelete}
                canDelete={true}
              />

              <FeaturedAchievementModal
                item={featuringItem}
                isRTL={isRTL}
                maxOrderHint={featuredList.length + 1}
                submitting={featuringSubmitting}
                errorMsg={featuringError}
                onClose={() => setFeaturingItem(null)}
                onSave={handleSaveFeatured}
              />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
