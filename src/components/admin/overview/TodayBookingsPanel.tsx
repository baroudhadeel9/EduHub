"use client";

import React, { useState, useEffect } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { Clock, CalendarDays, Armchair } from "lucide-react";
import { getAdminOverviewApi, getAdminBookingsApi } from "@/services/applications";
import { formatHour12, getGazaTodayDateString } from "@/utils/dateTime";

export interface TodayBookingItem {
  id?: string | number;
  time?: string;
  name?: string;
  reason?: string;
  desk?: string;
  type?: string;
}

/**
 * Normalize either pre-formatted TodayBookingItem objects or raw Attendance rows
 * returned by VisitorPassController::adminOverview() into safe display items.
 */
export function normalizeTodayOverviewItems(items: unknown[]): TodayBookingItem[] {
  return items.map((raw, idx) => {
    const item = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
    if (typeof item.name === "string" && item.name.trim() && (item.time || item.desk)) {
      return item as unknown as TodayBookingItem;
    }

    const user = (item.user as Record<string, unknown>) || {};
    const visitorPass = (item.visitor_pass as Record<string, unknown>) || {};
    const displayName =
      (typeof user.name === "string" && user.name.trim()) ||
      (typeof visitorPass.full_name === "string" && visitorPass.full_name.trim()) ||
      (typeof item.guest_name === "string" && item.guest_name.trim()) ||
      "مستفيد مسجل";

    const rawCheckIn = typeof item.check_in_at === "string" ? item.check_in_at : "";
    let timeStr = "اليوم";
    if (rawCheckIn) {
      const timeMatch = rawCheckIn.match(/(\d{2}:\d{2})/);
      if (timeMatch?.[1]) {
        timeStr = formatHour12(timeMatch[1]);
      }
    }

    const memberType =
      (typeof item.guest_member_type === "string" && item.guest_member_type) ||
      (typeof item.type === "string" && item.type) ||
      (typeof user.member_type === "string" && user.member_type) ||
      "";
    const typeLabel =
      memberType === "visitor"
        ? "زائر"
        : memberType === "freelancer"
          ? "عمل حر"
          : "طالب";

    return {
      id: (item.id as string | number) || idx + 1,
      name: displayName,
      time: timeStr,
      desk: typeof item.scheduled_slot === "string" && item.scheduled_slot.trim() ? item.scheduled_slot : "حضور مباشر",
      type: typeLabel,
      reason: typeof item.notes === "string" && item.notes.trim() ? item.notes : "حضور مساحة العمل",
    };
  });
}

interface TodayBookingsPanelProps {
  refreshKey?: number;
  preloadedBookings?: TodayBookingItem[];
}

export default function TodayBookingsPanel({
  refreshKey = 0,
  preloadedBookings,
}: TodayBookingsPanelProps) {
  const { t, locale, dir } = useLanguage();
  const isRTL = dir === "rtl" || locale === "ar";
  const o = t.admin?.overview;

  const [fetchedBookings, setFetchedBookings] = useState<TodayBookingItem[]>([]);

  useEffect(() => {
    if (preloadedBookings !== undefined) return;
    async function loadData() {
      try {
        const todayStr = getGazaTodayDateString();
        const [bookingsList, overviewRes] = await Promise.allSettled([
          getAdminBookingsApi(todayStr),
          getAdminOverviewApi(),
        ]);

        const rawBookings =
          bookingsList.status === "fulfilled" && Array.isArray(bookingsList.value)
            ? bookingsList.value
            : [];
        const overviewData =
          overviewRes.status === "fulfilled" && overviewRes.value ? overviewRes.value : null;

        if (rawBookings.length > 0) {
          setFetchedBookings(
            rawBookings.map((b: Record<string, unknown>, idx: number) => {
              const user = (b.user as Record<string, unknown>) || {};
              const userName =
                (user.name as string) || (b.userName as string) || (b.name as string) || "عضو مسجل";
              const start = (b.start_time as string) || (b.startTime as string) || "";
              const end = (b.end_time as string) || (b.endTime as string) || "";
              const timeStr = start && end ? `${formatHour12(start)} – ${formatHour12(end)}` : "اليوم";
              const memberType = (user.member_type as string) || (b.member_type as string);

              const seatNum = (b.seat_number as number) || ((b.seat as Record<string, unknown>)?.seat_number as number);
              const seatLabel = (b.seat_label as string) || ((b.seat as Record<string, unknown>)?.label as string);
              const seatCode = (b.seat_code as string) || ((b.seat as Record<string, unknown>)?.code as string);
              const deskDisplay = seatLabel || (seatNum ? `مقعد ${seatNum}${seatCode ? ` (${seatCode})` : ""}` : `حجز #${b.id || idx + 1}`);

              return {
                id: (b.id as string | number) || idx + 1,
                name: userName,
                time: timeStr,
                desk: deskDisplay,
                type: memberType === "freelancer" ? "عمل حر" : "طالب",
                reason: (b.notes as string) || "حجز مقعد دراسة/عمل",
              };
            })
          );
        } else if (overviewData?.todayBookings && overviewData.todayBookings.length > 0) {
          setFetchedBookings(normalizeTodayOverviewItems(overviewData.todayBookings));
        } else {
          setFetchedBookings([]);
        }
      } catch (err) {
        console.warn("Could not load today bookings:", err);
      }
    }
    loadData();
  }, [refreshKey, preloadedBookings]);

  const bookings = preloadedBookings ?? fetchedBookings;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs">
      {/* Sleek Minimal Header */}
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-[#0c2340] tracking-tight">
              {o?.todayBookings || (isRTL ? "حجوزات اليوم" : "Today's Bookings")}
            </h2>
            <p className="text-xs text-slate-400">
              {isRTL ? "مواعيد المساحة المشتركة والاجتماعات المجدولة" : "Scheduled coworking seats"}
            </p>
          </div>
        </div>

        <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
          {bookings.length} {isRTL ? "حجوزات" : "Bookings"}
        </span>
      </div>

      {/* Bookings Content */}
      <div className="pt-4">
        {bookings.length === 0 ? (
          <div className="py-7 px-4 rounded-xl bg-slate-50/70 border border-slate-200/60 text-center space-y-1.5">
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-400 mx-auto flex items-center justify-center shadow-2xs">
              <Clock className="w-4 h-4" />
            </div>
            <p className="text-xs sm:text-sm font-bold text-slate-700">
              {isRTL ? "لا توجد حجوزات مجدولة لهذا اليوم حتى الآن" : "No bookings scheduled for today"}
            </p>
            <p className="text-[11px] text-slate-400">
              {isRTL
                ? "أي حجز جديد يتم تأكيده سيظهر هنا تلقائياً."
                : "New confirmed reservations will appear here automatically."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {bookings.map((b, idx) => {
              const isStudent = b.type?.includes("طالب") || b.type?.toLowerCase().includes("student");
              const badgeClass = isStudent
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-teal-50 text-teal-700 border-teal-200";

              return (
                <div
                  key={b.id || idx}
                  className="p-3.5 rounded-xl bg-slate-50/70 hover:bg-white border border-slate-200/80 hover:border-emerald-300 hover:shadow-2xs transition-all flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 line-clamp-1">{b.name}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border shrink-0 ${badgeClass}`}>
                      {b.type || (isRTL ? "عضو" : "Member")}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <div className="flex items-center gap-1 font-mono text-[11px] text-emerald-700 font-bold">
                      <Clock className="w-3 h-3" />
                      <span>{b.time}</span>
                    </div>
                    <span className="flex items-center gap-1 text-[11px] text-slate-400">
                      <Armchair className="w-3 h-3" />
                      <span>{b.desk}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
