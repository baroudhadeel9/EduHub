"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { getAdminMembersApi } from "@/services/applications";
import { X, LogIn, User, Clock, Tag, FileText, CheckCircle2, Search } from "lucide-react";
import { AttendanceRecord, MemberType } from "./types";

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (record: AttendanceRecord) => Promise<void> | void;
}

interface MemberSuggestion {
  id: number | string;
  name: string;
  phone: string;
  memberType: "student" | "freelancer";
  remainingHours: number;
  status: string;
}

function getCurrentGazaTimeHHmm(): string {
  try {
    return new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Gaza",
    }).format(new Date());
  } catch {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  }
}

function addHoursToHHmm(hhmm: string, hoursToAdd: number): string {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return "16:00";
  const totalMins = Math.min(16 * 60, h * 60 + m + hoursToAdd * 60);
  const outH = String(Math.floor(totalMins / 60)).padStart(2, "0");
  const outM = String(totalMins % 60).padStart(2, "0");
  return `${outH}:${outM}`;
}

function normalizeArabicText(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

export default function CheckInModal({
  isOpen,
  onClose,
  onSubmit,
}: CheckInModalProps) {
  const { t, locale, dir } = useLanguage();
  const isRTL = dir === "rtl" || locale === "ar";
  const m = t.admin?.modal;

  const [name, setName] = useState("");
  const [role, setRole] = useState<MemberType>("student");
  const [checkInTime, setCheckInTime] = useState(() => getCurrentGazaTimeHHmm());
  const [endTime, setEndTime] = useState("");
  const [notes, setNotes] = useState("");

  const [members, setMembers] = useState<MemberSuggestion[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [selectedMember, setSelectedMember] = useState<MemberSuggestion | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Sync exact current Gaza time when modal opens and load registered members once
  useEffect(() => {
    if (!isOpen) return;
    setCheckInTime(getCurrentGazaTimeHHmm());

    if (members.length > 0) return;
    let mounted = true;
    setLoadingMembers(true);
    getAdminMembersApi()
      .then((raw) => {
        if (!mounted || !Array.isArray(raw)) return;
        const mapped: MemberSuggestion[] = raw
          .map((item: Record<string, unknown>) => ({
            id: item.id as number | string,
            name: String(item.name || "").trim(),
            phone: String(item.phone || "").trim(),
            memberType: (item.member_type === "freelancer" || item.type === "freelancer"
              ? "freelancer"
              : "student") as "student" | "freelancer",
            remainingHours: Number(item.remaining_hours ?? item.remainingHours ?? 0),
            status: String(item.status || "active"),
          }))
          .filter((item) => item.name.length > 0 && item.status !== "suspended");
        setMembers(mapped);
      })
      .catch(() => {
        // Non-fatal: manual entry remains available
      })
      .finally(() => {
        if (mounted) setLoadingMembers(false);
      });

    return () => {
      mounted = false;
    };
  }, [isOpen, members.length]);

  const matchingMembers = useMemo(() => {
    if (role === "visitor" || selectedMember) return [];
    const q = normalizeArabicText(name);
    if (!q) {
      return members.slice(0, 6);
    }
    return members
      .filter((item) => {
        const normName = normalizeArabicText(item.name);
        return normName.includes(q) || item.phone.includes(name.trim());
      })
      .slice(0, 8);
  }, [members, name, role, selectedMember]);

  if (!isOpen) return null;

  const handleSelectMember = (member: MemberSuggestion) => {
    setSelectedMember(member);
    setName(member.name);
    setRole(member.memberType);
    setShowSuggestions(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const cleanName = name.trim();
    const firstLetter = cleanName.charAt(0);
    const colors = [
      "bg-[#0c2340]/10 text-[#0c2340]",
      "bg-emerald-100 text-emerald-800",
      "bg-sky-100 text-sky-800",
      "bg-teal-100 text-teal-800",
    ];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    const safeArrival = /^\d{2}:\d{2}$/.test(checkInTime)
      ? checkInTime
      : getCurrentGazaTimeHHmm();
    const formattedSlot =
      endTime && /^\d{2}:\d{2}$/.test(endTime)
        ? `${safeArrival} – ${endTime}`
        : `${safeArrival} (${isRTL ? "حضور مباشر" : "Walk-in"})`;

    const newRecord: AttendanceRecord = {
      id: `ATT-${Date.now()}`,
      userId: selectedMember?.id,
      name: cleanName,
      avatarLetter: firstLetter,
      avatarColor,
      type: role,
      subText:
        notes.trim() ||
        (role === "student"
          ? isRTL
            ? "عضوية دراسية مستمرة"
            : "Active study membership"
          : role === "freelancer"
          ? isRTL
            ? "مكتب مستقل - حضور فوري"
            : "Freelancer desk pass"
          : isRTL
          ? "زائر ليوم واحد - حضور فوري"
          : "Walk-in 1-day visitor"),
      bookingTime: formattedSlot,
      arrivalTime: safeArrival,
      departureTime: isRTL ? "لم تغادر بعد" : "Still in hub",
      actualDuration: isRTL ? "الآن" : "Just now",
      status: "inside",
    };

    await onSubmit(newRecord);
    setName("");
    setSelectedMember(null);
    setEndTime("");
    setNotes("");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 p-6 sm:p-7 animate-in zoom-in-95 duration-200 max-h-[92vh] overflow-y-auto"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 end-5 p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          aria-label={m?.cancelBtn || (isRTL ? "إغلاق" : "Close")}
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 mb-5">
          <div className="w-12 h-12 rounded-2xl bg-[#064e3b]/10 text-[#064e3b] flex items-center justify-center shrink-0">
            <LogIn className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">
              {m?.title || (isRTL ? "تسجيل وصول فوري (حضور جديد)" : "Fast Check-in")}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 font-normal">
              {m?.subtitle ||
                (isRTL
                  ? "اختر عضواً مسجلاً أو أدخل اسم الزائر مع تحديد وقت الدخول بدقة."
                  : "Select a registered member or enter a visitor name with exact time.")}
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Membership Role Type */}
          <div>
            <label htmlFor="checkin-role" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-slate-400" />
              <span>{m?.roleLabel || (isRTL ? "نوع العضوية / الزيارة" : "Membership / Visitor Type")}</span>
            </label>
            <select
              id="checkin-role"
              value={role}
              onChange={(e) => {
                const nextRole = e.target.value as MemberType;
                setRole(nextRole);
                if (nextRole === "visitor") {
                  setSelectedMember(null);
                  setShowSuggestions(false);
                }
              }}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:ring-2 focus:ring-emerald-600 focus:outline-none font-medium"
            >
              <option value="student">{m?.roleStudent || (isRTL ? "طالب جامعي (عضو)" : "University Student")}</option>
              <option value="freelancer">{m?.roleFreelancer || (isRTL ? "مستقل / فريلانسر (عضو)" : "Freelancer / Remote")}</option>
              <option value="visitor">{m?.roleVisitor || (isRTL ? "زائر ليوم واحد" : "1-Day Visitor")}</option>
            </select>
          </div>

          {/* Full Name with Member Autocomplete */}
          <div className="relative">
            <label htmlFor="checkin-name" className="block text-xs font-bold text-slate-700 mb-1 flex items-center justify-between gap-1.5">
              <span className="flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-400" />
                <span>{m?.nameLabel || (isRTL ? "الاسم الكامل" : "Full Name")} *</span>
              </span>
              {role !== "visitor" && loadingMembers && (
                <span className="text-[11px] font-medium text-slate-400">
                  {isRTL ? "جاري تحميل الأعضاء..." : "Loading members..."}
                </span>
              )}
            </label>
            <div className="relative">
              <input
                id="checkin-name"
                type="text"
                required
                autoComplete="off"
                value={name}
                onFocus={() => {
                  if (role !== "visitor") setShowSuggestions(true);
                }}
                onBlur={() => {
                  setTimeout(() => setShowSuggestions(false), 160);
                }}
                onChange={(e) => {
                  setName(e.target.value);
                  if (selectedMember) setSelectedMember(null);
                  if (role !== "visitor") setShowSuggestions(true);
                }}
                placeholder={
                  role === "visitor"
                    ? isRTL
                      ? "اكتب اسم الزائر الكامل..."
                      : "Enter visitor full name..."
                    : m?.namePlaceholder ||
                      (isRTL ? "ابحث باسم العضو أو رقم هاتفه..." : "Search member name or phone...")
                }
                className="w-full ps-9 pe-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
              />
              <Search className="w-4 h-4 text-slate-400 absolute top-3 start-3 pointer-events-none" />
            </div>

            {selectedMember && (
              <div className="mt-1.5 inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  {isRTL
                    ? `مرتبط بحساب العضو (${selectedMember.remainingHours} س متبقية)`
                    : `Linked member (${selectedMember.remainingHours}h remaining)`}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedMember(null)}
                  className="text-emerald-700 hover:text-rose-700 underline ms-1 cursor-pointer"
                >
                  {isRTL ? "إلغاء" : "Unlink"}
                </button>
              </div>
            )}

            {/* Dropdown Suggestions for Registered Members */}
            {showSuggestions && matchingMembers.length > 0 && (
              <div className="absolute z-30 mt-1 w-full bg-white rounded-2xl border border-slate-200 shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                {matchingMembers.map((member) => (
                  <button
                    key={member.id}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      handleSelectMember(member);
                    }}
                    className="w-full px-3.5 py-2.5 text-start hover:bg-emerald-50/70 transition-colors flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 truncate">{member.name}</div>
                      {member.phone && (
                        <div className="text-[11px] text-slate-400 font-mono">{member.phone}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          member.memberType === "freelancer"
                            ? "bg-teal-50 text-teal-800 border border-teal-200"
                            : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                        }`}
                      >
                        {member.memberType === "freelancer"
                          ? isRTL
                            ? "فريلانسر"
                            : "Freelancer"
                          : isRTL
                          ? "طالب"
                          : "Student"}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">
                        {member.remainingHours}h
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Accurate Time Selector (Check-In Minute & Expected End Time) */}
          <div className="rounded-2xl bg-slate-50/80 border border-slate-200/90 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-700" />
                <span>{isRTL ? "تحديد الوقت الدقيق (توقيت غزة)" : "Exact Time Selection (Gaza Time)"}</span>
              </span>
              <button
                type="button"
                onClick={() => setCheckInTime(getCurrentGazaTimeHHmm())}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 rounded-lg transition-colors cursor-pointer"
              >
                {isRTL ? "ضبط على الآن" : "Set to Now"}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="checkin-arrival-time" className="block text-[11px] font-bold text-slate-600 mb-1">
                  {isRTL ? "وقت الدخول الفعلي *" : "Exact Arrival Time *"}
                </label>
                <input
                  id="checkin-arrival-time"
                  type="time"
                  required
                  step={60}
                  value={checkInTime}
                  onChange={(e) => setCheckInTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono font-bold text-slate-800 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="checkin-end-time" className="block text-[11px] font-bold text-slate-600 mb-1">
                  {isRTL ? "نهاية الفترة (اختياري)" : "End Time (Optional)"}
                </label>
                <input
                  id="checkin-end-time"
                  type="time"
                  step={60}
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-mono font-bold text-slate-800 focus:ring-2 focus:ring-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold text-slate-500">
                {isRTL ? "اختصارات سريعة:" : "Quick end:"}
              </span>
              {[
                { label: isRTL ? "+ ساعتان" : "+2h", value: addHoursToHHmm(checkInTime, 2) },
                { label: isRTL ? "+ 3 ساعات" : "+3h", value: addHoursToHHmm(checkInTime, 3) },
                { label: isRTL ? "16:00 (نهاية الدوام)" : "16:00 (Close)", value: "16:00" },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setEndTime(preset.value)}
                  className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                    endTime === preset.value
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-slate-600 border-slate-200 hover:border-emerald-300"
                  }`}
                >
                  {preset.label}
                </button>
              ))}
              {endTime && (
                <button
                  type="button"
                  onClick={() => setEndTime("")}
                  className="px-2 py-0.5 rounded-lg text-[10px] font-bold text-rose-600 hover:bg-rose-50 cursor-pointer"
                >
                  {isRTL ? "مسح" : "Clear"}
                </button>
              )}
            </div>
          </div>

          {/* Additional Notes */}
          <div>
            <label htmlFor="checkin-notes" className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-slate-400" />
              <span>{m?.notesLabel || (isRTL ? "تفاصيل أو ملاحظات إضافية" : "Additional Notes")}</span>
            </label>
            <input
              id="checkin-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={m?.notesPlaceholder || (isRTL ? "مثال: طاولة رقم 4..." : "e.g., Desk #4...")}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {m?.cancelBtn || (isRTL ? "إغلاق" : "Close")}
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 shadow-md transition-all cursor-pointer active:scale-98 flex items-center gap-1.5"
            >
              <LogIn className="w-4 h-4 text-emerald-300" />
              <span>{m?.confirmBtn || (isRTL ? "تأكيد تسجيل الوصول الآن" : "Confirm Check-in")}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
