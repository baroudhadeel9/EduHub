"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useLanguage } from "@/context/LanguageContext";
import AdminSidebar from "@/components/admin/AdminSidebar";
import OverviewHeader from "@/components/admin/overview/OverviewHeader";
import QuickActionsBar from "@/components/admin/overview/QuickActionsBar";
import OverviewTopCards, { OverviewTopCardsData } from "@/components/admin/overview/OverviewTopCards";
import TodayBookingsPanel, {
  TodayBookingItem,
  normalizeTodayOverviewItems,
} from "@/components/admin/overview/TodayBookingsPanel";
import { formatHour12 } from "@/utils/dateTime";
import { AttendanceRecord } from "@/components/admin/types";
import {
  getAdminOverviewApi,
  getAdminBookingsApi,
  createManualAttendanceApi,
} from "@/services/applications";

const CheckInModal = dynamic(() => import("@/components/admin/CheckInModal"), { ssr: false });
const AdminQuickBookingModal = dynamic(() => import("@/components/admin/overview/AdminQuickBookingModal"), { ssr: false });

function getGazaTodayString(): string {
  try {
    return new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Gaza",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
  } catch {
    return new Date().toISOString().split("T")[0];
  }
}

export default function AdminOverviewPage() {
  const { t, dir } = useLanguage();
  const isRTL = dir === "rtl";
  const o = t.admin?.overview;

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCheckInOpen, setIsCheckInOpen] = useState(false);
  const [isQuickBookingOpen, setIsQuickBookingOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const [topCards, setTopCards] = useState<OverviewTopCardsData>({
    pendingApplications: 0,
    pendingVisitors: 0,
    insideAttendees: 0,
  });
  const [todayBookings, setTodayBookings] = useState<TodayBookingItem[]>([]);

  useEffect(() => {
    let active = true;
    async function loadDashboardData() {
      try {
        const todayStr = getGazaTodayString();
        const [overviewRes, bookingsRes] = await Promise.allSettled([
          getAdminOverviewApi(refreshKey > 0),
          getAdminBookingsApi(todayStr),
        ]);
        if (!active) return;

        const overviewData = overviewRes.status === "fulfilled" ? overviewRes.value : null;
        if (overviewData?.topCards) {
          setTopCards({
            pendingApplications: overviewData.topCards.pendingApplications || 0,
            pendingVisitors: overviewData.topCards.pendingVisitors || 0,
            insideAttendees: overviewData.topCards.insideAttendees || 0,
          });
        }

        const rawBookings =
          bookingsRes.status === "fulfilled" && Array.isArray(bookingsRes.value)
            ? bookingsRes.value
            : [];

        if (rawBookings.length > 0) {
          setTodayBookings(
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
              const deskDisplay =
                seatLabel ||
                (seatNum ? `مقعد ${seatNum}${seatCode ? ` (${seatCode})` : ""}` : `حجز #${b.id || idx + 1}`);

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
          setTodayBookings(normalizeTodayOverviewItems(overviewData.todayBookings));
        } else {
          setTodayBookings([]);
        }
      } catch (err) {
        console.warn("Could not load overview dashboard:", err);
      }
    }

    loadDashboardData();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const handleFastCheckIn = async (record: AttendanceRecord) => {
    try {
      const checkInTime =
        record.arrivalTime && /^\d{2}:\d{2}$/.test(record.arrivalTime) ? record.arrivalTime : undefined;
      await createManualAttendanceApi({
        userId: record.userId,
        name: record.name,
        type: record.type,
        subText: record.subText,
        bookingTime: record.bookingTime,
        checkInTime,
      });
      setRefreshKey((k) => k + 1);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      alert(msg || "تعذر تسجيل الحضور.");
    }
  };

  return (
    <div
      dir={dir}
      className="min-h-screen bg-[#f8fafc] text-slate-800 antialiased selection:bg-emerald-600 selection:text-white"
    >
      {/* Sidebar Navigation */}
      <AdminSidebar
        currentTab="overview"
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div
        className={`min-h-screen transition-all duration-300 ${
          isRTL ? "lg:mr-72" : "lg:ml-72"
        }`}
      >
        <main className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 sm:space-y-8">
          {/* Header */}
          <OverviewHeader
            onOpenMobileMenu={() => setMobileMenuOpen(true)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />

          {/* ── 1. Smart Quick Actions Bar & Pending Tasks Alert ── */}
          <QuickActionsBar
            onOpenCheckIn={() => setIsCheckInOpen(true)}
            onOpenQuickBooking={() => setIsQuickBookingOpen(true)}
            pendingApplications={topCards.pendingApplications}
            pendingVisitors={topCards.pendingVisitors}
          />

          {/* Top 3 Statistic & Action Cards */}
          <OverviewTopCards preloadedTopCards={topCards} />

          {/* Live Today's Bookings from Database */}
          <div>
            <TodayBookingsPanel preloadedBookings={todayBookings} />
          </div>

          {/* Bottom System Footer */}
          <footer className="text-center pt-8 pb-8 text-xs text-slate-400 font-medium">
            {o?.footer ||
              (isRTL
                ? "لوحة التحكم الإدارية لمركز غزة التعليمي (EduHub) © 2026. جميع الحقوق محفوظة."
                : "EduHub Central Management System © 2026. All rights reserved.")}
          </footer>
        </main>
      </div>

      {/* ── Modals: Fast Check-In & Quick Booking ── */}
      <CheckInModal
        isOpen={isCheckInOpen}
        onClose={() => setIsCheckInOpen(false)}
        onSubmit={handleFastCheckIn}
      />

      <AdminQuickBookingModal
        isOpen={isQuickBookingOpen}
        onClose={() => setIsQuickBookingOpen(false)}
        onSuccess={() => setRefreshKey((k) => k + 1)}
      />
    </div>
  );
}
