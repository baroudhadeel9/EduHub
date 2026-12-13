"use client";

import React, { useState, useEffect, useCallback } from "react";
import AdminAuthGuard from "@/components/admin/AdminAuthGuard";
import AdminSidebar from "@/components/admin/AdminSidebar";
import AdminHeader from "@/components/admin/AdminHeader";
import { useLanguage } from "@/context/LanguageContext";
import {
  CMS_SECTION_META,
  CmsSectionKey,
  CmsSectionRecord,
  discardCmsDraftApi,
  getAdminCmsSectionsApi,
  publishCmsSectionApi,
  reorderCmsSectionsApi,
  saveCmsDraftApi,
  toggleCmsVisibilityApi,
} from "@/services/cms";
import CmsSectionEditor from "@/components/admin/cms/CmsSectionEditor";
import CmsMediaPickerModal from "@/components/admin/cms/CmsMediaPickerModal";
import {
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Loader2,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

export default function AdminCmsPage() {
  const { locale, dir } = useLanguage();
  const isRTL = dir === "rtl" || locale === "ar";
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sections, setSections] = useState<CmsSectionRecord[]>([]);
  const [selectedKey, setSelectedKey] = useState<CmsSectionKey>("hero");
  const [ephemeralWarning, setEphemeralWarning] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reordering, setReordering] = useState(false);
  const [mediaModalOpen, setMediaModalOpen] = useState(false);

  const loadSections = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getAdminCmsSectionsApi();
      setSections(res.sections);
      setEphemeralWarning(res.ephemeralStorageWarning);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load CMS.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSections();
  }, [loadSections]);

  const replaceSection = (updated: CmsSectionRecord) => {
    setSections((prev) =>
      prev.map((s) => (s.section_key === updated.section_key ? updated : s))
    );
  };

  const handleSaveDraft = async (
    key: CmsSectionKey,
    ar: Record<string, unknown>,
    en: Record<string, unknown>
  ) => {
    const updated = await saveCmsDraftApi(key, { content_ar: ar, content_en: en });
    replaceSection(updated);
  };

  const handlePublish = async (
    key: CmsSectionKey,
    ar: Record<string, unknown>,
    en: Record<string, unknown>
  ) => {
    const updated = await publishCmsSectionApi(key, { content_ar: ar, content_en: en });
    replaceSection(updated);
  };

  const handleDiscardDraft = async (key: CmsSectionKey) => {
    const updated = await discardCmsDraftApi(key);
    replaceSection(updated);
  };

  const handleToggleVisibility = async (section: CmsSectionRecord) => {
    try {
      const updated = await toggleCmsVisibilityApi(section.section_key, !section.is_visible);
      replaceSection(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed updating visibility.");
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    if (
      !CMS_SECTION_META[sections[index].section_key]?.reorderable ||
      !CMS_SECTION_META[sections[targetIdx].section_key]?.reorderable
    ) {
      return;
    }

    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(targetIdx, 0, moved);
    setSections(next);

    setReordering(true);
    try {
      const saved = await reorderCmsSectionsApi(next.map((s) => s.section_key));
      setSections(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed saving order.");
      void loadSections();
    } finally {
      setReordering(false);
    }
  };

  const activeSection = sections.find((s) => s.section_key === selectedKey) || sections[0];
  const draftCount = sections.filter((s) => s.has_unpublished_changes).length;
  const visibleCount = sections.filter((s) => s.is_visible).length;

  return (
    <AdminAuthGuard>
      <div className="min-h-screen bg-slate-50/70 flex" dir={dir}>
        <AdminSidebar
          currentTab="cms"
          isOpen={mobileMenuOpen}
          onClose={() => setMobileMenuOpen(false)}
        />

        <div className={`flex-1 flex flex-col min-w-0 ${isRTL ? "lg:pr-72" : "lg:pl-72"}`}>
          <AdminHeader
            title={isRTL ? "إدارة محتوى الصفحة الرئيسية (CMS)" : "Landing Page CMS"}
            subtitle={
              isRTL
                ? "تحرير النصوص والوسائط بالعربية والإنجليزية مع معاينة حية قبل النشر"
                : "Manage bilingual AR/EN landing page content, media, ordering, and live preview"
            }
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
            {/* Overview Stats & Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
                <p className="text-xs font-bold text-slate-500">
                  {isRTL ? "إجمالي الأقسام" : "Total Sections"}
                </p>
                <p className="text-2xl font-black text-brand-navy mt-1">{sections.length}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
                <p className="text-xs font-bold text-slate-500">
                  {isRTL ? "الأقسام الظاهرة" : "Visible Sections"}
                </p>
                <p className="text-2xl font-black text-emerald-600 mt-1">{visibleCount}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80">
                <p className="text-xs font-bold text-slate-500">
                  {isRTL ? "مسودات بانتظار النشر" : "Unpublished Drafts"}
                </p>
                <p className="text-2xl font-black text-amber-600 mt-1">{draftCount}</p>
              </div>
              <div className="bg-white rounded-2xl p-4 border border-slate-200/80 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setMediaModalOpen(true)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                >
                  <ImageIcon className="w-4 h-4 text-emerald-600" />
                  <span>{isRTL ? "مكتبة الوسائط" : "Media Library"}</span>
                </button>
                <a
                  href="/admin/cms/preview"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-navy text-white text-xs font-bold"
                >
                  <span>{isRTL ? "معاينة" : "Preview"}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            {ephemeralWarning && (
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs leading-relaxed">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">
                    {isRTL
                      ? "تنبيه تخزين الملفات في الإنتاج (Render):"
                      : "Production Media Storage Notice:"}
                  </p>
                  <p>
                    {isRTL
                      ? "القرص المحلي على Render مؤقت عند إعادة التشغيل. لحفظ صور وفيديوهات الـ CMS بشكل دائم يرجى ضبط S3/R2 ومتغير CMS_MEDIA_DISK=s3."
                      : "Local disk on Render is ephemeral across restarts. Configure S3/R2 env vars with CMS_MEDIA_DISK=s3 for permanent uploads."}
                  </p>
                </div>
              </div>
            )}

            {error && (
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                {error}
              </div>
            )}

            {loading ? (
              <div className="py-20 flex items-center justify-center text-slate-400">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Sections List & Ordering */}
                <div className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                    <h2 className="text-sm font-black text-brand-navy">
                      {isRTL ? "أقسام الصفحة والترتيب" : "Sections & Order"}
                    </h2>
                    {reordering && <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />}
                  </div>

                  <div className="divide-y divide-slate-100">
                    {sections.map((sec, idx) => {
                      const secMeta = CMS_SECTION_META[sec.section_key];
                      const isSelected = activeSection?.section_key === sec.section_key;

                      return (
                        <div
                          key={sec.section_key}
                          className={`p-3.5 flex items-center justify-between gap-2 transition-colors ${
                            isSelected ? "bg-emerald-50/70" : "hover:bg-slate-50"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => setSelectedKey(sec.section_key)}
                            className="flex-1 text-start cursor-pointer min-w-0"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-extrabold text-slate-800 truncate">
                                {isRTL ? secMeta.titleAr : secMeta.titleEn}
                              </span>
                              {sec.has_unpublished_changes && (
                                <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                              )}
                            </div>
                            <span className="text-[11px] text-slate-400 font-mono">
                              {sec.section_key}
                            </span>
                          </button>

                          <div className="flex items-center gap-1 shrink-0">
                            {secMeta.reorderable && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleMove(idx, -1)}
                                  disabled={reordering || idx === 0 || !CMS_SECTION_META[sections[idx - 1]?.section_key]?.reorderable}
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
                                  title={isRTL ? "تحريك للأعلى" : "Move Up"}
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleMove(idx, 1)}
                                  disabled={reordering || idx === sections.length - 1 || !CMS_SECTION_META[sections[idx + 1]?.section_key]?.reorderable}
                                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
                                  title={isRTL ? "تحريك للأسفل" : "Move Down"}
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleVisibility(sec)}
                              className={`p-1.5 rounded-lg cursor-pointer ${
                                sec.is_visible
                                  ? "text-emerald-700 hover:bg-emerald-100"
                                  : "text-slate-400 hover:bg-slate-200"
                              }`}
                              title={
                                sec.is_visible
                                  ? isRTL
                                    ? "إخفاء القسم"
                                    : "Hide Section"
                                  : isRTL
                                  ? "إظهار القسم"
                                  : "Show Section"
                              }
                            >
                              {sec.is_visible ? (
                                <Eye className="w-4 h-4" />
                              ) : (
                                <EyeOff className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Active Section Editor */}
                <div className="lg:col-span-8">
                  {activeSection && (
                    <CmsSectionEditor
                      key={activeSection.section_key}
                      section={activeSection}
                      isRTL={isRTL}
                      onSaveDraft={handleSaveDraft}
                      onPublish={handlePublish}
                      onDiscardDraft={handleDiscardDraft}
                    />
                  )}
                </div>
              </div>
            )}
          </main>
        </div>

        <CmsMediaPickerModal
          isOpen={mediaModalOpen}
          isRTL={isRTL}
          onClose={() => setMediaModalOpen(false)}
        />
      </div>
    </AdminAuthGuard>
  );
}
