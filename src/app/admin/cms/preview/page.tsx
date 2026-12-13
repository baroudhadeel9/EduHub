"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import AdminAuthGuard from "@/components/admin/AdminAuthGuard";
import HomePageClient from "@/components/HomePageClient";
import { useLanguage } from "@/context/LanguageContext";
import { CmsLandingPayload, getAdminCmsPreviewApi } from "@/services/cms";
import { ArrowLeft, Eye, Loader2 } from "lucide-react";

export default function AdminCmsPreviewPage() {
  const { locale, setLocale } = useLanguage();
  const [previewData, setPreviewData] = useState<CmsLandingPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getAdminCmsPreviewApi()
      .then((data) => {
        if (active) setPreviewData(data);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Preview failed.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const isRTL = locale === "ar";

  return (
    <AdminAuthGuard>
      <div className="min-h-screen flex flex-col">
        {/* Top Admin Preview Banner */}
        <div className="bg-amber-500 text-slate-950 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-50 shadow-md">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black">
            <Eye className="w-4 h-4 shrink-0" />
            <span>
              {isRTL
                ? "وضع معاينة المسودة الحية — التغييرات غير المنشورة لا تظهر للزوار"
                : "Live Draft Preview Mode — Unpublished edits are hidden from public visitors"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLocale(locale === "ar" ? "en" : "ar")}
              className="px-3 py-1 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              {locale === "ar" ? "English" : "العربية"}
            </button>
            <Link
              href="/admin/cms"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white text-slate-900 text-xs font-bold"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{isRTL ? "العودة للمحرر" : "Back to Editor"}</span>
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center py-24 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
        ) : error ? (
          <div className="flex-1 flex items-center justify-center p-6">
            <div className="p-6 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-bold">
              {error}
            </div>
          </div>
        ) : (
          <HomePageClient previewCmsPayload={previewData} />
        )}
      </div>
    </AdminAuthGuard>
  );
}
