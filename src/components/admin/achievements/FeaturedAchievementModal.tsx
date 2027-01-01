"use client";

import React, { useState, useEffect } from "react";
import { X, Globe2, Star, Loader2, Languages, CheckCircle2, AlertCircle } from "lucide-react";
import {
  MemberAchievementItem,
  UpdateFeaturedAchievementPayload,
} from "@/services/achievements";

interface FeaturedAchievementModalProps {
  item: MemberAchievementItem | null;
  isRTL: boolean;
  maxOrderHint: number;
  submitting: boolean;
  errorMsg?: string | null;
  onClose: () => void;
  onSave: (payload: UpdateFeaturedAchievementPayload) => Promise<void>;
}

export default function FeaturedAchievementModal({
  item,
  isRTL,
  maxOrderHint,
  submitting,
  errorMsg,
  onClose,
  onSave,
}: FeaturedAchievementModalProps) {
  const [isHighlighted, setIsHighlighted] = useState(true);
  const [featuredOrder, setFeaturedOrder] = useState("");
  const [displayNameAr, setDisplayNameAr] = useState("");
  const [displayNameEn, setDisplayNameEn] = useState("");
  const [titleEn, setTitleEn] = useState("");
  const [descriptionEn, setDescriptionEn] = useState("");
  const [impactEn, setImpactEn] = useState("");

  useEffect(() => {
    if (!item) return;
    Promise.resolve().then(() => {
      setIsHighlighted(true);
      setFeaturedOrder(
        item.is_highlighted && item.featured_order && item.featured_order > 0
          ? String(item.featured_order)
          : String(Math.max(1, maxOrderHint))
      );
      setDisplayNameAr(item.public_display_name || item.member?.name || "");
      setDisplayNameEn(item.public_display_name_en || "");
      setTitleEn(item.title_en || "");
      setDescriptionEn(item.description_en || "");
      setImpactEn(item.eduhub_impact_note_en || "");
    });
  }, [item, maxOrderHint]);

  useEffect(() => {
    if (!item) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [item, submitting, onClose]);

  if (!item) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedOrder = Number(featuredOrder);
    await onSave({
      is_highlighted: isHighlighted,
      featured_order:
        isHighlighted && Number.isFinite(parsedOrder) && parsedOrder >= 1
          ? Math.floor(parsedOrder)
          : null,
      public_display_name: displayNameAr.trim() || null,
      public_display_name_en: displayNameEn.trim() || null,
      title_en: titleEn.trim() || null,
      description_en: descriptionEn.trim() || null,
      eduhub_impact_note_en: impactEn.trim() || null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        dir={isRTL ? "rtl" : "ltr"}
        className="bg-white w-full max-w-2xl rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0">
              <Star className="w-5 h-5 fill-amber-400 text-amber-500" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black text-slate-950 truncate">
                {isRTL ? "إعدادات الظهور في الصفحة الرئيسية" : "Homepage Showcase Settings"}
              </h3>
              <p className="text-[11px] text-slate-500 font-medium truncate">
                {item.title}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Publish Toggle + Rank */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-start gap-3 cursor-pointer flex-1">
              <input
                type="checkbox"
                checked={isHighlighted}
                onChange={(e) => setIsHighlighted(e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 shrink-0"
              />
              <div>
                <span className="text-xs sm:text-sm font-black text-emerald-950 flex items-center gap-1.5">
                  <Globe2 className="w-4 h-4 text-emerald-600" />
                  <span>{isRTL ? "عرض هذا الإنجاز في الصفحة الرئيسية" : "Show on public homepage"}</span>
                </span>
                <p className="text-[11px] text-emerald-900/80 mt-0.5 font-medium">
                  {isRTL
                    ? "يظهر للزوار الاسم والمشروع وأثر EduHub والصور فقط (بدون الإيميل أو رقم الجوال)."
                    : "Shows student name, project, EduHub impact, and photos only (no email or phone)."}
                </p>
              </div>
            </label>

            {isHighlighted && (
              <div className="shrink-0 flex items-center gap-2 bg-white px-3 py-2 rounded-xl border border-emerald-200">
                <span className="text-xs font-bold text-slate-700 whitespace-nowrap">
                  {isRTL ? "الترتيب:" : "Rank:"}
                </span>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={featuredOrder}
                  onChange={(e) => setFeaturedOrder(e.target.value)}
                  className="w-16 px-2 py-1 text-center text-sm font-mono font-black rounded-lg border border-slate-200 text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                />
              </div>
            )}
          </div>

          {/* Public Student Display Name (AR & EN) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                {isRTL ? "الاسم الظاهر للزوار (عربي)" : "Public Name (Arabic)"}
              </label>
              <input
                type="text"
                dir="rtl"
                value={displayNameAr}
                onChange={(e) => setDisplayNameAr(e.target.value)}
                placeholder={item.member?.name || "اسم الطالب"}
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 font-semibold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1">
                {isRTL ? "الاسم الظاهر للزوار (English)" : "Public Name (English)"}
              </label>
              <input
                type="text"
                dir="ltr"
                value={displayNameEn}
                onChange={(e) => setDisplayNameEn(e.target.value)}
                placeholder="e.g. Ahmad K."
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 font-semibold text-slate-900"
              />
            </div>
          </div>

          {/* Bilingual Section (English translations with Arabic reference) */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center gap-2 text-xs font-black text-slate-900">
              <Languages className="w-4 h-4 text-sky-600" />
              <span>
                {isRTL
                  ? "النسخة الإنجليزية (تظهر عند تحويل الموقع إلى English)"
                  : "English Translation (shown in EN mode)"}
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isRTL ? "عنوان المشروع بالإنجليزية (Title EN)" : "Project Title (EN)"}
              </label>
              <p className="text-[11px] text-slate-500 mb-1 bg-white px-2.5 py-1 rounded-lg border border-slate-100">
                AR: {item.title}
              </p>
              <input
                type="text"
                dir="ltr"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                placeholder="English project title..."
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 font-bold text-slate-900"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isRTL ? "وصف المشروع بالإنجليزية (Description EN)" : "Project Description (EN)"}
              </label>
              {item.description && (
                <p className="text-[11px] text-slate-500 mb-1 bg-white px-2.5 py-1.5 rounded-lg border border-slate-100 line-clamp-3">
                  AR: {item.description}
                </p>
              )}
              <textarea
                rows={3}
                dir="ltr"
                value={descriptionEn}
                onChange={(e) => setDescriptionEn(e.target.value)}
                placeholder="Brief description of what the project is in English..."
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 font-normal text-slate-900 resize-y"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isRTL ? "أثر مساحة EduHub بالإنجليزية (Impact Quote EN)" : "EduHub Impact Quote (EN)"}
              </label>
              {item.eduhub_impact_note && (
                <p className="text-[11px] text-slate-500 mb-1 bg-white px-2.5 py-1.5 rounded-lg border border-slate-100 line-clamp-2">
                  AR: {item.eduhub_impact_note}
                </p>
              )}
              <textarea
                rows={2}
                dir="ltr"
                value={impactEn}
                onChange={(e) => setImpactEn(e.target.value)}
                placeholder="How EduHub helped achieve this milestone..."
                className="w-full px-3.5 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500 font-normal text-slate-900 resize-y"
              />
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              {isRTL ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-bold shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRTL ? "جارٍ الحفظ..." : "Saving..."}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {isHighlighted
                      ? isRTL
                        ? "حفظ ونشر بالرئيسية"
                        : "Save & Publish"
                      : isRTL
                      ? "حفظ (إخفاء من الرئيسية)"
                      : "Save (Remove from Home)"}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
