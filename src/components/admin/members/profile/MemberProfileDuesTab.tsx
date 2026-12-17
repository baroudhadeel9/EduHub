"use client";

import React, { useState } from "react";
import { AlertCircle, Clock, Lock, Unlock, Loader2, ShieldCheck } from "lucide-react";
import { MemberRecord } from "@/components/admin/members/data";
import WeeklyQuotaBreakdown from "@/components/shared/WeeklyQuotaBreakdown";

interface MemberProfileDuesTabProps {
  member: MemberRecord;
  percentage: number;
  isRTL: boolean;
  onOpenAdjustHours?: (weekNumber?: "all" | number) => void;
  onToggleDuesUnlock?: (unlock: boolean) => Promise<void>;
}

export default function MemberProfileDuesTab({
  member,
  percentage,
  isRTL,
  onOpenAdjustHours,
  onToggleDuesUnlock,
}: MemberProfileDuesTabProps) {
  const [togglingUnlock, setTogglingUnlock] = useState(false);

  const handleToggleUnlock = async (shouldUnlock: boolean) => {
    if (!onToggleDuesUnlock || togglingUnlock) return;
    setTogglingUnlock(true);
    try {
      await onToggleDuesUnlock(shouldUnlock);
    } finally {
      setTogglingUnlock(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-base font-bold text-[#0c2340]">
            {isRTL ? "تفاصيل الحصة الشهرية والاستهلاك" : "Monthly Quota & Usage Details"}
          </h3>
          <div className="flex items-center flex-wrap gap-2">
            {onToggleDuesUnlock && member.dueAmount > 0 && (member.isDuesLocked || member.isDuesOverride) && (
              <button
                type="button"
                disabled={togglingUnlock}
                onClick={() => handleToggleUnlock(!member.isDuesOverride)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50 ${
                  member.isDuesOverride
                    ? "bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200"
                    : "bg-indigo-600 hover:bg-indigo-700 text-white"
                }`}
              >
                {togglingUnlock ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : member.isDuesOverride ? (
                  <Lock className="w-3.5 h-3.5" />
                ) : (
                  <Unlock className="w-3.5 h-3.5" />
                )}
                <span>
                  {member.isDuesOverride
                    ? isRTL
                      ? "إعادة قفل المستحقات"
                      : "Re-enable Dues Lock"
                    : isRTL
                    ? "فتح الأسبوع بدون تسوية"
                    : "Unlock Week (Keep Dues)"}
                </span>
              </button>
            )}

            {onOpenAdjustHours && (
              <button
                type="button"
                onClick={() => onOpenAdjustHours("all")}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{isRTL ? "تعديل رصيد الساعات" : "Adjust Hours"}</span>
              </button>
            )}
          </div>
        </div>

        {member.dueAmount > 0 && (member.isDuesLocked || member.isDuesOverride) && (
          <div
            className={`p-3.5 rounded-xl border text-xs font-bold flex items-center gap-2.5 ${
              member.isDuesOverride
                ? "bg-indigo-50/80 border-indigo-200 text-indigo-900"
                : "bg-rose-50/90 border-rose-200 text-rose-900"
            }`}
          >
            {member.isDuesOverride ? (
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
            ) : (
              <Lock className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>
              {member.isDuesOverride
                ? isRTL
                  ? `تم فتح الرصيد الأسبوعي لهذا العضو استثنائياً من الإدارة، وما زال عليه (${member.dueAmount} شيكل) غير مسددة.`
                  : `Weekly quota is manually unlocked by Admin while ${member.dueAmount} NIS remains owed.`
                : isRTL
                ? `الحصة الأسبوعية الجديدة مقفولة حالياً لوجود مستحقات مالية (${member.dueAmount} شيكل) غير مسددة.`
                : `New weekly quota is currently locked due to ${member.dueAmount} NIS unpaid dues.`}
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold">
              {isRTL ? "الحصة المخصصة شهرياً" : "Monthly Limit"}
            </span>
            <div className="text-2xl font-black text-[#0c2340] mt-1">
              {member.hoursLimit} {isRTL ? "ساعة" : "hours"}
            </div>
            <span className="text-[11px] text-slate-400">
              {member.type === "freelancer" ? "32 ساعة للمستقلين (8س/أسبوع)" : "24 ساعة للطلاب (6س/أسبوع)"}
            </span>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold">
              {isRTL ? "الساعات المستهلكة" : "Hours Used"}
            </span>
            <div className="text-2xl font-black text-[#0c2340] mt-1">
              {member.hoursUsed} {isRTL ? "ساعة" : "hours"}
            </div>
            <span className="text-[11px] text-slate-400">
              {percentage}% من الحصة الإجمالية
            </span>
          </div>

          <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
            <span className="text-xs text-slate-500 font-semibold">
              {isRTL ? "الساعات الإضافية" : "Extra Hours"}
            </span>
            <div className="text-2xl font-black text-rose-600 mt-1">
              {member.extraHours} {isRTL ? "ساعة" : "hours"}
            </div>
            <span className="text-[11px] text-slate-400">
              {member.dueAmount} ₪ مستحق مالي
            </span>
          </div>
        </div>

        <WeeklyQuotaBreakdown
          weeks={member.weeklyBreakdown}
          weeklyLimit={member.weeklyLimit ?? (member.type === "freelancer" ? 8 : 6)}
          isRTL={isRTL}
          compact={false}
          showPolicyNotice={false}
          perspective="admin"
          onEditWeek={onOpenAdjustHours ? (w) => onOpenAdjustHours(w) : undefined}
        />

        <div className="p-4 bg-amber-50 rounded-xl border border-amber-200 text-xs text-amber-900 leading-relaxed flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {isRTL
              ? `وفق لائحة تشغيل إديو هب غزة، الحصة المجانية ${member.type === "freelancer" ? "للمستقل هي 8 ساعات أسبوعياً (32 ساعة / 4 أسابيع)" : "للطالب هي 6 ساعات فقط أسبوعياً (24 ساعة / 4 أسابيع)"} مع تجدد أسبوعي تلقائي يوم السبت دون ترحيل المتبقي، وأي استهلاك إضافي يتجاوز الحد الأسبوعي يُحتسب كمستحقات مالية بقيمة 2 شيكل لكل ساعة.`
              : `Core hours allowance is ${member.type === "freelancer" ? "8 hours/week (32h / 4 weeks) for freelancers" : "6 hours/week (24h / 4 weeks) for students"} resetting each Saturday with no carryover. Extra hours are billed at 2 NIS/hour.`}
          </span>
        </div>
      </div>
    </div>
  );
}
