"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  CmsMediaItem,
  deleteAdminCmsMediaApi,
  getAdminCmsMediaApi,
  uploadAdminCmsMediaApi,
} from "@/services/cms";
import {
  X,
  Upload,
  Image as ImageIcon,
  Film,
  Trash2,
  Check,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface CmsMediaPickerModalProps {
  isOpen: boolean;
  isRTL: boolean;
  sectionKey?: string;
  filterType?: "image" | "video";
  onClose: () => void;
  onSelect?: (url: string, item: CmsMediaItem) => void;
}

export default function CmsMediaPickerModal({
  isOpen,
  isRTL,
  sectionKey,
  filterType,
  onClose,
  onSelect,
}: CmsMediaPickerModalProps) {
  const [items, setItems] = useState<CmsMediaItem[]>([]);
  const [activeFilter, setActiveFilter] = useState<"all" | "image" | "video">(
    filterType ?? "all"
  );
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [altAr, setAltAr] = useState("");
  const [altEn, setAltEn] = useState("");

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getAdminCmsMediaApi(
        activeFilter === "all" ? undefined : activeFilter
      );
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load media.");
    } finally {
      setLoading(false);
    }
  }, [activeFilter]);

  useEffect(() => {
    if (isOpen) {
      setActiveFilter(filterType ?? "all");
    }
  }, [isOpen, filterType]);

  useEffect(() => {
    if (isOpen) {
      void loadMedia();
    }
  }, [isOpen, loadMedia]);

  if (!isOpen) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
      "video/mp4",
      "video/webm",
    ];
    if (!allowedTypes.includes(file.type)) {
      setError(
        isRTL
          ? "صيغة الملف غير مدعومة. الصيغ المسموحة: JPG, PNG, WebP, GIF, MP4, WebM."
          : "Unsupported file format. Allowed: JPG, PNG, WebP, GIF, MP4, WebM."
      );
      return;
    }
    if (file.size > 50 * 1024 * 1024) {
      setError(
        isRTL
          ? "حجم الملف يتجاوز 50 ميجابايت."
          : "File size exceeds 50MB limit."
      );
      return;
    }

    setUploading(true);
    setError("");
    try {
      const uploaded = await uploadAdminCmsMediaApi(file, {
        section_key: sectionKey,
        alt_ar: altAr.trim() || undefined,
        alt_en: altEn.trim() || undefined,
      });
      setItems((prev) => [uploaded, ...prev]);
      setAltAr("");
      setAltEn("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      isRTL
        ? "هل أنت متأكد من حذف هذا الملف نهائياً؟"
        : "Are you sure you want to permanently delete this media file?"
    );
    if (!confirmed) return;

    setDeletingId(id);
    setError("");
    try {
      await deleteAdminCmsMediaApi(id);
      setItems((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Delete failed.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div>
            <h3 className="text-lg font-black text-brand-navy">
              {isRTL ? "مكتبة الوسائط والملفات" : "CMS Media Library"}
            </h3>
            <p className="text-xs text-slate-500">
              {isRTL
                ? "رفع وإدارة الصور والفيديوهات (حتى 50 ميجابايت)"
                : "Upload and manage images & videos (max 50MB)"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Upload Strip */}
        <div className="p-4 sm:px-6 bg-slate-50/70 border-b border-slate-100 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={altAr}
              onChange={(e) => setAltAr(e.target.value)}
              placeholder={isRTL ? "وصف بديل بالعربية (اختياري)" : "Arabic alt text (optional)"}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <input
              type="text"
              value={altEn}
              onChange={(e) => setAltEn(e.target.value)}
              placeholder={isRTL ? "وصف بديل بالإنجليزية (اختياري)" : "English alt text (optional)"}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <label className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors">
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>
                {uploading
                  ? isRTL
                    ? "جاري الرفع..."
                    : "Uploading..."
                  : isRTL
                  ? "رفع صورة أو فيديو"
                  : "Upload Image / Video"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,video/mp4,video/webm"
                onChange={handleUpload}
                disabled={uploading}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex items-center gap-2">
            {(["all", "image", "video"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveFilter(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                  activeFilter === tab
                    ? "bg-brand-navy text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab === "all"
                  ? isRTL
                    ? "الكل"
                    : "All"
                  : tab === "image"
                  ? isRTL
                    ? "صور"
                    : "Images"
                  : isRTL
                  ? "فيديو"
                  : "Videos"}
              </button>
            ))}
          </div>

          {error && (
            <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Grid */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="py-16 flex items-center justify-center text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              {isRTL ? "لا توجد ملفات مرفوعة بعد." : "No uploaded media files yet."}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="border border-slate-200 rounded-2xl overflow-hidden bg-white flex flex-col"
                >
                  <div className="h-36 bg-slate-100 flex items-center justify-center relative overflow-hidden">
                    {item.media_type === "video" ? (
                      <video
                        src={item.url}
                        controls
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.url}
                        alt={item.alt_ar || item.original_name}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span className="absolute top-2 start-2 px-2 py-0.5 rounded-md bg-slate-900/75 text-white text-[10px] font-bold flex items-center gap-1">
                      {item.media_type === "video" ? (
                        <Film className="w-3 h-3" />
                      ) : (
                        <ImageIcon className="w-3 h-3" />
                      )}
                      {item.media_type}
                    </span>
                  </div>
                  <div className="p-3 flex-1 flex flex-col justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-800 truncate" title={item.original_name}>
                        {item.original_name}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {(item.size_bytes / 1024).toFixed(0)} KB
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {onSelect && (
                        <button
                          type="button"
                          onClick={() => onSelect(item.url, item)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>{isRTL ? "اختيار" : "Select"}</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        disabled={deletingId === item.id}
                        className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                        title={isRTL ? "حذف" : "Delete"}
                      >
                        {deletingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Trash2 className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
