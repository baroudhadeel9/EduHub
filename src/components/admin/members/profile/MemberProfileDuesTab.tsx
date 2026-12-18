"use client";

import React, { useState } from "react";
import { AlertCircle, Clock, Lock, Unlock, Loader2, X } from "lucide-react";
import { MemberRecord } from "@/components/admin/members/data";
import WeeklyQuotaBreakdown from "@/components/shared/WeeklyQuotaBreakdown";

interface MemberProfileDuesTabProps {
  member: MemberRecord;
  percentage: number;
  isRTL: boolean;
  onOpenAdjustHours?: (weekNumber?: "all" | number) => void;
  onToggleBookingBlock?: (blocked: boolean, reason?: string) => Promise<void>;
}

export default function MemberProfileDuesTab({
  member,
  percentage,
  isRTL,
  onOpenAdjustHours,
  onToggleBookingBlock,
}: MemberProfileDuesTabProps) {
  const [blockModalOpen, setBlockModalOpen] = useState(false);
  const [blockReason, setBlockReason] = useState("");
  const [togglingBlock, setTogglingBlock] = useState(false);

  const openModal = () => {
    setBlockReason(member.bookingBlockReason || (member.dueAmount > 0 ? "تراكم مستحقات مالية" : ""));
    setBlockModalOpen(true);
  };

  const handleConfirmBlock = async () => {
    if (!onToggleBookingBlock || togglingBlock) return;
    const shouldBlock = !member.bookingBlocked;
    setTogglingBlock(true);
    try {
      await onToggleBookingBlock(shouldBlock, shouldBlock ? blockReason.trim() : undefined);
      setBlockModalOpen(false);
    } finally {
      setTogglingBlock(false);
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
            {onToggleBookingBlock && (
              <button
                type="button"
                disabled={togglingBlock}
                onClick={openModal}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer disabled:opacity-50 ${
                  member.bookingBlocked
                    ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200"
                    : "bg-rose-600 hover:bg-rose-700 text-white"
                }`}
              >
                {togglingBlock ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : member.bookingBlocked ? (
                  <Unlock className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                <span>
                  {member.bookingBlocked
                    ? isRTL
                      ? "رفع منع الحجز"
                      : "Unblock Booking"
                    : isRTL
                    ? "منع من الحجز"
                    : "Block from Booking"}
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

        {member.bookingBlocked && (
          <div className="p-3.5 rounded-xl border text-xs font-bold flex items-start gap-2.5 bg-rose-50/90 border-rose-200 text-rose-900">
            <Lock className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <div>
                {isRTL
                  ? "هذا العضو ممنوع حالياً من حجز المقاعد من قبل الإدارة."
                  : "This member is currently blocked from booking by Admin."}
              </div>
              {member.bookingBlockReason && (
                <div className="font-semibold text-rose-800">
                  {isRTL ? `السبب: ${member.bookingBlockReason}` : `Reason: ${member.bookingBlockReason}`}
                </div>
              )}
            </div>
          </div>
        )}

        {blockModalOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
            onClick={() => !togglingBlock && setBlockModalOpen(false)}
          >
            <div
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4 animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                disabled={togglingBlock}
                onClick={() => setBlockModalOpen(false)}
                className="absolute top-4 end-4 p-1.5 rounded-xl text-slate-400 hover:bg-slate-100 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                    member.bookingBlocked
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-rose-50 text-rose-700 border-rose-200"
                  }`}
                >
                  {member.bookingBlocked ? <Unlock className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-black text-[#0c2340]">
                    {member.bookingBlocked
                      ? isRTL ? "رفع منع الحجز" : "Unblock Member"
                      : isRTL ? "منع العضو من الحجز" : "Block from Booking"}
                  </h3>
                  <p className="text-xs text-slate-500 font-semibold">{member.name}</p>
                </div>
              </div>

              {member.bookingBlocked ? (
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isRTL
                    ? "سيتم السماح للعضو بحجز المقاعد مجدداً مع الإبقاء على أي مستحقات مالية مسجلة كما هي."
                    : "Member will be able to book seats again while any recorded dues remain unchanged."}
                </p>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {["تراكم مستحقات مالية", "غياب متكرر عن الحجوزات", "مراجعة إدارية"].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setBlockReason(preset)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 cursor-pointer"
                      >
                        {preset}
                      </button>
                    ))}
                  </div>
                  <textarea
                    rows={3}
                    value={blockReason}
                    onChange={(e) => setBlockReason(e.target.value)}
                    placeholder={isRTL ? "اكتب سبب المنع (سيظهر للطالب)..." : "Write reason (shown to member)..."}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                  />
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={togglingBlock}
                  onClick={() => setBlockModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  {isRTL ? "إلغاء" : "Cancel"}
                </button>
                <button
                  type="button"
                  disabled={togglingBlock}
                  onClick={handleConfirmBlock}
                  className={`flex-1 py-2.5 rounded-xl text-white text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                    member.bookingBlocked
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {togglingBlock ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  <span>
                    {member.bookingBlocked
                      ? isRTL ? "تأكيد رفع المنع" : "Confirm Unblock"
                      : isRTL ? "تأكيد المنع" : "Confirm Block"}
                  </span>
                </button>
              </div>
            </div>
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
