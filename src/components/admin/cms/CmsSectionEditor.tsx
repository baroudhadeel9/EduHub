"use client";

import React, { useState, useEffect } from "react";
import {
  CMS_SECTION_META,
  CmsSectionKey,
  CmsSectionRecord,
  buildInitialDraftForSection,
} from "@/services/cms";
import { translations } from "@/locales";
import CmsMediaPickerModal from "./CmsMediaPickerModal";
import {
  Save,
  Send,
  RotateCcw,
  Eye,
  Plus,
  Trash2,
  Image as ImageIcon,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

interface CmsSectionEditorProps {
  section: CmsSectionRecord;
  isRTL: boolean;
  onSaveDraft: (key: CmsSectionKey, ar: Record<string, unknown>, en: Record<string, unknown>) => Promise<void>;
  onPublish: (key: CmsSectionKey, ar: Record<string, unknown>, en: Record<string, unknown>) => Promise<void>;
  onDiscardDraft: (key: CmsSectionKey) => Promise<void>;
}

export default function CmsSectionEditor({
  section,
  isRTL,
  onSaveDraft,
  onPublish,
  onDiscardDraft,
}: CmsSectionEditorProps) {
  const key = section.section_key;
  const meta = CMS_SECTION_META[key];
  const [editLang, setEditLang] = useState<"ar" | "en">(isRTL ? "ar" : "en");
  const [draftAr, setDraftAr] = useState<Record<string, unknown>>({});
  const [draftEn, setDraftEn] = useState<Record<string, unknown>>({});
  const [busyAction, setBusyAction] = useState<"save" | "publish" | "discard" | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [mediaTarget, setMediaTarget] = useState<{
    filter?: "image" | "video";
    apply: (url: string) => void;
  } | null>(null);

  useEffect(() => {
    const baseAr = buildInitialDraftForSection(translations.ar, key);
    const baseEn = buildInitialDraftForSection(translations.en, key);
    setDraftAr({
      ...baseAr,
      ...(section.draft_content_ar ?? section.published_content_ar ?? {}),
    });
    setDraftEn({
      ...baseEn,
      ...(section.draft_content_en ?? section.published_content_en ?? {}),
    });
    setStatusMsg(null);
  }, [section, key]);

  const activeData = editLang === "ar" ? draftAr : draftEn;
  const updateField = (field: string, value: unknown) => {
    const setter = editLang === "ar" ? setDraftAr : setDraftEn;
    setter((prev) => ({ ...prev, [field]: value }));
  };

  const updateNestedField = (parent: string, child: string, value: unknown) => {
    const setter = editLang === "ar" ? setDraftAr : setDraftEn;
    setter((prev) => ({
      ...prev,
      [parent]: {
        ...((prev[parent] as Record<string, unknown>) || {}),
        [child]: value,
      },
    }));
  };

  const handleSave = async () => {
    setBusyAction("save");
    setStatusMsg(null);
    try {
      await onSaveDraft(key, draftAr, draftEn);
      setStatusMsg({
        type: "ok",
        text: isRTL
          ? "تم حفظ المسودة بنجاح. يمكنك معاينتها قبل النشر."
          : "Draft saved safely. Preview it before publishing.",
      });
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Error" });
    } finally {
      setBusyAction(null);
    }
  };

  const handlePublish = async () => {
    const ok = window.confirm(
      isRTL
        ? "هل تريد نشر تعديلات هذا القسم على الموقع العام فوراً؟"
        : "Publish these section changes live to the public website now?"
    );
    if (!ok) return;

    setBusyAction("publish");
    setStatusMsg(null);
    try {
      await onPublish(key, draftAr, draftEn);
      setStatusMsg({
        type: "ok",
        text: isRTL
          ? "تم نشر التعديلات على الموقع العام بنجاح!"
          : "Published live to the public website!",
      });
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Error" });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDiscard = async () => {
    const ok = window.confirm(
      isRTL
        ? "سيتم التراجع عن المسودة والعودة لآخر نسخة منشورة. متأكد؟"
        : "Discard unpublished draft and revert to published content?"
    );
    if (!ok) return;

    setBusyAction("discard");
    setStatusMsg(null);
    try {
      await onDiscardDraft(key);
      setStatusMsg({
        type: "ok",
        text: isRTL ? "تمت استعادة النسخة المنشورة." : "Reverted to published content.",
      });
    } catch (err) {
      setStatusMsg({ type: "err", text: err instanceof Error ? err.message : "Error" });
    } finally {
      setBusyAction(null);
    }
  };

  const renderInput = (label: string, field: string, multiline = false, placeholder = "") => (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-700">{label}</label>
      {multiline ? (
        <textarea
          rows={3}
          value={String(activeData[field] ?? "")}
          onChange={(e) => updateField(field, e.target.value)}
          placeholder={placeholder}
          dir={editLang === "ar" ? "rtl" : "ltr"}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      ) : (
        <input
          type="text"
          value={String(activeData[field] ?? "")}
          onChange={(e) => updateField(field, e.target.value)}
          placeholder={placeholder}
          dir={editLang === "ar" ? "rtl" : "ltr"}
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      )}
    </div>
  );

  const renderMediaField = (label: string, field: string, filter?: "image" | "video") => (
    <div className="space-y-1.5">
      <label className="block text-xs font-bold text-slate-700">{label}</label>
      <div className="flex items-center gap-2">
        <input
          type="text"
          dir="ltr"
          value={String(activeData[field] ?? "")}
          onChange={(e) => updateField(field, e.target.value)}
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
        <button
          type="button"
          onClick={() =>
            setMediaTarget({
              filter,
              apply: (url) => updateField(field, url),
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer shrink-0"
        >
          <ImageIcon className="w-4 h-4 text-emerald-600" />
          <span>{isRTL ? "اختر / ارفع" : "Pick / Upload"}</span>
        </button>
      </div>
    </div>
  );

  const renderSectionFields = () => {
    switch (key) {
      case "navbar":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "الرئيسية" : "Home Link", "home")}
              {renderInput(editLang === "ar" ? "الأثر والعمليات" : "Impact Link", "impact")}
              {renderInput(editLang === "ar" ? "الشفافية" : "Transparency Link", "transparency")}
              {renderInput(editLang === "ar" ? "احجز مقعدك" : "Book Seat Link", "bookSeat")}
              {renderInput(editLang === "ar" ? "القصص" : "Stories Link", "stories")}
              {renderInput(editLang === "ar" ? "الأسئلة" : "FAQ Link", "faq")}
              {renderInput(editLang === "ar" ? "زر دخول الأعضاء" : "Login CTA", "login")}
              {renderInput(editLang === "ar" ? "زر التبرع" : "Donate CTA", "donateNow")}
            </div>
            {renderMediaField(editLang === "ar" ? "شعار الهيدر (Logo)" : "Navbar Logo URL", "logoUrl", "image")}
          </div>
        );

      case "hero": {
        const hl = (activeData.highlights as Record<string, string>) || {};
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "الشارة العلوية الترحيبية" : "Hero Mission Badge", "missionBadge")}
              {renderInput(editLang === "ar" ? "العنوان الجزء الأول" : "Title Part 1", "titlePart1")}
              {renderInput(editLang === "ar" ? "الجزء المميّز من العنوان" : "Title Highlight", "titleHighlight")}
              {renderInput(editLang === "ar" ? "شارة الثقة" : "Trust Badge", "trustBadge")}
              {renderInput(editLang === "ar" ? "زر التبرع الأساسي" : "Primary Donate CTA", "sponsorStudentCta")}
              {renderInput(editLang === "ar" ? "زر الحجز" : "Book Seat CTA", "bookSeatFreeCta")}
            </div>
            {renderInput(editLang === "ar" ? "الوصف التعريفي" : "Hero Description", "description", true)}
            {renderMediaField(editLang === "ar" ? "فيديو الافتتاح (MP4 / WebM)" : "Opening Video URL", "videoSrc", "video")}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
              {(["solarPower", "satelliteInternet", "quietAcEnv", "mentorship"] as const).map((hk) => (
                <div key={hk} className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500">{hk}</label>
                  <input
                    type="text"
                    value={String(hl[hk] ?? "")}
                    onChange={(e) => updateNestedField("highlights", hk, e.target.value)}
                    dir={editLang === "ar" ? "rtl" : "ltr"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "dashboard":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "عنوان القسم" : "Section Title", "title")}
              {renderInput(editLang === "ar" ? "عنوان بطاقة الطاقة" : "Power Card Title", "powerTitle")}
              {renderInput(editLang === "ar" ? "قيمة الطاقة المخصصة (اختياري)" : "Custom Power Value (optional)", "powerCustomValue")}
              {renderInput(editLang === "ar" ? "عنوان بطاقة الإنترنت" : "Internet Card Title", "internetTitle")}
              {renderInput(editLang === "ar" ? "سرعة الإنترنت المخصصة (رقم)" : "Internet Mbps Override", "internetSpeedOverride")}
              {renderInput(editLang === "ar" ? "عنوان بطاقة المقاعد" : "Seats Card Title", "seatsTitle")}
              {renderInput(editLang === "ar" ? "عدد المقاعد المخصص (رقم)" : "Seats Count Override", "seatsOverride")}
              {renderInput(editLang === "ar" ? "عنوان بطاقة المستفيدين" : "Beneficiaries Title", "beneficiariesTitle")}
              {renderInput(editLang === "ar" ? "عدد المستفيدين المخصص (رقم)" : "Beneficiaries Override", "beneficiariesOverride")}
            </div>
          </div>
        );

      case "pillars": {
        const cards = (activeData.cards as Array<Record<string, string>>) || [];
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "الشارة" : "Badge", "badge")}
              {renderInput(editLang === "ar" ? "العنوان" : "Title", "title")}
            </div>
            {renderInput(editLang === "ar" ? "العنوان الفرعي" : "Subtitle", "subtitle", true)}
            <div className="space-y-3">
              {cards.map((card, idx) => (
                <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={card.title ?? ""}
                      onChange={(e) => {
                        const next = [...cards];
                        next[idx] = { ...card, title: e.target.value };
                        updateField("cards", next);
                      }}
                      placeholder="Card title"
                      dir={editLang === "ar" ? "rtl" : "ltr"}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={card.tag ?? ""}
                      onChange={(e) => {
                        const next = [...cards];
                        next[idx] = { ...card, tag: e.target.value };
                        updateField("cards", next);
                      }}
                      placeholder="Tag"
                      dir={editLang === "ar" ? "rtl" : "ltr"}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={card.description ?? ""}
                    onChange={(e) => {
                      const next = [...cards];
                      next[idx] = { ...card, description: e.target.value };
                      updateField("cards", next);
                    }}
                    dir={editLang === "ar" ? "rtl" : "ltr"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "transparency": {
        const items = (activeData.items as Array<Record<string, unknown>>) || [];
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "الشارة" : "Badge", "badge")}
              {renderInput(editLang === "ar" ? "العنوان" : "Title", "title")}
              {renderInput(editLang === "ar" ? "الميزانية الشهرية ($)" : "Monthly Budget ($)", "monthlyBudgetTotal")}
              {renderInput(editLang === "ar" ? "تكلفة الطالب شهرياً ($)" : "Cost Per Student ($)", "studentCostPerMonth")}
            </div>
            {renderInput(editLang === "ar" ? "رابط التبرع (Zeffy / External URL)" : "Donation Destination URL", "donationUrl")}
            {renderInput(editLang === "ar" ? "الوصف" : "Subtitle", "subtitle", true)}

            {items.length > 0 && (
              <div className="space-y-2.5 pt-2 border-t border-slate-100">
                <span className="text-xs font-black text-slate-700 block">
                  {isRTL ? `بنود الميزانية (${items.length})` : `Budget Line Items (${items.length})`}
                </span>
                {items.map((item, idx) => (
                  <div key={String(item.id || idx)} className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        value={String(item.title ?? "")}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, title: e.target.value };
                          updateField("items", next);
                        }}
                        placeholder={editLang === "ar" ? "اسم البند" : "Title"}
                        dir={editLang === "ar" ? "rtl" : "ltr"}
                        className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                      />
                      <input
                        type="number"
                        value={String(item.amount ?? 0)}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, amount: Number(e.target.value) || 0 };
                          updateField("items", next);
                        }}
                        placeholder="Amount ($)"
                        dir="ltr"
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                      />
                      <input
                        type="number"
                        value={String(item.percentage ?? 0)}
                        onChange={(e) => {
                          const next = [...items];
                          next[idx] = { ...item, percentage: Number(e.target.value) || 0 };
                          updateField("items", next);
                        }}
                        placeholder="%"
                        dir="ltr"
                        className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                      />
                    </div>
                    <input
                      type="text"
                      value={String(item.tagline ?? item.desc ?? "")}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...item, tagline: e.target.value };
                        updateField("items", next);
                      }}
                      placeholder={editLang === "ar" ? "الوصف" : "Description"}
                      dir={editLang === "ar" ? "rtl" : "ltr"}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }

      case "booking":
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "الشارة" : "Badge", "badge")}
              {renderInput(editLang === "ar" ? "العنوان" : "Title", "title")}
            </div>
            {renderInput(editLang === "ar" ? "الوصف" : "Subtitle", "subtitle", true)}
          </div>
        );

      case "events":
        return (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {renderInput(editLang === "ar" ? "الشارة" : "Badge", "badge")}
            {renderInput(editLang === "ar" ? "العنوان" : "Title", "title")}
            {renderInput(editLang === "ar" ? "نص عرض الكل" : "View All Label", "viewAll")}
          </div>
        );

      case "stories": {
        const items = (activeData.items as Array<Record<string, string>>) || [];
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "الشارة" : "Badge", "badge")}
              {renderInput(editLang === "ar" ? "العنوان" : "Title", "title")}
            </div>
            {renderInput(editLang === "ar" ? "الوصف" : "Subtitle", "subtitle")}
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-black text-slate-700">
                {isRTL ? `القصص (${items.length})` : `Stories (${items.length})`}
              </span>
              <button
                type="button"
                onClick={() =>
                  updateField("items", [
                    ...items,
                    { name: "", role: "", quote: "", avatar: "/images/hero-main.jpg" },
                  ])
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold cursor-pointer hover:bg-emerald-100"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isRTL ? "إضافة قصة" : "Add Story"}</span>
              </button>
            </div>
            <div className="space-y-3">
              {items.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-500">#{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          "items",
                          items.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-rose-600 hover:bg-rose-50 p-1 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={item.name ?? ""}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...item, name: e.target.value };
                        updateField("items", next);
                      }}
                      placeholder={editLang === "ar" ? "الاسم" : "Name"}
                      dir={editLang === "ar" ? "rtl" : "ltr"}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                    />
                    <input
                      type="text"
                      value={item.role ?? ""}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...item, role: e.target.value };
                        updateField("items", next);
                      }}
                      placeholder={editLang === "ar" ? "التخصص / الدور" : "Role"}
                      dir={editLang === "ar" ? "rtl" : "ltr"}
                      className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={item.quote ?? ""}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, quote: e.target.value };
                      updateField("items", next);
                    }}
                    placeholder={editLang === "ar" ? "الاقتباس" : "Quote"}
                    dir={editLang === "ar" ? "rtl" : "ltr"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      dir="ltr"
                      value={item.avatar ?? ""}
                      onChange={(e) => {
                        const next = [...items];
                        next[idx] = { ...item, avatar: e.target.value };
                        updateField("items", next);
                      }}
                      placeholder="/images/..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setMediaTarget({
                          filter: "image",
                          apply: (url) => {
                            const next = [...items];
                            next[idx] = { ...item, avatar: url };
                            updateField("items", next);
                          },
                        })
                      }
                      className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold cursor-pointer hover:bg-slate-100"
                    >
                      {isRTL ? "صورة" : "Image"}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "faq": {
        const items = (activeData.items as Array<Record<string, string>>) || [];
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "الشارة" : "Badge", "badge")}
              {renderInput(editLang === "ar" ? "العنوان" : "Title", "title")}
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-black text-slate-700">
                {isRTL ? `الأسئلة (${items.length})` : `Questions (${items.length})`}
              </span>
              <button
                type="button"
                onClick={() => updateField("items", [...items, { question: "", answer: "" }])}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-bold cursor-pointer hover:bg-emerald-100"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{isRTL ? "إضافة سؤال" : "Add FAQ"}</span>
              </button>
            </div>
            <div className="space-y-3">
              {items.map((item, idx) => (
                <div key={idx} className="p-4 rounded-2xl border border-slate-200 bg-slate-50/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500">Q{idx + 1}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          "items",
                          items.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-rose-600 hover:bg-rose-50 p-1 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={item.question ?? ""}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, question: e.target.value };
                      updateField("items", next);
                    }}
                    placeholder={editLang === "ar" ? "السؤال" : "Question"}
                    dir={editLang === "ar" ? "rtl" : "ltr"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold"
                  />
                  <textarea
                    rows={2}
                    value={item.answer ?? ""}
                    onChange={(e) => {
                      const next = [...items];
                      next[idx] = { ...item, answer: e.target.value };
                      updateField("items", next);
                    }}
                    placeholder={editLang === "ar" ? "الإجابة" : "Answer"}
                    dir={editLang === "ar" ? "rtl" : "ltr"}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                  />
                </div>
              ))}
            </div>
          </div>
        );
      }

      case "cta":
        return (
          <div className="space-y-4">
            {renderInput(editLang === "ar" ? "العنوان" : "Title", "title")}
            {renderInput(editLang === "ar" ? "الوصف" : "Subtitle", "subtitle", true)}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "زر الحجز" : "Book Button", "bookBtn")}
              {renderInput(editLang === "ar" ? "زر التبرع" : "Donate Button", "donateBtn")}
            </div>
          </div>
        );

      case "contact":
        return (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {renderInput(editLang === "ar" ? "البريد الإلكتروني" : "Email", "email")}
            {renderInput(editLang === "ar" ? "رابط Instagram" : "Instagram URL", "instagramUrl")}
            {renderInput(editLang === "ar" ? "رابط LinkedIn" : "LinkedIn URL", "linkedinUrl")}
            {renderInput(editLang === "ar" ? "رابط Facebook" : "Facebook URL", "facebookUrl")}
            {renderInput(editLang === "ar" ? "العنوان الفعلي" : "Location", "locationVal")}
            {renderInput(editLang === "ar" ? "ساعات العمل" : "Working Hours", "hoursVal")}
          </div>
        );

      case "footer":
        return (
          <div className="space-y-4">
            {renderInput(editLang === "ar" ? "نبذة الفوتر" : "Footer About Description", "aboutDesc", true)}
            {renderMediaField(editLang === "ar" ? "شعار الفوتر (Footer Logo)" : "Footer Logo URL", "logoUrl", "image")}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {renderInput(editLang === "ar" ? "شارة غير ربحية" : "Non-Profit Badge", "nonProfitBadge")}
              {renderInput(editLang === "ar" ? "زر التبرع الشهري" : "Monthly Donate Label", "donateMonthly")}
              {renderInput(editLang === "ar" ? "عنوان الروابط السريعة" : "Quick Links Title", "quickLinksTitle")}
              {renderInput(editLang === "ar" ? "عنوان التواصل" : "Contact Title", "contactTitle")}
              {renderInput(editLang === "ar" ? "حقوق النشر" : "Copyright Text", "rights")}
              {renderInput(editLang === "ar" ? "الشعار الختامي" : "Footer Motto", "motto")}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
      {/* Editor Header */}
      <div className="px-6 py-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-black text-brand-navy">
              {isRTL ? meta.titleAr : meta.titleEn}
            </h2>
            {section.has_unpublished_changes && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                {isRTL ? "مسودة غير منشورة" : "Unpublished Draft"}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            {isRTL ? meta.descAr : meta.descEn}
          </p>
        </div>

        {/* Language Toggle (Independent AR / EN Editing) */}
        <div className="inline-flex p-1 rounded-xl bg-slate-100 border border-slate-200 self-start">
          <button
            type="button"
            onClick={() => setEditLang("ar")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              editLang === "ar" ? "bg-white text-emerald-800 shadow-xs" : "text-slate-600"
            }`}
          >
            العربية (AR)
          </button>
          <button
            type="button"
            onClick={() => setEditLang("en")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-all ${
              editLang === "en" ? "bg-white text-emerald-800 shadow-xs" : "text-slate-600"
            }`}
          >
            English (EN)
          </button>
        </div>
      </div>

      {/* Form Fields */}
      <div className="p-6">{renderSectionFields()}</div>

      {/* Status Alert */}
      {statusMsg && (
        <div className="px-6 pb-4">
          <div
            className={`flex items-center gap-2 px-4 py-3 rounded-2xl text-xs font-bold border ${
              statusMsg.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {statusMsg.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{statusMsg.text}</span>
          </div>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="px-6 py-4 bg-slate-50/70 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={busyAction !== null}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-hover text-white text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {busyAction === "save" ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            <span>{isRTL ? "حفظ كمسودة" : "Save Draft"}</span>
          </button>

          <a
            href="/admin/cms/preview"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold"
          >
            <Eye className="w-4 h-4 text-sky-600" />
            <span>{isRTL ? "معاينة المسودة" : "Live Preview"}</span>
          </a>

          {section.has_unpublished_changes && (
            <button
              type="button"
              onClick={handleDiscard}
              disabled={busyAction !== null}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-700 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isRTL ? "تجاهل المسودة" : "Discard Draft"}</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handlePublish}
          disabled={busyAction !== null}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm cursor-pointer disabled:opacity-50"
        >
          {busyAction === "publish" ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Send className="w-4 h-4" />
          )}
          <span>{isRTL ? "نشر على الموقع الآن" : "Publish Live"}</span>
        </button>
      </div>

      <CmsMediaPickerModal
        isOpen={Boolean(mediaTarget)}
        isRTL={isRTL}
        sectionKey={key}
        filterType={mediaTarget?.filter}
        onClose={() => setMediaTarget(null)}
        onSelect={(url) => {
          mediaTarget?.apply(url);
          setMediaTarget(null);
        }}
      />
    </div>
  );
}
