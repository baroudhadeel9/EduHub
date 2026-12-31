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
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import {
  MemberAchievementItem,
  AdminAchievementsStats,
  UpdateAchievementPayload,
  getAdminAllAchievementsApi,
  updateAdminAchievementApi,
  deleteAdminMemberAchievementApi,
} from "@/services/achievements";
import {
  AchievementCard,
  AchievementDetailsModal,
  AchievementFormView,
  CATEGORY_METAS,
} from "@/components/achievements/AchievementShowcase";

const CATEGORY_FILTERS = [
  { key: "all", labelAr: "الكل", labelEn: "All" },
  { key: "project", labelAr: "مشاريع برمجية", labelEn: "Projects" },
  { key: "freelance_job", labelAr: "عمل حر", labelEn: "Freelance" },
  { key: "certificate", labelAr: "شهادات", labelEn: "Certificates" },
  { key: "employment", labelAr: "توظيف", labelEn: "Employment" },
  { key: "competition", labelAr: "مسابقات", labelEn: "Competitions" },
  { key: "other", labelAr: "أخرى", labelEn: "Other" },
];

export default function AdminAchievementsView() {
  const { dir, locale } = useLanguage();
  const isRTL = dir === "rtl" || locale === "ar";

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [achievements, setAchievements] = useState<MemberAchievementItem[]>([]);
  const [stats, setStats] = useState<AdminAchievementsStats>({
    total: 0,
    unique_students: 0,
    with_images: 0,
    total_images: 0,
  });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [onlyWithImages, setOnlyWithImages] = useState(false);

  const [selectedAchievement, setSelectedAchievement] = useState<MemberAchievementItem | null>(null);
  const [editingAchievement, setEditingAchievement] = useState<MemberAchievementItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const fetchSeqRef = useRef(0);

  const loadAchievements = useCallback(async () => {
    const seq = ++fetchSeqRef.current;
    setLoading(true);
    try {
      const res = await getAdminAllAchievementsApi({
        search: searchQuery,
        category: categoryFilter,
        hasImages: onlyWithImages,
      });
      if (seq !== fetchSeqRef.current) return;

      if (res.success) {
        setAchievements(res.data);
        setStats(res.stats);
      } else {
        setFeedback({
          type: "error",
          message: res.message || (isRTL ? "تعذر تحميل إنجازات الطلاب." : "Failed to load achievements."),
        });
      }
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoading(false);
      }
    }
  }, [searchQuery, categoryFilter, onlyWithImages, isRTL]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadAchievements();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadAchievements]);

  const handleUpdate = async (payload: UpdateAchievementPayload): Promise<boolean> => {
    if (!editingAchievement) return false;
    setSubmitting(true);
    setFeedback(null);

    const res = await updateAdminAchievementApi(editingAchievement.id, payload);
    setSubmitting(false);

    if (res.success && res.data) {
      setAchievements((prev) => prev.map((a) => (a.id === res.data!.id ? res.data! : a)));
      setEditingAchievement(null);
      setFeedback({
        type: "success",
        message: res.message || (isRTL ? "تم تحديث الإنجاز بنجاح!" : "Achievement updated!"),
      });
      void loadAchievements();
      setTimeout(() => setFeedback(null), 5000);
      return true;
    }

    setFeedback({
      type: "error",
      message: res.message || (isRTL ? "تعذر تحديث الإنجاز." : "Failed to update achievement."),
    });
    return false;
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
    setFeedback(null);
    const res = await deleteAdminMemberAchievementApi(id);
    setDeletingId(null);

    if (res.success) {
      setAchievements((prev) => prev.filter((a) => a.id !== id));
      if (selectedAchievement?.id === id) {
        setSelectedAchievement(null);
      }
      setFeedback({
        type: "success",
        message: res.message || (isRTL ? "تم حذف الإنجاز بنجاح." : "Achievement deleted."),
      });
      void loadAchievements();
      setTimeout(() => setFeedback(null), 4000);
    } else {
      setFeedback({
        type: "error",
        message: res.message || (isRTL ? "تعذر حذف الإنجاز." : "Failed to delete achievement."),
      });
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
                ? "استعراض ومراجعة وتعديل كافة مشاريع وإنجازات الطلبة الموثّقة داخل مساحة EduHub"
                : "Browse, verify, edit, and manage all documented student projects and achievements"
            }
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            actionButton={
              <button
                type="button"
                onClick={() => void loadAchievements()}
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
              onBack={() => setEditingAchievement(null)}
              onSubmit={handleUpdate}
              isSubmitting={submitting}
              feedback={feedback}
            />
          ) : (
            <>
              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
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
                      {isRTL ? "إنجازات مرفقة بصور" : "With Images"}
                    </p>
                    <p className="text-xl font-black text-slate-950 font-mono">{stats.with_images}</p>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs flex items-center gap-3">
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
                    {searchQuery || categoryFilter !== "all" || onlyWithImages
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
            </>
          )}
        </main>
      </div>
    </div>
  );
}
