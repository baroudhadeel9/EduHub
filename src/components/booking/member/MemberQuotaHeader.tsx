"use client";

import React from "react";
import { CalendarDays, ChevronDown, Clock, KeyRound, LifeBuoy, LogOut, Trophy } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import type {
  DuesPaymentInstructions,
  DuesPaymentProofItem,
  WeeklyBreakdownItem,
} from "@/services/applications";
import WeeklyQuotaBreakdown from "@/components/shared/WeeklyQuotaBreakdown";
import MemberDuesPaymentBanner from "./MemberDuesPaymentBanner";

interface MemberQuotaHeaderProps {
  memberName: string;
  memberEmail: string;
  hoursUsed: number;
  monthlyLimit: number;
  hoursRemaining: number;
  dailyLimit: number;
  renewalDate?: string;
  renewalDay?: number;
  daysUntilRenewal?: number;
  weeklyLimit?: number;
  weeklyUsed?: number;
  weeklyRemaining?: number;
  currentWeek?: number;
  totalWeeks?: number;
  weekEndDate?: string;
  daysUntilWeekReset?: number;
  isStopped?: boolean;
  isDuesLocked?: boolean;
  isDuesOverride?: boolean;
  hasUnpaidDues?: boolean;
  extraHours?: number;
  dueAmount?: number;
  paymentInstructions?: DuesPaymentInstructions;
  latestPaymentProof?: DuesPaymentProofItem | null;
  weeklyBreakdown?: WeeklyBreakdownItem[];
  memberSubView: "book" | "my_bookings" | "achievements" | "support";
  confirmedBookingsCount: number;
  onSelectSubView: (view: "book" | "my_bookings" | "achievements" | "support") => void;
  onOpenChangePassword: () => void;
  onLogout: () => void;
  onPaymentProofUploaded?: (proof: DuesPaymentProofItem) => void;
}

export default function MemberQuotaHeader({
  memberName,
  memberEmail,
  hoursUsed,
  monthlyLimit,
  hoursRemaining,
  dailyLimit,
  renewalDate,
  renewalDay,
  daysUntilRenewal,
  weeklyLimit,
  weeklyUsed,
  weeklyRemaining,
  currentWeek,
  totalWeeks,
  weekEndDate,
  daysUntilWeekReset,
  isStopped,
  isDuesLocked,
  isDuesOverride,
  extraHours,
  dueAmount,
  paymentInstructions,
  latestPaymentProof,
  weeklyBreakdown,
  memberSubView,
  confirmedBookingsCount,
  onSelectSubView,
  onOpenChangePassword,
  onLogout,
  onPaymentProofUploaded,
}: MemberQuotaHeaderProps) {
  const { t, locale } = useLanguage();
  const isRTL = locale === "ar";
  const bp = t.bookingPortal;

  return (
    <div className="space-y-3 sm:space-y-4 w-full min-w-0">
      {/* Slim Top Identity Strip */}
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-slate-50/90 border border-slate-200/80 w-full min-w-0">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-brand-navy to-slate-800 text-emerald-400 flex items-center justify-center font-black text-sm shadow-2xs ring-1 ring-emerald-500/20 shrink-0">
            {(memberName || "M").charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-extrabold text-slate-900 text-xs sm:text-sm truncate">
              {memberName || (isRTL ? "عضو مسجل" : "Registered Member")}
            </div>
            <p className="text-[11px] text-slate-500 font-mono truncate">
              {memberEmail}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenChangePassword}
            className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 text-[11px] sm:text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
            title={isRTL ? "تغيير كلمة المرور الخاصة بك" : "Change your password"}
          >
            <KeyRound className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span className="hidden sm:inline">{isRTL ? "تغيير كلمة المرور" : "Password"}</span>
            <span className="sm:hidden">{isRTL ? "المرور" : "Pass"}</span>
          </button>

          <button
            type="button"
            onClick={onLogout}
            className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200/90 bg-white hover:bg-red-50 text-slate-600 hover:text-red-600 text-[11px] sm:text-xs font-bold transition-all cursor-pointer shadow-2xs active:scale-95"
            title={bp?.logoutTitle || (isRTL ? "تسجيل الخروج والعودة لشاشة الدخول" : "Log out")}
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">{bp?.logout || (isRTL ? "تسجيل خروج" : "Log out")}</span>
            <span className="sm:hidden">{isRTL ? "خروج" : "Exit"}</span>
          </button>
        </div>
      </div>

      {/* ── Crisp Hero Quota Card ── */}
      {(() => {
        const hasWeekly = weeklyLimit !== undefined && weeklyLimit > 0;
        const activeLimit = hasWeekly ? weeklyLimit : monthlyLimit;
        const activeUsed = hasWeekly ? (weeklyUsed ?? 0) : hoursUsed;
        const isLockedByAny = Boolean(isStopped || isDuesLocked);
        const activeRemaining = isLockedByAny
          ? 0
          : hasWeekly
            ? (weeklyRemaining ?? Math.max(0, activeLimit - activeUsed))
            : hoursRemaining;
        const pct = activeLimit > 0 ? Math.min(100, (activeUsed / activeLimit) * 100) : 0;

        return (
          <div
            className={`p-3.5 sm:p-4 rounded-2xl border shadow-2xs w-full min-w-0 space-y-2.5 ${isLockedByAny
                ? "bg-gradient-to-br from-rose-50/85 via-amber-50/35 to-white border-rose-200/90"
                : "bg-gradient-to-br from-emerald-50/75 via-teal-50/30 to-white border-emerald-200/80"
              }`}
          >
            {isStopped && (
              <div className="px-3 py-2 rounded-xl bg-rose-100/85 border border-rose-200 text-rose-900 text-xs font-extrabold">
                {isRTL
                  ? "توقفت الحصة التلقائية بانتهاء الـ 4 أسابيع — بانتظار موافقة الإدارة على التجديد."
                  : "4-week cycle ended — Weekly renewal paused pending Admin approval."}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <Clock className={`w-4 h-4 shrink-0 ${isLockedByAny ? "text-rose-600" : "text-emerald-700"}`} />
                <span className="text-xs sm:text-sm font-extrabold text-brand-navy leading-snug">
                  {hasWeekly
                    ? isRTL
                      ? `الأسبوع ${currentWeek ?? 1} من ${totalWeeks ?? 4} • استخدمت ${activeUsed} / ${activeLimit} س`
                      : `Week ${currentWeek ?? 1} of ${totalWeeks ?? 4} • ${activeUsed} / ${activeLimit}h used`
                    : isRTL
                      ? `استخدمت ${hoursUsed} / ${monthlyLimit} ساعة`
                      : `${hoursUsed} / ${monthlyLimit}h used`}
                </span>
              </div>
              <span
                className={`text-xs font-extrabold bg-white px-2.5 py-1 rounded-full border shadow-2xs shrink-0 ${isLockedByAny
                    ? "text-rose-700 border-rose-200"
                    : "text-emerald-800 border-emerald-200/90"
                  }`}
              >
                {isRTL
                  ? `المتبقي: ${activeRemaining} ${activeRemaining >= 3 && activeRemaining <= 10 ? "ساعات" : "ساعة"}`
                  : `${activeRemaining}h left`}
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-emerald-100/80 h-2 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${isLockedByAny ? "bg-rose-500" : "bg-gradient-to-r from-emerald-600 to-teal-500"
                  }`}
                style={{ width: `${pct}%` }}
              />
            </div>

            {/* Compact Single-Line Cycle Stats */}
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-slate-500 font-semibold">
              <span>
                {isRTL
                  ? `الشهر: ${hoursUsed} / ${monthlyLimit} س • الحد اليومي: ${dailyLimit} س`
                  : `Month: ${hoursUsed} / ${monthlyLimit}h • Daily: ${dailyLimit}h`}
              </span>
              {!isStopped && weekEndDate ? (
                <span className="text-emerald-800 font-bold">
                  {isRTL
                    ? `الأسبوع القادم: ${weekEndDate.slice(5)}${daysUntilWeekReset !== undefined ? ` (بعد ${daysUntilWeekReset} ${daysUntilWeekReset === 1 ? "يوم" : "أيام"})` : ""}`
                    : `Next week: ${weekEndDate.slice(5)}${daysUntilWeekReset !== undefined ? ` (${daysUntilWeekReset}d)` : ""}`}
                </span>
              ) : renewalDate ? (
                <span className="text-rose-700 font-bold">
                  {isRTL ? `انتهى الشهر: ${renewalDate}` : `Ended: ${renewalDate}`}
                </span>
              ) : null}
            </div>

            {/* Collapsible 4-Week Breakdown & Policy (on-demand disclosure reduces visual noise) */}
            {((Array.isArray(weeklyBreakdown) && weeklyBreakdown.length > 0) || hasWeekly) && (
              <details className="group pt-1 border-t border-emerald-200/60">
                <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer select-none flex items-center justify-between gap-2 py-1 text-[11px] font-bold text-slate-600 hover:text-brand-navy transition-colors">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    <span>{isRTL ? "تفاصيل الأسابيع (1–4) ونظام الساعات" : "4-Week Breakdown & Policy"}</span>
                  </span>
                  <span className="flex items-center gap-1.5 shrink-0">
                    {Array.isArray(weeklyBreakdown) && weeklyBreakdown.length > 0 && (
                      <span className="hidden xs:inline-flex items-center gap-1 font-mono text-[10px]" dir="ltr">
                        {weeklyBreakdown.map((w) => (
                          <span
                            key={w.week_number}
                            className={`px-1.5 py-0.5 rounded-md border ${
                              w.is_dues_locked
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : w.status === "active"
                                ? "bg-emerald-100/80 text-emerald-800 border-emerald-300 font-extrabold"
                                : "bg-white/80 text-slate-500 border-slate-200"
                            }`}
                          >
                            W{w.week_number}
                          </span>
                        ))}
                      </span>
                    )}
                    <ChevronDown className="w-3.5 h-3.5 text-slate-500 transition-transform duration-200 group-open:rotate-180" />
                  </span>
                </summary>
                <div className="pt-2">
                  <WeeklyQuotaBreakdown
                    weeks={weeklyBreakdown}
                    weeklyLimit={weeklyLimit ?? (monthlyLimit >= 32 ? 8 : 6)}
                    isRTL={isRTL}
                    compact={false}
                    showPolicyNotice
                    perspective="member"
                  />
                </div>
              </details>
            )}
          </div>
        );
      })()}

      {/* Sub-Tabs: Placed directly above workspace for quick above-the-fold navigation */}
      <div className="p-1 bg-slate-100/90 rounded-2xl border border-slate-200/80 grid grid-cols-2 sm:flex sm:items-center gap-1 w-full min-w-0">
        <button
          type="button"
          onClick={() => onSelectSubView("book")}
          className={`w-full sm:flex-1 px-2 sm:px-3 py-2 rounded-xl text-[11.5px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 min-w-0 ${memberSubView === "book"
              ? "bg-brand-navy text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
            }`}
        >
          <span className="truncate">
            {isRTL ? "حجز مقعد جديد" : (bp?.bookNewDesk || "Book a Desk")}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onSelectSubView("my_bookings")}
          className={`w-full sm:flex-1 px-2 sm:px-3 py-2 rounded-xl text-[11.5px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 min-w-0 ${memberSubView === "my_bookings"
              ? "bg-brand-navy text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
            }`}
        >
          <span className="truncate">{bp?.myBookings || (isRTL ? "حجوزاتي" : "My Bookings")}</span>
          <span className={`w-4 h-4 rounded-full text-[10px] flex items-center justify-center font-bold shrink-0 ${memberSubView === "my_bookings"
              ? "bg-emerald-500 text-white"
              : "bg-emerald-100 text-emerald-800"
            }`}>
            {confirmedBookingsCount}
          </span>
        </button>
        <button
          type="button"
          onClick={() => onSelectSubView("achievements")}
          className={`w-full sm:flex-1 px-2 sm:px-3 py-2 rounded-xl text-[11.5px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 min-w-0 ${memberSubView === "achievements"
              ? "bg-brand-navy text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
            }`}
        >
          <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="truncate">{bp?.myAchievements || (isRTL ? "إنجازاتي" : "Achievements")}</span>
        </button>
        <button
          type="button"
          onClick={() => onSelectSubView("support")}
          className={`w-full sm:flex-1 px-2 sm:px-3 py-2 rounded-xl text-[11.5px] sm:text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 min-w-0 ${memberSubView === "support"
              ? "bg-brand-navy text-white shadow-xs"
              : "text-slate-600 hover:text-slate-900 hover:bg-white/70"
            }`}
        >
          <LifeBuoy className={`w-3.5 h-3.5 shrink-0 ${memberSubView === "support" ? "text-emerald-400" : "text-slate-500"}`} />
          <span className="truncate">{bp?.supportTab || (isRTL ? "الدعم والمساعدة" : "Support")}</span>
        </button>
      </div>

      {/* Permanent Payment Bar (Compact 1-row when clear, Auto-expanded when dues exist) */}
      <MemberDuesPaymentBanner
        dueAmount={dueAmount ?? 0}
        extraHours={extraHours ?? 0}
        isDuesLocked={Boolean(isDuesLocked)}
        isDuesOverride={Boolean(isDuesOverride)}
        paymentInstructions={paymentInstructions}
        latestPaymentProof={latestPaymentProof}
        isRTL={isRTL}
        onProofUploaded={onPaymentProofUploaded}
      />
    </div>
  );
}

