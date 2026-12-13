"use client";

import React, { useState } from "react";
import { useLanguage } from "@/context/LanguageContext";
import {
  X,
  Clock,
  Plus,
  Minus,
  SlidersHorizontal,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowRight,
  RotateCcw,
} from "lucide-react";
import {
  updateMemberQuotaApi,
  UpdateMemberQuotaResponse,
  WeeklyBreakdownItem,
} from "@/services/applications";

export interface AdjustMemberHoursModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedData?: UpdateMemberQuotaResponse["data"]) => void;
  memberId: string | number;
  memberName: string;
  memberType?: "student" | "freelancer";
  currentLimit: number;
  currentUsed: number;
  weeklyBreakdown?: WeeklyBreakdownItem[];
  currentWeek?: number;
  initialWeek?: "all" | number;
  isRTL: boolean;
}

export default function AdjustMemberHoursModal(props: AdjustMemberHoursModalProps) {
  if (!props.isOpen) return null;
  const resetKey = `${props.memberId}-${props.initialWeek ?? "all"}-${props.currentLimit}-${props.currentUsed}`;
  return <AdjustMemberHoursModalContent key={resetKey} {...props} />;
}

function AdjustMemberHoursModalContent({
  onClose,
  onSuccess,
  memberId,
  memberName,
  memberType = "student",
  currentLimit,
  currentUsed,
  weeklyBreakdown,
  currentWeek,
  initialWeek = "all",
  isRTL,
}: AdjustMemberHoursModalProps) {
  useLanguage();

  const defaultWeekAlloc = memberType === "freelancer" ? 8 : 6;
  const normalizedWeeks: WeeklyBreakdownItem[] = Array.from({ length: 4 }, (_, idx) => {
    const weekNum = idx + 1;
    const found = weeklyBreakdown?.find((w) => w.week_number === weekNum);
    return (
      found ?? {
        week_number: weekNum,
        start_date: "",
        end_date: "",
        end_date_inclusive: "",
        allocated_hours: defaultWeekAlloc,
        used_hours: 0,
        remaining_hours: defaultWeekAlloc,
        extra_hours: 0,
        extra_amount_due: 0,
        status: weekNum === currentWeek ? "active" : "upcoming",
      }
    );
  });

  // Scope: "all" (full month) or specific week number (1..4)
  const [selectedWeek, setSelectedWeek] = useState<"all" | number>(initialWeek);

  // Tab mode:
  // "allowance": Case 1 - Add extra hours to quota allowance
  // "used": Case 2 - Adjust consumed hours directly
  // "direct": Comprehensive mode - set both allowance & used directly
  const [tab, setTab] = useState<"allowance" | "used" | "direct">("allowance");

  const activeWeekItem =
    selectedWeek === "all"
      ? null
      : normalizedWeeks.find((w) => w.week_number === selectedWeek) ?? null;
  const scopeLimit = activeWeekItem ? activeWeekItem.allocated_hours : currentLimit;
  const scopeUsed = activeWeekItem ? activeWeekItem.used_hours : currentUsed;

  // Tab 1: Allowance additions
  const [allowanceToAdd, setAllowanceToAdd] = useState<string>(initialWeek === "all" ? "4" : "2");

  // Tab 2: Used hours adjustment (initialized with scope used)
  const [targetUsed, setTargetUsed] = useState<string>(String(scopeUsed));

  // Tab 3: Direct inputs
  const [directLimit, setDirectLimit] = useState<string>(String(scopeLimit));
  const [directUsed, setDirectUsed] = useState<string>(String(scopeUsed));

  // Reason / Notes
  const [notes, setNotes] = useState<string>("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSelectScope = (nextScope: "all" | number) => {
    const weekItem =
      nextScope === "all" ? null : normalizedWeeks.find((w) => w.week_number === nextScope) ?? null;
    const nextLimit = weekItem ? weekItem.allocated_hours : currentLimit;
    const nextUsed = weekItem ? weekItem.used_hours : currentUsed;

    setSelectedWeek(nextScope);
    setAllowanceToAdd(nextScope === "all" ? "4" : "2");
    setTargetUsed(String(nextUsed));
    setDirectLimit(String(nextLimit));
    setDirectUsed(String(nextUsed));
    setErrorMsg(null);
  };

  // Live preview calculations (scoped to either full month or selected week)
  let previewLimit = scopeLimit;
  let previewUsed = scopeUsed;

  if (tab === "allowance") {
    const addVal = parseFloat(allowanceToAdd) || 0;
    previewLimit = Math.max(0, scopeLimit + addVal);
    previewUsed = scopeUsed;
  } else if (tab === "used") {
    previewLimit = scopeLimit;
    previewUsed = Math.max(0, parseFloat(targetUsed) || 0);
  } else {
    previewLimit = Math.max(0, parseInt(directLimit, 10) || 0);
    previewUsed = Math.max(0, parseFloat(directUsed) || 0);
  }

  const previewRemaining = Math.max(0, Math.round((previewLimit - previewUsed) * 100) / 100);
  const previewExtra = previewUsed > previewLimit ? Math.round((previewUsed - previewLimit) * 100) / 100 : 0;
  const previewExtraDue = Math.round(previewExtra * 2 * 100) / 100;
  const previewMonthlyLimit =
    selectedWeek === "all"
      ? previewLimit
      : Math.max(0, Math.round((currentLimit + (previewLimit - scopeLimit)) * 100) / 100);
  const previewMonthlyUsed =
    selectedWeek === "all"
      ? previewUsed
      : Math.max(0, Math.round((currentUsed + (previewUsed - scopeUsed)) * 100) / 100);

  const handleSave = async (e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    if (submitting) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    let payload: Parameters<typeof updateMemberQuotaApi>[1];
    const weekPayload = selectedWeek === "all" ? undefined : selectedWeek;

    if (tab === "allowance") {
      const hoursVal = parseFloat(allowanceToAdd);
      if (isNaN(hoursVal) || hoursVal <= 0) {
        setErrorMsg(
          isRTL
            ? "يرجى إدخال عدد ساعات إضافية صالح أكبر من الصفر."
            : "Please enter a valid number of hours greater than 0."
        );
        return;
      }
      payload = {
        action: "add_allowance",
        hours: hoursVal,
        week_number: weekPayload,
        notes: notes.trim() || undefined,
      };
    } else if (tab === "used") {
      const usedVal = parseFloat(targetUsed);
      if (isNaN(usedVal) || usedVal < 0) {
        setErrorMsg(
          isRTL
            ? "يرجى إدخال ساعات مستهلكة صالحة (0 أو أكثر)."
            : "Please enter a valid number of consumed hours (0 or more)."
        );
        return;
      }
      payload = {
        action: "set_values",
        used_hours: usedVal,
        week_number: weekPayload,
        notes: notes.trim() || undefined,
      };
    } else {
      const limVal = parseInt(directLimit, 10);
      const usdVal = parseFloat(directUsed);
      if (isNaN(limVal) || limVal < 0 || isNaN(usdVal) || usdVal < 0) {
        setErrorMsg(
          isRTL
            ? "يرجى إدخال قيم صالحة لكل من الحصة والمستهلك."
            : "Please enter valid values for both allowance and consumed hours."
        );
        return;
      }
      payload = {
        action: "set_values",
        allocated_hours: limVal,
        used_hours: usdVal,
        week_number: weekPayload,
        notes: notes.trim() || undefined,
      };
    }

    setSubmitting(true);

    try {
      const res = await updateMemberQuotaApi(memberId, payload);
      setSuccessMsg(
        res.message ||
          (isRTL
            ? "تم حفظ التعديل وتحديث رصيد الساعات بنجاح!"
            : "Hours quota updated successfully!")
      );

      setTimeout(() => {
        onSuccess(res.data);
        onClose();
      }, 650);
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isRTL
          ? "فشل حفظ التعديل."
          : "Failed to save changes";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSave();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs overflow-y-auto"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget && !submitting) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-200 overflow-hidden transition-all animate-in fade-in zoom-in-95 duration-200 my-8"
        dir={isRTL ? "rtl" : "ltr"}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-50/90 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center border border-emerald-200 shrink-0">
              <Clock className="w-5 h-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-brand-navy">
                {isRTL ? "تعديل رصيد ساعات العضو" : "Adjust Member Hours Quota"}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500 font-medium">
                {memberName} (
                {memberType === "freelancer"
                  ? isRTL
                    ? "مستقل"
                    : "Freelancer"
                  : isRTL
                  ? "طالب"
                  : "Student"}
                )
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800 flex items-center gap-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Week / Month Scope Selector */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold text-slate-600">
              {isRTL
                ? "نطاق التعديل (اختر الأسبوع المطلوب أو الشهر بالكامل):"
                : "Target Scope (Select Specific Week or Full Month):"}
            </label>
            <div className="grid grid-cols-5 gap-1 bg-slate-100/80 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => handleSelectScope("all")}
                className={`py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex flex-col items-center justify-center leading-tight ${
                  selectedWeek === "all"
                    ? "bg-brand-navy text-white shadow-xs"
                    : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
                }`}
              >
                <span>{isRTL ? "الشهر كله" : "All"}</span>
                <span className={`text-[9px] font-mono mt-0.5 ${selectedWeek === "all" ? "text-emerald-300" : "text-slate-400"}`}>
                  {currentUsed}/{currentLimit}س
                </span>
              </button>

              {normalizedWeeks.map((w) => {
                const isSelected = selectedWeek === w.week_number;
                const isActiveWk = currentWeek === w.week_number;
                return (
                  <button
                    key={w.week_number}
                    type="button"
                    onClick={() => handleSelectScope(w.week_number)}
                    className={`py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex flex-col items-center justify-center leading-tight relative ${
                      isSelected
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
                    }`}
                  >
                    <span>
                      {isRTL ? `أسبوع ${w.week_number}` : `Wk ${w.week_number}`}
                      {isActiveWk ? " •" : ""}
                    </span>
                    <span className={`text-[9px] font-mono mt-0.5 ${isSelected ? "text-emerald-100" : "text-slate-400"}`}>
                      {w.used_hours}/{w.allocated_hours}س
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100/90 p-1 rounded-xl text-xs font-bold">
            {/* Tab 1: Add to Allowance */}
            <button
              type="button"
              onClick={() => {
                setTab("allowance");
                setErrorMsg(null);
              }}
              className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                tab === "allowance"
                  ? "bg-white text-emerald-800 shadow-xs border border-emerald-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Plus className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">{isRTL ? "زيادة الحصة (+)" : "Add Allowance"}</span>
            </button>

            {/* Tab 2: Adjust Consumed */}
            <button
              type="button"
              onClick={() => {
                setTab("used");
                setTargetUsed(String(scopeUsed));
                setErrorMsg(null);
              }}
              className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                tab === "used"
                  ? "bg-white text-teal-800 shadow-xs border border-teal-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Minus className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              <span className="truncate">{isRTL ? "تعديل المستهلك" : "Adjust Used"}</span>
            </button>

            {/* Tab 3: Direct Set */}
            <button
              type="button"
              onClick={() => {
                setTab("direct");
                setDirectLimit(String(scopeLimit));
                setDirectUsed(String(scopeUsed));
                setErrorMsg(null);
              }}
              className={`py-2 px-1.5 rounded-lg transition-all flex items-center justify-center gap-1 cursor-pointer text-center ${
                tab === "direct"
                  ? "bg-white text-slate-900 shadow-xs border border-slate-200"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <span className="truncate">{isRTL ? "تعديل مباشر" : "Direct Values"}</span>
            </button>
          </div>

          {/* ═══════════ Tab 1: Add to Allowance (+ bonus hours) ═══════════ */}
          {tab === "allowance" && (
            <div className="space-y-2">
              <label className="block text-xs font-bold text-slate-800">
                {selectedWeek === "all"
                  ? isRTL
                    ? "عدد الساعات المراد إضافتها لحصة العضو الشهرية (ساعة) *"
                    : "Bonus Monthly Allowance Hours to Add *"
                  : isRTL
                  ? `عدد الساعات المراد إضافتها لحصة الأسبوع ${selectedWeek} (ساعة) *`
                  : `Bonus Hours to Add to Week ${selectedWeek} *`}
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  min="1"
                  max="200"
                  autoFocus
                  value={allowanceToAdd}
                  onChange={(e) => setAllowanceToAdd(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={selectedWeek === "all" ? "4" : "2"}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-base font-black text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 font-mono"
                />
                <span className="absolute end-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 pointer-events-none">
                  {isRTL ? "ساعة" : "hrs"}
                </span>
              </div>

              {/* Quick shortcut pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {(selectedWeek === "all" ? [2, 4, 6, 8, 12, 24] : [1, 2, 3, 4, 6]).map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAllowanceToAdd(String(val))}
                    className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200/80 transition-colors cursor-pointer"
                  >
                    +{val}س
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* ═══════════ Tab 2: Adjust Consumed ═══════════ */}
          {tab === "used" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-bold text-slate-800">
                  {selectedWeek === "all"
                    ? isRTL
                      ? "إجمالي الساعات المستهلكة الجديدة (ساعة) *"
                      : "New Monthly Consumed Hours *"
                    : isRTL
                    ? `الساعات المستهلكة الجديدة للأسبوع ${selectedWeek} *`
                    : `New Consumed Hours for Week ${selectedWeek} *`}
                </label>
                <span className="text-[11px] font-semibold text-slate-500">
                  {isRTL ? `الحالي: ${scopeUsed} س` : `Current: ${scopeUsed} hrs`}
                </span>
              </div>

              <div className="relative">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="500"
                  autoFocus
                  value={targetUsed}
                  onChange={(e) => setTargetUsed(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={String(scopeUsed)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-base font-black text-slate-900 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-mono"
                />
                <span className="absolute end-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 pointer-events-none">
                  {isRTL ? "ساعة مستهلكة" : "hrs used"}
                </span>
              </div>

              {/* Helpful deduction & zeroing shortcuts */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {[1, 2, 3, 5].map((deductVal) => {
                  const calculated = Math.max(0, Math.round((scopeUsed - deductVal) * 10) / 10);
                  return (
                    <button
                      key={deductVal}
                      type="button"
                      onClick={() => setTargetUsed(String(calculated))}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-200/80 transition-colors cursor-pointer"
                      title={
                        isRTL
                          ? `إنقاص ${deductVal} س لتصبح ${calculated} س`
                          : `Deduct ${deductVal}h to make it ${calculated}h`
                      }
                    >
                      -{deductVal}س ({calculated}س)
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setTargetUsed("0")}
                  className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200/80 transition-colors cursor-pointer"
                >
                  {isRTL ? "تصفير (0 س)" : "Zero (0h)"}
                </button>

                <button
                  type="button"
                  onClick={() => setTargetUsed(String(scopeUsed))}
                  className="p-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
                  title={isRTL ? "استعادة القيمة الأصلية" : "Reset to original"}
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* ═══════════ Tab 3: Direct Set exact values ═══════════ */}
          {tab === "direct" && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {selectedWeek === "all"
                    ? isRTL ? "الحصة الشهرية (ساعة) *" : "Monthly Allowance *"
                    : isRTL ? `حصة الأسبوع ${selectedWeek} (س) *` : `Week ${selectedWeek} Allowance *`}
                </label>
                <input
                  type="number"
                  min="0"
                  max="500"
                  value={directLimit}
                  onChange={(e) => setDirectLimit(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-black text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 font-mono"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  {selectedWeek === "all"
                    ? memberType === "freelancer" ? "الافتراضي 32 س" : "الافتراضي 24 س"
                    : memberType === "freelancer" ? "الافتراضي 8 س / أسبوع" : "الافتراضي 6 س / أسبوع"}
                </span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  {selectedWeek === "all"
                    ? isRTL ? "المستهلك الشهري (س) *" : "Monthly Used *"
                    : isRTL ? `مستهلك الأسبوع ${selectedWeek} (س) *` : `Week ${selectedWeek} Used *`}
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="500"
                  value={directUsed}
                  onChange={(e) => setDirectUsed(e.target.value)}
                  onKeyDown={handleKeyDown}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-black text-slate-900 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 font-mono"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">
                  {isRTL ? "اكتب الرقم مباشرة مثلاً 4" : "Exact consumed hours"}
                </span>
              </div>
            </div>
          )}

          {/* ═══════════ Live Before & After Preview Card ═══════════ */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2.5">
            <span className="text-[11px] font-bold text-slate-700 block">
              {selectedWeek === "all"
                ? isRTL ? "معاينة الرصيد الشهري (قبل التعديل وبعده):" : "Monthly Balance Preview:"
                : isRTL ? `معاينة رصيد الأسبوع ${selectedWeek} (قبل التعديل وبعده):` : `Week ${selectedWeek} Preview:`}
            </span>

            {/* Quota limit comparison */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 text-[11px]">
                {selectedWeek === "all"
                  ? isRTL ? "الحصة الشهرية المعتمدة:" : "Monthly Allowance:"
                  : isRTL ? `حصة الأسبوع ${selectedWeek}:` : `Week ${selectedWeek} Allowance:`}
              </span>
              <div className="flex items-center gap-2 font-mono font-bold text-xs">
                <span className="text-slate-600">{scopeLimit} س</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 rtl:rotate-180 shrink-0" />
                <span className="text-emerald-700 text-sm">{previewLimit} س</span>
              </div>
            </div>

            {/* Used comparison */}
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 text-[11px]">
                {selectedWeek === "all"
                  ? isRTL ? "المستهلك الشهري:" : "Monthly Consumed:"
                  : isRTL ? `مستهلك الأسبوع ${selectedWeek}:` : `Week ${selectedWeek} Used:`}
              </span>
              <div className="flex items-center gap-2 font-mono font-bold text-xs">
                <span className="text-slate-600">{scopeUsed} س</span>
                <ArrowRight className="w-3.5 h-3.5 text-slate-400 rtl:rotate-180 shrink-0" />
                <span className="text-teal-700 text-sm">{previewUsed} س</span>
              </div>
            </div>

            {/* Remaining */}
            <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between text-xs">
              <span className="text-slate-700 font-semibold">
                {selectedWeek === "all"
                  ? isRTL ? "الرصيد الشهري المتبقي:" : "Monthly Remaining:"
                  : isRTL ? `المتبقي في الأسبوع ${selectedWeek}:` : `Week ${selectedWeek} Remaining:`}
              </span>
              <span className="font-mono font-black text-slate-900 text-sm">
                {previewRemaining} {isRTL ? "ساعة" : "hrs"}
              </span>
            </div>

            {selectedWeek !== "all" && (
              <div className="text-[10px] font-bold text-slate-500 flex items-center justify-between">
                <span>{isRTL ? "إجمالي الشهر بعد التعديل:" : "Monthly Total After:"}</span>
                <span className="font-mono">
                  {previewMonthlyUsed} / {previewMonthlyLimit} {isRTL ? "س" : "h"}
                </span>
              </div>
            )}

            {/* Overdue alert if any */}
            {previewExtra > 0 && (
              <div className="text-[11px] font-bold text-rose-700 bg-rose-50 px-2.5 py-1.5 rounded-lg border border-rose-200 flex items-center justify-between">
                <span>{isRTL ? "زيادة تستوجب مستحقات (2 ₪/س):" : "Extra Hours Due (2 NIS/h):"}</span>
                <span className="font-mono">+{previewExtra} س ({previewExtraDue.toFixed(1)} ₪)</span>
              </div>
            )}
          </div>

          {/* Reason / Notes */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {isRTL ? "سبب تعديل الرصيد (اختياري):" : "Reason / Notes (Optional):"}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                isRTL
                  ? "مثال: تعويض انقطاع كهرباء، زيادة ساعات لإنجاز مشروع تخرج..."
                  : "e.g. Outage compensation, project bonus..."
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600 bg-white"
            />
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
            >
              {isRTL ? "إلغاء" : "Cancel"}
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={submitting}
              className="px-5 py-2.5 text-xs sm:text-sm font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50 active:scale-95"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRTL ? "جاري الحفظ..." : "Saving..."}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4 stroke-[2.2]" />
                  <span>{isRTL ? "حفظ التعديل" : "Save Changes"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
