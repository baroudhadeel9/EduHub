"use client";

import React from "react";
import { AlertCircle, CalendarDays, SlidersHorizontal } from "lucide-react";
import type { WeeklyBreakdownItem } from "@/services/applications";

interface WeeklyQuotaBreakdownProps {
  weeks?: WeeklyBreakdownItem[];
  weeklyLimit?: number;
  isRTL: boolean;
  compact?: boolean;
  showPolicyNotice?: boolean;
  perspective?: "member" | "admin";
  onEditWeek?: (weekNumber: number) => void;
}

export default function WeeklyQuotaBreakdown({
  weeks,
  weeklyLimit = 6,
  isRTL,
  compact = false,
  showPolicyNotice = true,
  perspective = "member",
  onEditWeek,
}: WeeklyQuotaBreakdownProps) {
  const hasWeeks = Array.isArray(weeks) && weeks.length > 0;

  if (!hasWeeks && !showPolicyNotice) {
    return null;
  }

  return (
    <div className={compact ? "space-y-2.5 pt-2 border-t border-slate-200/80" : "space-y-3 pt-3 border-t border-emerald-200/70"}>
      {hasWeeks && (
        <>
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span>
                {isRTL ? "استهلاك كل أسبوع (4 أسابيع):" : "Weekly Usage Breakdown (4 Weeks):"}
              </span>
            </span>
            <span className="text-[10px] font-extrabold text-emerald-800 bg-emerald-100/80 px-2 py-0.5 rounded-full">
              {isRTL ? `${weeklyLimit}س / أسبوع` : `${weeklyLimit}h / week`}
            </span>
          </div>

          <div className={compact ? "grid grid-cols-2 gap-2" : "grid grid-cols-2 sm:grid-cols-4 gap-2.5"}>
            {weeks.map((w) => {
              const pct =
                w.allocated_hours > 0
                  ? Math.min(100, Math.round((w.used_hours / w.allocated_hours) * 100))
                  : 0;
              const isOver = w.extra_hours > 0;
              const isDuesLocked = Boolean(w.is_dues_locked);
              const isFull = !isOver && !isDuesLocked && w.allocated_hours > 0 && w.used_hours >= w.allocated_hours;

              const statusLabel = isDuesLocked
                ? isRTL
                  ? "موقوف للسداد"
                  : "Dues Locked"
                : isRTL
                ? w.status === "active"
                  ? "الحالي"
                  : w.status === "stopped"
                  ? "متوقف"
                  : w.status === "completed"
                  ? "منتهي"
                  : "قادم"
                : w.status === "active"
                ? "Active"
                : w.status === "stopped"
                ? "Stopped"
                : w.status === "completed"
                ? "Done"
                : "Next";

              const cardStyle =
                isDuesLocked
                  ? "bg-rose-50/70 border-rose-300 shadow-2xs ring-1 ring-rose-500/20"
                  : w.status === "active"
                  ? "bg-white border-emerald-300 shadow-2xs ring-1 ring-emerald-500/15"
                  : isOver
                  ? "bg-rose-50/60 border-rose-200"
                  : w.status === "upcoming"
                  ? "bg-slate-50/60 border-slate-200/70 opacity-85"
                  : "bg-white/80 border-slate-200";

              const pillStyle =
                isDuesLocked
                  ? "bg-rose-100 text-rose-800"
                  : w.status === "active"
                  ? "bg-emerald-100 text-emerald-800"
                  : w.status === "stopped"
                  ? "bg-rose-100 text-rose-700"
                  : w.status === "completed"
                  ? "bg-slate-100 text-slate-600"
                  : "bg-amber-50 text-amber-700";

              const barStyle = isOver
                ? "bg-rose-500"
                : isFull
                ? "bg-amber-500"
                : w.status === "active"
                ? "bg-emerald-600"
                : "bg-slate-400";

              return (
                <div
                  key={w.week_number}
                  className={`rounded-xl border p-2.5 transition-all ${cardStyle}`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="text-[11px] font-extrabold text-brand-navy">
                      {isRTL ? `الأسبوع ${w.week_number}` : `Week ${w.week_number}`}
                    </span>
                    <div className="flex items-center gap-1">
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${pillStyle}`}>
                        {statusLabel}
                      </span>
                      {onEditWeek && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditWeek(w.week_number);
                          }}
                          className="p-1 rounded-md text-slate-400 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                          title={isRTL ? `تعديل الأسبوع ${w.week_number}` : `Adjust Week ${w.week_number}`}
                          aria-label={isRTL ? `تعديل الأسبوع ${w.week_number}` : `Adjust Week ${w.week_number}`}
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="text-[10px] font-mono text-slate-400 mb-1.5 truncate" dir="ltr">
                    {w.start_date?.slice(5)} → {w.end_date_inclusive?.slice(5)}
                  </div>

                  <div className="flex items-baseline justify-between gap-1 text-xs font-black mb-1">
                    <span className={isOver ? "text-rose-700" : isFull ? "text-amber-700" : "text-slate-900"}>
                      {w.used_hours}{" "}
                      <span className="text-[10px] font-semibold text-slate-400">
                        / {w.allocated_hours} {isRTL ? "س" : "h"}
                      </span>
                    </span>
                  </div>

                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mb-1">
                    <div className={`h-full rounded-full transition-all ${barStyle}`} style={{ width: `${pct}%` }} />
                  </div>

                  <div className="text-[10px] font-bold truncate">
                    {isOver ? (
                      <span className="text-rose-700">
                        {isRTL
                          ? `+${w.extra_hours}س زيادة (${w.extra_amount_due} ₪)`
                          : `+${w.extra_hours}h over (${w.extra_amount_due} NIS)`}
                      </span>
                    ) : isDuesLocked ? (
                      <span className="text-rose-700">
                        {isRTL ? "مقفل لحين سداد المستحقات" : "Locked until dues paid"}
                      </span>
                    ) : isFull ? (
                      <span className="text-amber-700">
                        {isRTL ? "مستهلك بالكامل" : "Fully used"}
                      </span>
                    ) : w.status === "upcoming" ? (
                      <span className="text-slate-400">
                        {isRTL ? "متاح عند بدء الأسبوع" : "Starts later"}
                      </span>
                    ) : (
                      <span className="text-emerald-700">
                        {isRTL ? `متبقي ${w.remaining_hours} س` : `${w.remaining_hours}h left`}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {showPolicyNotice && (
        <div className="flex items-start gap-2 rounded-xl bg-amber-50/90 border border-amber-200/90 px-3 py-2 text-[11px] leading-relaxed text-amber-900 font-medium">
          <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>
            {perspective === "admin"
              ? isRTL
                ? `نظام الحصة الأسبوعية: لهذا العضو ${weeklyLimit} ساعات مجانية فقط أسبوعياً (دون ترحيل المتبقي للأسبوع التالي)، وأي زيادة تُحتسب مستحقات مالية بقيمة 2 شيكل لكل ساعة.`
                : `Weekly Policy: Member allowance is ${weeklyLimit} free hours/week (no carryover); any extra hours are billed at 2 NIS/hour.`
              : isRTL
              ? `نظام الساعات: لك ${weeklyLimit} ساعات مجانية فقط في الأسبوع (لا تُرحّل الساعات المتبقية للأسبوع التالي)، وأي زيادة تُحتسب مستحقات عليك بـ 2 شيكل لكل ساعة.`
              : `Weekly Policy: You have ${weeklyLimit} free hours per week (no rollover to next week). Any extra hours are charged at 2 NIS/hour.`}
          </span>
        </div>
      )}
    </div>
  );
}
