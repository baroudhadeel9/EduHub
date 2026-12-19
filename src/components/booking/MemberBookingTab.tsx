"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/context/LanguageContext";
import { MemberBooking } from "./types";
import { getRoomsOverviewApi, RoomItem, SeatItem } from "@/services/roomSeats";
import MemberBookingsList from "./member/MemberBookingsList";
import MemberLoginForm from "./member/MemberLoginForm";
import MemberQuotaHeader from "./member/MemberQuotaHeader";
import MemberBookingForm from "./member/MemberBookingForm";

const ChangePasswordModal = dynamic(() => import("./member/ChangePasswordModal"), { ssr: false });
const MemberAchievementsTab = dynamic(() => import("./member/MemberAchievementsTab"), { ssr: false });
const MemberSupportTab = dynamic(() => import("./member/MemberSupportTab"), { ssr: false });
import {
  memberLoginApi,
  ApiError,
  createMemberBookingApi,
  cancelMemberBookingApi,
  MemberData,
  setMemberAuthSession,
  getMemberAuthSession,
  clearMemberAuthSession,
  getMemberBookingsApi,
  getMemberQuotaApi,
  setAdminAuthSession,
} from "@/services/applications";
import { resolveSafeAdminRedirectTarget } from "@/components/admin/adminAuthFlow";

interface MemberBookingTabProps {
  onApplyNewMember: () => void;
}

const mergeQuotaIntoMember = (prev: MemberData, q: Record<string, unknown>): MemberData => {
  const allocated = (q.allocated_hours as number | undefined) ?? prev.monthlyLimit;
  const used = (q.used_hours as number | undefined) ?? prev.hoursUsed;
  return {
    ...prev,
    hoursUsed: used,
    monthlyLimit: allocated,
    hoursRemaining: (q.remaining_hours as number | undefined) ?? Math.max(0, allocated - used),
    extraHours: (q.extra_hours as number | undefined) ?? prev.extraHours,
    dueAmount: (q.extra_amount_due as number | undefined) ?? prev.dueAmount,
    renewalDate: (q.renewal_date as string | undefined) ?? prev.renewalDate,
    renewalDay: (q.renewal_day as number | undefined) ?? prev.renewalDay,
    daysUntilRenewal: (q.days_until_renewal as number | undefined) ?? prev.daysUntilRenewal,
    weeklyLimit: (q.weekly_allocated_hours as number | undefined) ?? prev.weeklyLimit,
    weeklyUsed: (q.weekly_used_hours as number | undefined) ?? prev.weeklyUsed,
    weeklyRemaining: (q.weekly_remaining_hours as number | undefined) ?? prev.weeklyRemaining,
    currentWeek: (q.current_week as number | undefined) ?? prev.currentWeek,
    totalWeeks: (q.total_weeks as number | undefined) ?? prev.totalWeeks,
    weekStartDate: (q.week_start_date as string | undefined) ?? prev.weekStartDate,
    weekEndDate: (q.week_end_date as string | undefined) ?? prev.weekEndDate,
    daysUntilWeekReset: (q.days_until_week_reset as number | undefined) ?? prev.daysUntilWeekReset,
    isStopped: (q.is_stopped as boolean | undefined) ?? prev.isStopped,
    isDuesLocked: (q.is_dues_locked as boolean | undefined) ?? prev.isDuesLocked,
    isDuesOverride: (q.is_dues_override as boolean | undefined) ?? prev.isDuesOverride,
    hasUnpaidDues: (q.has_unpaid_dues as boolean | undefined) ?? prev.hasUnpaidDues,
    bookingBlocked: (q.booking_blocked as boolean | undefined) ?? prev.bookingBlocked,
    bookingBlockReason:
      q.booking_block_reason !== undefined
        ? (q.booking_block_reason as string | null)
        : prev.bookingBlockReason,
    isRenewalDue: (q.is_renewal_due as boolean | undefined) ?? prev.isRenewalDue,
    weeklyBreakdown: Array.isArray(q.weekly_breakdown)
      ? (q.weekly_breakdown as MemberData["weeklyBreakdown"])
      : prev.weeklyBreakdown,
    paymentInstructions: (q.payment_instructions as MemberData["paymentInstructions"]) ?? prev.paymentInstructions,
    latestPaymentProof:
      q.latest_payment_proof !== undefined
        ? (q.latest_payment_proof as MemberData["latestPaymentProof"])
        : prev.latestPaymentProof,
  };
};

const getLocalFormattedDate = (offsetDays = 0) => {
  const d = new Date();
  if (offsetDays !== 0) {
    d.setDate(d.getDate() + offsetDays);
  }
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const cleanBookingDate = (dateStr?: string): string => {
  if (!dateStr) return "";
  const s = String(dateStr).trim();
  if (s.includes("T")) return s.split("T")[0];
  if (s.includes(" ")) return s.split(" ")[0];
  return s.replace(/\.0+Z?$/i, "").replace(/Z$/i, "");
};

const formatHour12 = (timeStr?: string): string => {
  if (!timeStr) return "";
  const clean = String(timeStr).trim().replace(/[A-Za-z]/g, "");
  const parts = clean.split(":");
  let hour = parseInt(parts[0], 10);
  if (isNaN(hour)) return timeStr;
  const minute = parts[1] && parts[1].length >= 2 ? parts[1].slice(0, 2) : "00";
  const period = hour >= 12 ? "م" : "ص";
  if (hour > 12) hour -= 12;
  if (hour === 0) hour = 12;
  return minute === "00" ? `${hour} ${period}` : `${hour}:${minute} ${period}`;
};

const mapRawBookingToMemberBooking = (b: Record<string, unknown>): MemberBooking => {
  const bId = String(b.id || b.booking_code || "");
  const startRaw = String(b.startTime || b.start_time || "09:00");
  const endRaw = String(b.endTime || b.end_time || "16:00");
  const duration = Number(b.hours_count ?? b.durationHours ?? b.duration_hours ?? 8);
  const rawDate = String(b.date || b.booking_date || "");
  const cleanDate = rawDate.length >= 10 ? rawDate.substring(0, 10) : rawDate;

  const seatNum = (b.seatNumber ?? b.seat_number ?? (b.seat as Record<string, unknown>)?.seat_number) as number | undefined;
  const seatLbl = (b.seatLabel ?? b.seat_label ?? (b.seat as Record<string, unknown>)?.label) as string | undefined;
  const seatCd = (b.seatCode ?? b.seat_code ?? (b.seat as Record<string, unknown>)?.code) as string | undefined;
  const rmName = (b.roomName ?? b.room_name ?? (b.room as Record<string, unknown>)?.name_ar) as string | undefined;

  const rawStatus = String(b.status || "confirmed");
  const attStatus = String(
    b.attendance_status ||
    b.attendanceStatus ||
    (rawStatus === "attended" ? "attended" : rawStatus === "inside" ? "inside" : rawStatus === "no_show" ? "no_show" : rawStatus === "cancelled" ? "cancelled" : "confirmed")
  );

  return {
    id: bId,
    date: cleanDate,
    startTime: startRaw.substring(0, 5),
    endTime: endRaw.substring(0, 5),
    durationHours: duration,
    status: attStatus,
    notes: String(b.notes || ""),
    canCancel: b.can_cancel !== undefined ? Boolean(b.can_cancel) : (rawStatus === "confirmed" && attStatus === "confirmed"),
    seatNumber: seatNum ? Number(seatNum) : undefined,
    seatLabel: seatLbl ? String(seatLbl) : undefined,
    seatCode: seatCd ? String(seatCd) : undefined,
    roomName: rmName ? String(rmName) : undefined,
    dayName: (b.day_name || b.dayName) as string | undefined,
    bookingDateFormatted: (b.booking_date_formatted || b.bookingDateFormatted) as string | undefined,
    attendanceStatus: attStatus,
    statusBadge: (b.status_badge || b.statusBadge || attStatus) as string,
    statusLabel: (b.status_label || b.statusLabel) as string | undefined,
    attendanceSummary: (b.attendance_summary || b.attendanceSummary) as string | undefined,
    checkInTime: (b.check_in_time || b.checkInTime) as string | undefined,
    checkOutTime: (b.check_out_time || b.checkOutTime) as string | undefined,
    recordedHours: b.recorded_hours !== undefined ? Number(b.recorded_hours) : (b.recordedHours !== undefined ? Number(b.recordedHours) : undefined),
    cancellationReason: (b.cancellation_reason || b.cancellationReason) as string | undefined,
  };
};

export default function MemberBookingTab({ onApplyNewMember }: MemberBookingTabProps) {
  const router = useRouter();
  const { t, locale } = useLanguage();
  const isRTL = locale === "ar";
  const bp = t.bookingPortal;

  // 1. MEMBER STATE (Active Member Login, Balance & Direct Booking)
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [memberEmail, setMemberEmail] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  const [memberData, setMemberData] = useState<MemberData | null>(null);
  const [authToken, setAuthToken] = useState<string>("");

  // Member monthly hours limit
  const monthlyLimit = memberData?.monthlyLimit ?? 35;
  const dailyLimit = memberData?.dailyLimit ?? 8;

  // Active bookings list
  const [bookings, setBookings] = useState<MemberBooking[]>([]);

  // Calculate used and remaining hours
  const hoursUsed = memberData?.hoursUsed ?? 0;
  const hoursRemaining = memberData?.hoursRemaining ?? Math.max(0, monthlyLimit - hoursUsed);

  // Day-based Booking Form State for Active Member
  const [memberSubView, setMemberSubView] = useState<"book" | "my_bookings" | "achievements" | "support">("book");
  const [todayStr, setTodayStr] = useState<string>("");
  const [bookingDate, setBookingDate] = useState<string>("");
  const [bookingNotes, setBookingNotes] = useState("");
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [bookingWarning, setBookingWarning] = useState<string | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState<string | null>(null);

  // Interactive Seat Selection State (Desks 1 to 20)
  const [selectedSeat, setSelectedSeat] = useState<SeatItem | null>(null);
  const [availableRooms, setAvailableRooms] = useState<RoomItem[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null);
  const [loadingSeats, setLoadingSeats] = useState<boolean>(false);
  const [maxBookingDateStr, setMaxBookingDateStr] = useState<string>("");
  const [windowNotice, setWindowNotice] = useState<string>("");

  // Dynamic Shift & Hourly Time-Slot Sharing State
  const [bookingStartTime, setBookingStartTime] = useState<string>("09:00");
  const [bookingEndTime, setBookingEndTime] = useState<string>("16:00");

  // Change password modal state
  const [changePassOpen, setChangePassOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    Promise.resolve().then(() => {
      if (!isMounted) return;
      const nowLocal = new Date();
      // Next week opens Thursday at 21:00 (+2 days -> Saturday); Friday is closed (+1 day -> Saturday)
      const isThuEvening = nowLocal.getDay() === 4 && nowLocal.getHours() >= 21;
      const defaultOffset = nowLocal.getDay() === 5 ? 1 : (isThuEvening ? 2 : 0);
      const initialDate = getLocalFormattedDate(defaultOffset);
      setTodayStr(initialDate);
      setBookingDate(initialDate);

      // ── Restore active member session on page refresh (F5) via HttpOnly cookie + metadata ──
      const session = getMemberAuthSession();
      if (session && session.member) {
        setMemberData(session.member);
        setIsLoggedIn(true);

        if (session.member.bookings && session.member.bookings.length > 0) {
          setBookings(
            session.member.bookings.map((b) =>
              mapRawBookingToMemberBooking(b as unknown as Record<string, unknown>)
            )
          );
        }

        const handleAuthExpired = () => {
          void clearMemberAuthSession();
          setIsLoggedIn(false);
          setAuthToken("");
          setMemberData(null);
          setBookings([]);
          setLoginError(
            isRTL
              ? "انتهت صلاحية جلسة تسجيل الدخول السابقة لأسباب أمنية. يرجى كتابة كلمة المرور لتسجيل الدخول ومزامنة رصيد ساعاتك وحجوزاتك."
              : "Your previous session has expired. Please log in again to sync your hours and bookings."
          );
        };

        // Silently sync latest bookings with full attendance from backend via HttpOnly cookie
        getMemberBookingsApi()
          .then((freshBookings) => {
            if (!isMounted || !Array.isArray(freshBookings)) return;
            setBookings(
              freshBookings.map((b: unknown) =>
                mapRawBookingToMemberBooking((b || {}) as Record<string, unknown>)
              )
            );
          })
          .catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) {
              if (isMounted) handleAuthExpired();
            }
          });

        // Silently sync latest quota & hours from backend so used_hours is always 100% fresh!
        getMemberQuotaApi()
          .then((quotaRes) => {
            if (!isMounted || !quotaRes || !quotaRes.quota) return;
            const q = quotaRes.quota as Record<string, unknown>;
            setMemberData((prev) => {
              if (!prev) return prev;
              const updated = mergeQuotaIntoMember(prev, q);
              void setMemberAuthSession({ member: updated });
              return updated;
            });
          })
          .catch((err: unknown) => {
            if (err instanceof ApiError && err.status === 401) {
              if (isMounted) handleAuthExpired();
            }
          });
      }
    });
    return () => {
      isMounted = false;
    };
  }, []);

  // Fetch available rooms & seats whenever bookingDate or member changes (Direct server consumer)
  useEffect(() => {
    if (!isLoggedIn || !bookingDate) return;
    let isCancelled = false;

    setLoadingSeats(true);
    setBookingError(null);

    getRoomsOverviewApi(bookingDate, undefined, memberData?.gender, undefined, bookingStartTime, bookingEndTime)
      .then((res) => {
        if (isCancelled) return;

        // 1. Sync server-calculated booking window limits & notice
        if (res.booking_window) {
          if (res.booking_window.min_date) {
            setTodayStr(res.booking_window.min_date);
            if (bookingDate < res.booking_window.min_date) {
              setBookingDate(res.booking_window.min_date);
              return;
            }
          }
          if (res.booking_window.max_date) setMaxBookingDateStr(res.booking_window.max_date);
          if (res.booking_window.message) setWindowNotice(res.booking_window.message);
          if (res.booking_window.is_friday) {
            setBookingError(
              isRTL
                ? "عذراً، يوم الجمعة عطلة رسمية في مركز EduHub والمقر مغلق. يمكنك الحجز مباشرة ليوم السبت أو أي يوم من السبت إلى الخميس."
                : "Friday is the official weekly day-off. You can book for Saturday or any day Saturday–Thursday."
            );
            setAvailableRooms([]);
            return;
          }
        }

        // 2. Populate available rooms & seats
        if (res.rooms && res.rooms.length > 0) {
          setAvailableRooms(res.rooms);
          setSelectedRoomId((prev) => {
            if (prev && res.rooms.some((r) => r.id === prev)) return prev;
            return res.rooms[0].id;
          });
          // Update selected seat if already picked
          setSelectedSeat((prevSeat) => {
            if (!prevSeat) return null;
            for (const r of res.rooms) {
              const match = r.seats.find((s) => s.id === prevSeat.id);
              if (match && (match.is_available || match.can_book_remaining)) {
                return match;
              }
            }
            return null;
          });
        }
      })
      .catch((err: unknown) => {
        if (isCancelled) return;
        const msg = err instanceof Error ? err.message : "";
        if (err instanceof ApiError && err.status === 401) {
          void clearMemberAuthSession();
          setIsLoggedIn(false);
          setAuthToken("");
          setMemberData(null);
          setBookings([]);
          setLoginError(
            isRTL
              ? "انتهت صلاحية جلسة تسجيل الدخول السابقة لأسباب أمنية. يرجى إدخال كلمة المرور لتسجيل الدخول ومزامنة رصيد ساعاتك وحجوزاتك."
              : "Your previous session has expired. Please log in again to sync your hours and bookings."
          );
          return;
        }
        if (msg) setBookingError(msg);
      })
      .finally(() => {
        if (!isCancelled) setLoadingSeats(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [bookingDate, bookingStartTime, bookingEndTime, isLoggedIn, memberData?.gender, authToken, isRTL]);

  // Handle member login
  const handleLogin = async (emailInput: string, passwordInput: string) => {
    setLoginError(null);

    if (!emailInput.trim() || !passwordInput.trim()) {
      setLoginError(
        isRTL
          ? "يرجى إدخال البريد الإلكتروني أو رقم الهاتف وكلمة المرور."
          : "Please enter your email or phone and password."
      );
      return;
    }

    setLoginLoading(true);
    try {
      const res = await memberLoginApi(emailInput.trim(), passwordInput);

      // ── Single Unified Login: If authenticated user is Admin, redirect to /admin ──
      const userRole = res.user?.role || (res.member as unknown as { role?: string })?.role;
      if (userRole === "admin") {
        await setAdminAuthSession({
          token: res.token,
          admin: {
            id: Number(res.user?.id || res.member?.id || 1),
            name: res.user?.name || res.member?.name || "مدير النظام",
            email: res.user?.email || res.member?.email || memberEmail,
            role: "admin",
          },
        });
        const rawRedirect =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("redirect")
            : null;
        router.push(resolveSafeAdminRedirectTarget(rawRedirect));
        return;
      }

      // Persist member session (HttpOnly cookie + profile metadata) before subsequent API calls
      await setMemberAuthSession({ token: res.token, member: res.member });
      setAuthToken("");
      setMemberData(res.member);
      setIsLoggedIn(true);

      // Silently sync latest live quota from backend immediately upon login
      getMemberQuotaApi()
        .then((quotaRes) => {
          if (!quotaRes?.quota) return;
          const q = quotaRes.quota as Record<string, unknown>;
          setMemberData((prev) => {
            if (!prev) return prev;
            const updated = mergeQuotaIntoMember(prev, q);
            void setMemberAuthSession({ member: updated });
            return updated;
          });
        })
        .catch(() => { });

      if (res.member.bookings && res.member.bookings.length > 0) {
        setBookings(
          res.member.bookings.map((b) =>
            mapRawBookingToMemberBooking(b as unknown as Record<string, unknown>)
          )
        );
      } else {
        setBookings([]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      setLoginError(
        msg ||
        (isRTL
          ? "البريد الإلكتروني أو كلمة المرور غير صحيحة، أو لم يتم اعتماد عضويتك بعد."
          : "Invalid credentials or membership not approved yet.")
      );
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/proxy/auth/logout", {
        method: "POST",
        headers: { "X-Auth-Scope": "member" },
        credentials: "same-origin",
        signal: AbortSignal.timeout(4000),
      });
    } catch {
      // Proceed with local cleanup even if logout network call times out
    }
    await clearMemberAuthSession();
    setIsLoggedIn(false);
    setAuthToken("");
    setMemberData(null);
    setBookings([]);
    setBookingError(null);
    setBookingSuccess(null);
  };

  // Handle day-based booking submit
  const handleMemberBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    setBookingWarning(null);
    setBookingSuccess(null);

    if (!selectedSeat) {
      setBookingError(
        isRTL
          ? "يرجى اختيار مقعدك المفضل من قائمة المقاعد المتاحة أدناه لإتمام الحجز."
          : "Please select your preferred desk from the available desks below to complete your booking."
      );
      return;
    }

    setBookingLoading(true);
    try {
      if (isLoggedIn) {
        const durationHours = Math.max(
          1,
          parseInt(bookingEndTime.split(":")[0]) - parseInt(bookingStartTime.split(":")[0])
        );

        const res = await createMemberBookingApi(undefined, {
          date: bookingDate,
          startTime: bookingStartTime,
          endTime: bookingEndTime,
          durationHours,
          notes: bookingNotes,
          seat_id: selectedSeat?.id,
          room_id: selectedRoomId || undefined,
        });

        const b = res.booking || res.data || {};
        const bId = String(b.id || b.booking_code || `BK-${Date.now().toString().slice(-4)}`);

        const seatObj = (b.seat as Record<string, unknown>) || {};
        const roomObj = (b.room as Record<string, unknown>) || {};
        const assignedSeatNum = selectedSeat?.seat_number || (seatObj.seat_number as number | undefined);
        const assignedSeatLabel = selectedSeat?.label || (seatObj.label as string | undefined) || (assignedSeatNum ? `مقعد ${assignedSeatNum}` : undefined);
        const assignedSeatCode = selectedSeat?.code || (seatObj.code as string | undefined);
        const assignedRoomName = (roomObj.name_ar as string | undefined) || (selectedRoomId ? availableRooms.find(r => r.id === selectedRoomId)?.name_ar : undefined);

        const newBooking: MemberBooking = {
          id: bId,
          date: b.date || bookingDate,
          startTime: bookingStartTime,
          endTime: bookingEndTime,
          durationHours: durationHours,
          status: "confirmed",
          notes: b.notes || "",
          canCancel: true,
          seatNumber: assignedSeatNum,
          seatLabel: assignedSeatLabel,
          seatCode: assignedSeatCode,
          roomName: assignedRoomName,
          attendanceStatus: "confirmed",
          statusBadge: "confirmed",
          statusLabel: isRTL ? "حجز مؤكد — بانتظار حضورك" : "Confirmed — Awaiting Visit",
          attendanceSummary: isRTL ? "حجز مقعد مجدول وبانتظار تسجيل الوصول لدى الاستقبال" : "Scheduled desk reservation",
        };

        setBookings((prev) => [newBooking, ...prev]);

        // Refresh rooms overview so the seat map immediately shows updated availability
        getRoomsOverviewApi(bookingDate, undefined, memberData?.gender, undefined, bookingStartTime, bookingEndTime)
          .then((overviewRes) => {
            if (overviewRes && overviewRes.rooms) {
              setAvailableRooms(overviewRes.rooms);
            }
          })
          .catch(() => { });

        if (res.warning) {
          setBookingWarning(res.warning);
        }

        const seatLabel = selectedSeat ? selectedSeat.label : (isRTL ? "مقعد دراسي مخصص" : "Assigned desk");
        setBookingSuccess(
          isRTL
            ? `تم تأكيد حجزك بنجاح (${seatLabel}) لتاريخ (${cleanBookingDate(newBooking.date)}) للفترة (${formatHour12(bookingStartTime)} – ${formatHour12(bookingEndTime)})!`
            : `Booking confirmed successfully (${seatLabel}) for ${cleanBookingDate(newBooking.date)} (${formatHour12(bookingStartTime)} – ${formatHour12(bookingEndTime)})!`
        );
        setSelectedSeat(null);
        setBookingNotes("");

        getMemberQuotaApi()
          .then((quotaRes) => {
            if (quotaRes?.quota) {
              const q = quotaRes.quota as Record<string, unknown>;
              setMemberData((prev) => {
                if (!prev) return prev;
                const updated = mergeQuotaIntoMember(prev, q);
                void setMemberAuthSession({ member: updated });
                return updated;
              });
            }
          })
          .catch(() => { });
      } else {
        throw new Error(
          isRTL
            ? "جلسة الدخول غير صالحة. يرجى تسجيل الدخول مجدداً لإتمام الحجز من السيرفر."
            : "Session invalid. Please sign in again to book from the server."
        );
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      setBookingError(msg || (isRTL ? "فشل تأكيد الحجز." : "Failed to confirm booking."));
    } finally {
      setBookingLoading(false);
    }
  };

  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
  const cancellingLockRef = useRef<string | null>(null);

  // Cancel booking handler (protected against duplicate clicks)
  const handleCancelBooking = async (bookingId: string) => {
    if (cancellingLockRef.current === bookingId) return;
    cancellingLockRef.current = bookingId;
    setCancellingBookingId(bookingId);
    try {
      if (isLoggedIn) {
        const res = await cancelMemberBookingApi(undefined, bookingId);
        if (res.member) {
          setMemberData(res.member);
          void setMemberAuthSession({ member: res.member });
        } else if (memberData) {
          const updatedMember: MemberData = {
            ...memberData,
            bookings: memberData.bookings.map((b) =>
              b.id === bookingId ? { ...b, status: "cancelled" } : b
            ),
          };
          setMemberData(updatedMember);
          void setMemberAuthSession({ member: updatedMember });
        }
      }
      setBookings((prev) =>
        prev.map((b) =>
          b.id === bookingId
            ? {
              ...b,
              status: "cancelled",
              attendanceStatus: "cancelled",
              statusBadge: "cancelled",
              statusLabel: isRTL ? "ملغي" : "Cancelled",
              attendanceSummary: isRTL ? "تم إلغاء الحجز بواسطة العضو" : "Cancelled by member",
              canCancel: false,
            }
            : b
        )
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      setBookingError(msg || (isRTL ? "تعذر إلغاء الحجز." : "Failed to cancel booking."));
    } finally {
      cancellingLockRef.current = null;
      setCancellingBookingId(null);
    }
  };

  return (
    <div className="w-full max-w-4xl min-w-0 overflow-hidden">
      {!isLoggedIn ? (
        <MemberLoginForm
          email={memberEmail}
          onEmailChange={setMemberEmail}
          onLogin={handleLogin}
          loading={loginLoading}
          error={loginError}
          onApplyNewMember={onApplyNewMember}
        />
      ) : (
        /* Member Hub: Hours Balance Bar, Booking Form & My Bookings (Single Unified Card) */
        <div className="max-w-4xl w-full mx-auto bg-white rounded-2xl sm:rounded-3xl border border-slate-200/90 shadow-lg p-3 sm:p-6 md:p-8 space-y-4 sm:space-y-5 animate-in fade-in min-w-0 overflow-hidden">
          <MemberQuotaHeader
            memberName={memberData?.name || ""}
            memberEmail={memberData?.email || memberEmail}
            hoursUsed={hoursUsed}
            monthlyLimit={monthlyLimit}
            hoursRemaining={hoursRemaining}
            dailyLimit={dailyLimit}
            renewalDate={memberData?.renewalDate}
            renewalDay={memberData?.renewalDay}
            daysUntilRenewal={memberData?.daysUntilRenewal}
            weeklyLimit={memberData?.weeklyLimit}
            weeklyUsed={memberData?.weeklyUsed}
            weeklyRemaining={memberData?.weeklyRemaining}
            currentWeek={memberData?.currentWeek}
            totalWeeks={memberData?.totalWeeks}
            weekEndDate={memberData?.weekEndDate}
            daysUntilWeekReset={memberData?.daysUntilWeekReset}
            isStopped={memberData?.isStopped ?? memberData?.isRenewalDue}
            isDuesLocked={memberData?.isDuesLocked}
            isDuesOverride={memberData?.isDuesOverride}
            hasUnpaidDues={memberData?.hasUnpaidDues}
            extraHours={memberData?.extraHours}
            dueAmount={memberData?.dueAmount}
            paymentInstructions={memberData?.paymentInstructions}
            latestPaymentProof={memberData?.latestPaymentProof}
            weeklyBreakdown={memberData?.weeklyBreakdown}
            memberSubView={memberSubView}
            confirmedBookingsCount={bookings.filter((b) => b.status === "confirmed").length}
            onSelectSubView={setMemberSubView}
            onOpenChangePassword={() => setChangePassOpen(true)}
            onLogout={handleLogout}
            onPaymentProofUploaded={(proof) => {
              setMemberData((prev) => {
                if (!prev) return prev;
                const updated = { ...prev, latestPaymentProof: proof };
                void setMemberAuthSession({ member: updated });
                return updated;
              });
              getMemberQuotaApi()
                .then((quotaRes) => {
                  if (!quotaRes?.quota) return;
                  const q = quotaRes.quota as Record<string, unknown>;
                  setMemberData((prev) => {
                    if (!prev) return prev;
                    const synced = mergeQuotaIntoMember(prev, q);
                    void setMemberAuthSession({ member: synced });
                    return synced;
                  });
                })
                .catch(() => { });
            }}
          />

          {/* ── Sub-View 1: Member Booking Form ── */}
          {memberSubView === "book" && (
            <MemberBookingForm
              bookingDate={bookingDate}
              setBookingDate={setBookingDate}
              todayStr={todayStr}
              maxBookingDateStr={maxBookingDateStr}
              windowNotice={windowNotice}
              bookingStartTime={bookingStartTime}
              setBookingStartTime={setBookingStartTime}
              bookingEndTime={bookingEndTime}
              setBookingEndTime={setBookingEndTime}
              selectedSeat={selectedSeat}
              setSelectedSeat={setSelectedSeat}
              availableRooms={availableRooms}
              selectedRoomId={selectedRoomId}
              setSelectedRoomId={setSelectedRoomId}
              loadingSeats={loadingSeats}
              bookingNotes={bookingNotes}
              setBookingNotes={setBookingNotes}
              bookingLoading={bookingLoading}
              bookingError={bookingError}
              bookingSuccess={bookingSuccess}
              bookingWarning={bookingWarning}
              isDuesLocked={memberData?.isDuesLocked}
              isDuesOverride={memberData?.isDuesOverride}
              bookingBlocked={Boolean(memberData?.bookingBlocked ?? memberData?.booking_blocked)}
              bookingBlockReason={memberData?.bookingBlockReason ?? memberData?.booking_block_reason ?? null}
              dueAmount={memberData?.dueAmount}
              weeklyBreakdown={memberData?.weeklyBreakdown}
              onSubmit={handleMemberBookingSubmit}
              isRTL={isRTL}
              bp={bp}
            />
          )}

          {/* ── Sub-View 2: Member Bookings & Cancellation ── */}
          {memberSubView === "my_bookings" && (
            <MemberBookingsList
              bookings={bookings}
              onCancelBooking={handleCancelBooking}
              cancellingId={cancellingBookingId}
            />
          )}

          {/* ── Sub-View 3: Member Achievements (Private to Member & Admin) ── */}
          {memberSubView === "achievements" && (
            <MemberAchievementsTab />
          )}

          {/* ── Sub-View 4: Member Technical Support & Issues ── */}
          {memberSubView === "support" && (
            <MemberSupportTab />
          )}

        </div>
      )}

      {/* ── Change Password Modal ── */}
      <ChangePasswordModal
        isOpen={changePassOpen}
        onClose={() => setChangePassOpen(false)}
        authToken={authToken}
        onTokenUpdated={() => {
          setAuthToken("");
        }}
      />
    </div>
  );
}
