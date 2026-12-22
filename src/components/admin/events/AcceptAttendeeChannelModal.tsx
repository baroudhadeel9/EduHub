"use client";

import React from "react";
import { EventAttendee } from "@/services/events";
import {
  CheckCircle2,
  Mail,
  MessageSquare,
  Send,
  X,
} from "lucide-react";

interface AcceptAttendeeChannelModalProps {
  attendee: EventAttendee | null;
  isRTL: boolean;
  onClose: () => void;
  onConfirm: (options: { sendEmail: boolean; sendSms: boolean }) => void;
}

export default function AcceptAttendeeChannelModal({
  attendee,
  isRTL,
  onClose,
  onConfirm,
}: AcceptAttendeeChannelModalProps) {
  if (!attendee) return null;

  const hasPhone = Boolean(attendee.phone && attendee.phone.trim());
  const hasEmail = Boolean(attendee.email && attendee.email.trim());

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black text-slate-950 truncate">
                {isRTL ? "تأكيد قبول المشترك" : "Confirm Acceptance"}
              </h3>
              <p className="text-[11px] text-slate-500 font-semibold truncate">
                {attendee.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isRTL ? "إغلاق" : "Close"}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-xs sm:text-sm font-bold text-slate-700">
            {isRTL
              ? "هل تريد إرسال رسالة SMS بالقبول أم إرساله عبر الإيميل؟"
              : "How would you like to notify this attendee of acceptance?"}
          </p>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              disabled={!hasPhone}
              onClick={() => onConfirm({ sendEmail: false, sendSms: true })}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                <span>{isRTL ? "قبول وإرسال رسالة SMS" : "Accept & Send SMS"}</span>
              </span>
              <span className="text-[11px] opacity-90 dir-ltr">
                {attendee.phone || (isRTL ? "لا يوجد رقم" : "No phone")}
              </span>
            </button>

            <button
              type="button"
              disabled={!hasEmail}
              onClick={() => onConfirm({ sendEmail: true, sendSms: false })}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold transition-all cursor-pointer disabled:cursor-not-allowed"
            >
              <span className="flex items-center gap-2">
                <Mail className="w-4 h-4" />
                <span>{isRTL ? "قبول وإرسال إيميل (Brevo)" : "Accept & Send Email"}</span>
              </span>
              <span className="text-[11px] opacity-90 truncate max-w-[160px] dir-ltr">
                {attendee.email || (isRTL ? "لا يوجد إيميل" : "No email")}
              </span>
            </button>

            {hasPhone && hasEmail && (
              <button
                type="button"
                onClick={() => onConfirm({ sendEmail: true, sendSms: true })}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-bold transition-all cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isRTL ? "قبول وإرسال SMS + إيميل معاً" : "Accept & Send Both (SMS + Email)"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onConfirm({ sendEmail: false, sendSms: false })}
              className="w-full px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all cursor-pointer"
            >
              {isRTL ? "قبول فقط بدون إرسال إشعار" : "Accept Only (No Notification)"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
