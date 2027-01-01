"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useLanguage } from "@/context/LanguageContext";
import {
  FeaturedAchievementItem,
  getPublicFeaturedAchievementsApi,
} from "@/services/achievements";
import { sanitizeExternalUrl } from "@/utils/url";
import {
  Trophy,
  Sparkles,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MoveLeft,
  MoveRight,
  Layers,
  Quote,
  User,
  Eye,
  X,
} from "lucide-react";

export default function FeaturedAchievementsSection() {
  const { locale, dir } = useLanguage();
  const isRTL = dir === "rtl" || locale === "ar";

  const sliderRef = useRef<HTMLDivElement>(null);
  const lastFetchAtRef = useRef<number>(0);
  const isPointerDownRef = useRef(false);
  const mouseStartXRef = useRef(0);
  const mouseScrollLeftRef = useRef(0);

  const [items, setItems] = useState<FeaturedAchievementItem[]>([]);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const [viewingItem, setViewingItem] = useState<FeaturedAchievementItem | null>(null);
  const [viewingImgIdx, setViewingImgIdx] = useState(0);

  const fetchFeatured = useCallback((force = false) => {
    const now = Date.now();
    if (!force && lastFetchAtRef.current > 0 && now - lastFetchAtRef.current < 60_000) {
      return;
    }
    lastFetchAtRef.current = now;
    getPublicFeaturedAchievementsApi()
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setItems(res.data);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    fetchFeatured(true);

    const handleFocus = () => fetchFeatured(false);
    const handleForce = () => fetchFeatured(true);
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "eduhub_featured_achievements_sync" || e.key === null) {
        fetchFeatured(true);
      }
    };
    window.addEventListener("focus", handleFocus);
    window.addEventListener("eduhub_featured_achievements_updated", handleForce);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("eduhub_featured_achievements_updated", handleForce);
      window.removeEventListener("storage", handleStorage);
    };
  }, [fetchFeatured]);

  const updateSliderState = useCallback(() => {
    const el = sliderRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    const maxScroll = Math.max(0, scrollWidth - clientWidth);
    const absScroll = Math.abs(scrollLeft);
    const overflow = maxScroll > 15;

    setCanScrollPrev(overflow && absScroll > 15);
    setCanScrollNext(overflow && absScroll < maxScroll - 15);

    const firstCard = el.firstElementChild as HTMLElement | null;
    const step = firstCard ? firstCard.offsetWidth + 20 : 340;
    const idx = Math.round(absScroll / step);
    setActiveIndex(Math.min(Math.max(0, items.length - 1), Math.max(0, idx)));
  }, [items.length]);

  useEffect(() => {
    updateSliderState();
    window.addEventListener("resize", updateSliderState);
    return () => window.removeEventListener("resize", updateSliderState);
  }, [updateSliderState, items]);

  // Keyboard controls for public gallery lightbox
  useEffect(() => {
    if (!viewingItem) return;
    const total = viewingItem.images.length;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setViewingItem(null);
        return;
      }
      if (total <= 1) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        e.preventDefault();
        const goNext = isRTL ? e.key === "ArrowLeft" : e.key === "ArrowRight";
        setViewingImgIdx((prev) =>
          goNext
            ? prev < total - 1
              ? prev + 1
              : 0
            : prev > 0
            ? prev - 1
            : total - 1
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewingItem, isRTL]);

  if (items.length === 0) {
    return null;
  }

  const getLocalized = (item: FeaturedAchievementItem) => {
    if (locale === "en") {
      return {
        studentName: item.student_name_en?.trim() || item.student_name,
        title: item.title_en?.trim() || item.title,
        categoryLabel: item.category_label_en || item.category_label,
        description: item.description_en?.trim() || item.description,
        impact: item.eduhub_impact_note_en?.trim() || item.eduhub_impact_note,
        dateBadge: item.date_badge_en || item.date_badge || item.date_achieved,
      };
    }
    return {
      studentName: item.student_name,
      title: item.title,
      categoryLabel: item.category_label,
      description: item.description,
      impact: item.eduhub_impact_note,
      dateBadge: item.date_badge || item.date_achieved,
    };
  };

  const handleScroll = (direction: "prev" | "next") => {
    const el = sliderRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const step = firstCard ? firstCard.offsetWidth + 20 : 340;
    const delta = direction === "next" ? (isRTL ? -step : step) : isRTL ? step : -step;
    el.scrollBy({ left: delta, behavior: "smooth" });
  };

  const scrollToCard = (index: number) => {
    const el = sliderRef.current;
    if (!el) return;
    const firstCard = el.firstElementChild as HTMLElement | null;
    const step = firstCard ? firstCard.offsetWidth + 20 : 340;
    el.scrollTo({ left: isRTL ? -(index * step) : index * step, behavior: "smooth" });
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest("button") || target.closest("a")) return;
    const el = sliderRef.current;
    if (!el) return;
    isPointerDownRef.current = true;
    mouseStartXRef.current = e.pageX - el.offsetLeft;
    mouseScrollLeftRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isPointerDownRef.current || !sliderRef.current) return;
    e.preventDefault();
    const x = e.pageX - sliderRef.current.offsetLeft;
    sliderRef.current.scrollLeft = mouseScrollLeftRef.current - (x - mouseStartXRef.current) * 1.2;
  };

  const handleMouseUpOrLeave = () => {
    isPointerDownRef.current = false;
  };

  const isOneCard = items.length === 1;
  const isTwoCards = items.length === 2;
  const hasAnyExpanded = Object.values(expandedIds).some(Boolean);
  const viewingLoc = viewingItem ? getLocalized(viewingItem) : null;
  const activeModalImage = viewingItem?.images?.[viewingImgIdx] || null;

  return (
    <section
      id="student-achievements"
      dir={dir}
      className="py-12 sm:py-16 lg:py-24 bg-gradient-to-b from-slate-50/70 via-white to-slate-50/60 relative border-t border-slate-200/90 overflow-hidden"
      aria-labelledby="featured-achievements-title"
    >
      {/* Ambient glows */}
      <div className="absolute top-10 start-8 w-72 h-72 bg-amber-100/40 rounded-full blur-3xl pointer-events-none -z-10" />
      <div className="absolute bottom-10 end-8 w-72 h-72 bg-emerald-100/40 rounded-full blur-3xl pointer-events-none -z-10" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Centered Header */}
        <div className="text-center max-w-3xl mx-auto mb-8 sm:mb-12">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200/90 mb-3 shadow-2xs">
            <Trophy className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>{isRTL ? "إنجازات طلابنا" : "Student Achievements"}</span>
          </div>

          <h2
            id="featured-achievements-title"
            className="text-2xl sm:text-4xl lg:text-5xl font-black text-brand-navy tracking-tight leading-snug"
          >
            {isRTL ? "إنجازات وقصص نجاح طلابنا" : "Student Achievements & Success Stories"}
          </h2>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed mt-3 max-w-2xl mx-auto">
            {isRTL
              ? "مشاريع وأعمال حقيقية أنجزها طلابنا ومستقلونا داخل مساحة إديوهب غزة."
              : "Real projects and milestones accomplished by our students and freelancers at EduHub Gaza."}
          </p>
          <div className="w-16 h-1.5 bg-gradient-to-r from-amber-500 via-emerald-500 to-teal-500 rounded-full mx-auto mt-4" />
        </div>

        {/* Navigation Counter & Arrows */}
        {items.length > 1 && (
          <div className={`flex items-center justify-end mb-4 sm:mb-6 max-w-6xl mx-auto ${isTwoCards ? "sm:hidden" : ""}`}>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs font-mono">
                {isRTL ? `${activeIndex + 1} من ${items.length}` : `${activeIndex + 1} of ${items.length}`}
              </span>
              <button
                type="button"
                onClick={() => handleScroll("prev")}
                disabled={!canScrollPrev}
                aria-label={isRTL ? "الإنجاز السابق" : "Previous achievement"}
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 text-slate-700 hover:text-emerald-700 shadow-2xs transition-all flex items-center justify-center cursor-pointer disabled:opacity-30"
              >
                {isRTL ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
              </button>
              <button
                type="button"
                onClick={() => handleScroll("next")}
                disabled={!canScrollNext}
                aria-label={isRTL ? "الإنجاز التالي" : "Next achievement"}
                className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-emerald-600 hover:border-emerald-600 text-slate-700 hover:text-white shadow-2xs transition-all flex items-center justify-center cursor-pointer disabled:opacity-30"
              >
                {isRTL ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
              </button>
            </div>
          </div>
        )}

        {/* Horizontal Carousel */}
        <div
          ref={sliderRef}
          onScroll={updateSliderState}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUpOrLeave}
          onMouseLeave={handleMouseUpOrLeave}
          className={`flex ${hasAnyExpanded ? "items-start" : "items-stretch"} overflow-x-auto overscroll-x-contain scrollbar-none snap-x snap-mandatory pt-1 pb-5 cursor-grab active:cursor-grabbing select-none ${
            isOneCard
              ? "justify-center max-w-xl mx-auto px-2"
              : isTwoCards
              ? "justify-start sm:justify-center gap-5 sm:gap-8 -mx-4 sm:mx-auto px-4 sm:px-2"
              : "justify-start gap-5 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8"
          }`}
          style={{
            scrollPaddingLeft: "1rem",
            scrollPaddingRight: "1rem",
            touchAction: "pan-x pan-y",
            WebkitOverflowScrolling: "touch",
          }}
        >
          {items.map((item) => {
            const loc = getLocalized(item);
            const coverSrc = sanitizeExternalUrl(item.cover_image_url || item.image_url);
            const isLongDesc = loc.description.length > 210;
            const isExpanded = Boolean(expandedIds[item.id]);

            return (
              <article
                key={item.id}
                className={`${
                  isOneCard
                    ? "w-full max-w-[460px]"
                    : isTwoCards
                    ? "w-[90vw] max-w-[430px] sm:w-[390px] md:w-[460px] lg:w-[540px]"
                    : "w-[86vw] max-w-[360px] sm:w-[370px] lg:w-[390px]"
                } shrink-0 snap-center sm:snap-start bg-white rounded-3xl border border-slate-200/90 hover:border-emerald-300 shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden flex flex-col justify-between group`}
              >
                <div>
                  {/* Cover Image */}
                  <div
                    onClick={() => {
                      setViewingImgIdx(0);
                      setViewingItem(item);
                    }}
                    className="relative h-48 sm:h-52 w-full bg-gradient-to-br from-[#0c2340] via-slate-800 to-teal-950 overflow-hidden cursor-pointer"
                  >
                    {coverSrc ? (
                      <>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={coverSrc}
                          alt={loc.title}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 ease-out pointer-events-none"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent pointer-events-none" />
                      </>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-white/80 p-6">
                        <Trophy className="w-10 h-10 text-amber-400 mb-2" />
                        <span className="text-xs font-bold">{loc.categoryLabel}</span>
                      </div>
                    )}

                    {/* Category Badge */}
                    <div className="absolute top-3 start-3 z-10 pointer-events-none">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-white/95 text-slate-900 shadow-xs border border-white/70">
                        {loc.categoryLabel}
                      </span>
                    </div>

                    {/* Photo Count Badge */}
                    {item.images_count > 0 && (
                      <div className="absolute top-3 end-3 z-10 pointer-events-none">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10.5px] font-bold bg-black/65 text-white backdrop-blur-md border border-white/20">
                          <Layers className="w-3 h-3 text-emerald-400" />
                          <span>
                            {isRTL
                              ? `${item.images_count} ${item.images_count === 1 ? "صورة" : "صور"}`
                              : `${item.images_count} ${item.images_count === 1 ? "photo" : "photos"}`}
                          </span>
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="p-4 sm:p-5 space-y-2.5">
                    {/* Student Name + Date */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-900 border border-emerald-200/80 text-xs font-bold max-w-[65%]">
                        <User className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{loc.studentName}</span>
                      </span>

                      {loc.dateBadge && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 shrink-0">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{loc.dateBadge}</span>
                        </span>
                      )}
                    </div>

                    {/* Project Title */}
                    <h3
                      dir="auto"
                      className="text-base sm:text-lg font-black text-brand-navy group-hover:text-emerald-700 transition-colors leading-snug line-clamp-2"
                    >
                      {loc.title}
                    </h3>

                    {/* What the project is */}
                    {loc.description && (
                      <div>
                        <p
                          dir="auto"
                          className={`text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line ${
                            isLongDesc && !isExpanded ? "line-clamp-3" : ""
                          }`}
                        >
                          {loc.description}
                        </p>
                        {isLongDesc && (
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className="mt-1 text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
                          >
                            {isExpanded
                              ? isRTL
                                ? "عرض أقل"
                                : "Show less"
                              : isRTL
                              ? "قراءة المزيد"
                              : "Read more"}
                          </button>
                        )}
                      </div>
                    )}

                    {/* EduHub Impact Quote */}
                    {loc.impact && (
                      <div className="pt-2 border-t border-slate-100">
                        <div className="flex items-center gap-1.5 text-[11px] font-black text-emerald-800 mb-1">
                          <Sparkles className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span>{isRTL ? "أثر مساحة EduHub:" : "EduHub Impact:"}</span>
                        </div>
                        <p
                          dir="auto"
                          className="text-xs text-slate-700 italic leading-relaxed bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-100 line-clamp-3"
                        >
                          &ldquo;{loc.impact}&rdquo;
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Button */}
                <div className="px-4 sm:px-5 py-3 bg-slate-50/80 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setViewingImgIdx(0);
                      setViewingItem(item);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-emerald-600 border border-slate-200 hover:border-emerald-600 text-slate-800 hover:text-white font-bold text-xs shadow-2xs transition-all cursor-pointer active:scale-95"
                  >
                    <Eye className="w-4 h-4" />
                    <span>{isRTL ? "عرض التفاصيل والصور" : "View Details & Photos"}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Bottom Swipe Hint & Dots */}
        {items.length > 1 && (
          <div className={`flex items-center justify-between gap-3 pt-2 max-w-6xl mx-auto ${isTwoCards ? "sm:hidden" : ""}`}>
            <div className="flex items-center gap-1 text-slate-400 text-[11px] sm:text-xs font-medium">
              {isRTL ? (
                <MoveLeft className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              ) : (
                <MoveRight className="w-3.5 h-3.5 text-emerald-600 animate-pulse" />
              )}
              <span>{isRTL ? "اسحب لتصفح إنجازات الطلاب" : "Swipe to explore student achievements"}</span>
            </div>

            <div className="flex items-center gap-1.5">
              {items.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => scrollToCard(i)}
                  aria-label={`Slide ${i + 1}`}
                  className={`h-2 rounded-full transition-all cursor-pointer ${
                    activeIndex === i ? "w-6 bg-emerald-600" : "w-2 bg-slate-200 hover:bg-slate-300"
                  }`}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Read-Only Public Lightbox Modal */}
      {viewingItem && viewingLoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 md:p-6 overflow-y-auto"
          onClick={() => setViewingItem(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            dir={dir}
            className="bg-white rounded-none sm:rounded-3xl max-w-4xl w-full shadow-2xl border-0 sm:border border-slate-200 overflow-hidden flex flex-col h-full sm:h-auto sm:max-h-[92vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold shrink-0">
                  <User className="w-3 h-3" />
                  <span>{viewingLoc.studentName}</span>
                </span>
                <h3 className="text-sm sm:text-base font-black text-brand-navy truncate">
                  {viewingLoc.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setViewingItem(null)}
                aria-label={isRTL ? "إغلاق" : "Close"}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto flex-1">
              {viewingItem.images.length > 0 && activeModalImage && (
                <div className="bg-slate-950 relative select-none">
                  <div className="relative w-full aspect-[4/3] sm:aspect-[16/10] max-h-[320px] sm:max-h-[460px] flex items-center justify-center overflow-hidden bg-black">
                    {sanitizeExternalUrl(activeModalImage.url) && (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={sanitizeExternalUrl(activeModalImage.url)}
                        alt={viewingLoc.title}
                        decoding="async"
                        className="max-h-full max-w-full object-contain"
                      />
                    )}

                    {viewingItem.images.length > 1 && (
                      <>
                        <span className="absolute top-3 end-3 px-2.5 py-0.5 rounded-full bg-black/75 text-white text-xs font-mono font-bold">
                          {viewingImgIdx + 1} / {viewingItem.images.length}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setViewingImgIdx((prev) =>
                              prev > 0 ? prev - 1 : viewingItem.images.length - 1
                            )
                          }
                          aria-label={isRTL ? "الصورة السابقة" : "Previous photo"}
                          className="absolute start-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-black/65 hover:bg-black/90 text-white flex items-center justify-center cursor-pointer"
                        >
                          {isRTL ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setViewingImgIdx((prev) =>
                              prev < viewingItem.images.length - 1 ? prev + 1 : 0
                            )
                          }
                          aria-label={isRTL ? "الصورة التالية" : "Next photo"}
                          className="absolute end-2.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-black/65 hover:bg-black/90 text-white flex items-center justify-center cursor-pointer"
                        >
                          {isRTL ? <ChevronLeft className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
                        </button>
                      </>
                    )}
                  </div>

                  {viewingItem.images.length > 1 && (
                    <div className="p-2.5 bg-slate-900 flex items-center justify-start sm:justify-center gap-2 overflow-x-auto scrollbar-none">
                      {viewingItem.images.map((img, idx) => (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => setViewingImgIdx(idx)}
                          className={`w-14 h-10 rounded-lg overflow-hidden border-2 shrink-0 cursor-pointer ${
                            viewingImgIdx === idx
                              ? "border-emerald-400 scale-105"
                              : "border-slate-700 opacity-60 hover:opacity-100"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={sanitizeExternalUrl(img.url) || ""}
                            alt=""
                            className="w-full h-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="p-5 sm:p-7 space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-bold">
                    {viewingLoc.categoryLabel}
                  </span>
                  {viewingLoc.dateBadge && (
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      <span>{viewingLoc.dateBadge}</span>
                    </span>
                  )}
                </div>

                <h4 dir="auto" className="text-xl sm:text-2xl font-black text-brand-navy">
                  {viewingLoc.title}
                </h4>

                {viewingLoc.description && (
                  <p
                    dir="auto"
                    className="text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-slate-50 p-4 rounded-2xl border border-slate-200/80"
                  >
                    {viewingLoc.description}
                  </p>
                )}

                {viewingLoc.impact && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-teal-50/60 border border-emerald-200 space-y-2">
                    <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-emerald-950">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      <span>{isRTL ? "أثر مساحة EduHub في هذا الإنجاز" : "How EduHub Made It Possible"}</span>
                    </div>
                    <div className="flex items-start gap-2.5 bg-white/95 p-3.5 rounded-xl border border-emerald-100">
                      <Quote className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <p dir="auto" className="text-xs sm:text-sm text-slate-700 italic leading-relaxed whitespace-pre-line">
                        &ldquo;{viewingLoc.impact}&rdquo;
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setViewingItem(null)}
                className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold cursor-pointer"
              >
                {isRTL ? "إغلاق" : "Close"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
