"use client";

import React, { useState, useMemo, useEffect } from "react";
import dynamic from "next/dynamic";
import { useLanguage } from "@/context/LanguageContext";
import {
  Search,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Eye,
  Users,
  GraduationCap,
  Briefcase,
  CheckCircle2,
  Menu,
} from "lucide-react";
import { MemberRecord, MemberType, MemberStatus } from "./data";
import { getAdminMembersApi, updateAdminMemberApi, deleteAdminMemberApi, renewMemberQuotaApi, renewMembersBulkApi, toggleMemberBookingBlockApi } from "@/services/applications";
import { Trash2, AlertTriangle, AlertCircle, Loader2, RefreshCw, Lock, Unlock, X } from "lucide-react";

const MemberDetailDrawer = dynamic(() => import("./MemberDetailDrawer"), { ssr: false });

type SortOption = "most_active" | "least_active" | "students_first" | "freelancers_first" | "newest";

interface MembersTableProps {
  onOpenMobileMenu?: () => void;
}

export default function MembersTable({ onOpenMobileMenu }: MembersTableProps = {}) {
  const { t, locale, dir } = useLanguage();
  const isRTL = dir === "rtl" || locale === "ar";
  const m = t.admin?.members;
  const ChevronIcon = isRTL ? ChevronLeft : ChevronRight;

  const [members, setMembers] = useState<MemberRecord[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortOption>("most_active");
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<MemberRecord | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteFeedback, setDeleteFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [memberToRenew, setMemberToRenew] = useState<MemberRecord | null>(null);
  const [renewing, setRenewing] = useState(false);
  const [renewModalError, setRenewModalError] = useState<string | null>(null);
  const [renewalFeedback, setRenewalFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [bulkRenewOpen, setBulkRenewOpen] = useState(false);
  const [bulkRenewAllActive, setBulkRenewAllActive] = useState(false);
  const [bulkRenewing, setBulkRenewing] = useState(false);
  const [bulkRenewError, setBulkRenewError] = useState<string | null>(null);
  const [blockModalMember, setBlockModalMember] = useState<MemberRecord | null>(null);
  const [blockReason, setBlockReason] = useState("");
  const [togglingBlock, setTogglingBlock] = useState(false);

  const openBlockModal = (mem: MemberRecord) => {
    setBlockModalMember(mem);
    setBlockReason(mem.bookingBlockReason || "");
  };

  const handleConfirmBlockToggle = async () => {
    if (!blockModalMember || togglingBlock) return;
    const shouldBlock = !blockModalMember.bookingBlocked;
    setTogglingBlock(true);
    setRenewalFeedback(null);
    try {
      const res = await toggleMemberBookingBlockApi(
        blockModalMember.id,
        shouldBlock,
        shouldBlock ? blockReason.trim() : undefined
      );
      setMembers((prev) =>
        prev.map((mem) =>
          mem.id === blockModalMember.id
            ? {
                ...mem,
                bookingBlocked: Boolean(res.data?.booking_blocked),
                bookingBlockReason: res.data?.booking_block_reason ?? null,
              }
            : mem
        )
      );
      setRenewalFeedback({
        type: "success",
        message: res.message,
      });
      setBlockModalMember(null);
      setBlockReason("");
      setTimeout(() => setRenewalFeedback(null), 6000);
    } catch (err: unknown) {
      setRenewalFeedback({
        type: "error",
        message: err instanceof Error ? err.message : (isRTL ? "تعذر تحديث حالة منع الحجز." : "Failed to update booking block."),
      });
    } finally {
      setTogglingBlock(false);
    }
  };

  const handleConfirmRenewQuota = async () => {
    if (!memberToRenew || renewing) return;
    setRenewing(true);
    setRenewModalError(null);
    setRenewalFeedback(null);

    try {
      const res = await renewMemberQuotaApi(memberToRenew.id, {
        force: true,
        expectedMonthYear: memberToRenew.currentMonthYear,
      });
      const updated = res.data;
      if (updated) {
        setMembers((prev) =>
          prev.map((mem) =>
            mem.id === memberToRenew.id
              ? {
                  ...mem,
                  hoursLimit: updated.allocated_hours,
                  hoursUsed: updated.used_hours,
                  remainingHours: updated.remaining_hours,
                  extraHours: updated.extra_hours,
                  dueAmount: updated.extra_amount_due ?? mem.dueAmount,
                  renewalDate: updated.renewal_date,
                  isRenewalDue: false,
                  renewalStatus: updated.renewal_status ?? "active",
                  currentMonthYear: updated.month_year,
                }
              : mem
          )
        );
      }

      setRenewalFeedback({
        type: "success",
        message:
          res.message ||
          (isRTL
            ? `تم تجديد حصة العضو (${memberToRenew.name}) بنجاح.`
            : `Quota renewed for ${memberToRenew.name}.`),
      });
      setMemberToRenew(null);
      loadMembers();
      setTimeout(() => setRenewalFeedback(null), 6000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      setRenewModalError(
        msg ||
          (isRTL
            ? "تعذر تجديد الحصة الشهرية للعضو."
            : "Failed to renew member quota.")
      );
    } finally {
      setRenewing(false);
    }
  };

  const handleDeleteMember = async () => {
    if (!memberToDelete || deleting) return;
    setDeleting(true);
    setDeleteFeedback(null);
    try {
      const res = await deleteAdminMemberApi(memberToDelete.id);
      setMembers((prev) => prev.filter((m) => m.id !== memberToDelete.id));
      setDeleteFeedback({
        type: "success",
        message: res.message || (isRTL ? "تم حذف العضو بالكامل من قاعدة البيانات بنجاح." : "Member deleted permanently."),
      });
      if (selectedMemberId === memberToDelete.id) {
        setSelectedMemberId(null);
      }
      setMemberToDelete(null);
      setTimeout(() => setDeleteFeedback(null), 5000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      setDeleteFeedback({
        type: "error",
        message: msg || (isRTL ? "فشل حذف العضو من قاعدة البيانات." : "Failed to delete member."),
      });
    } finally {
      setDeleting(false);
    }
  };

  const loadMembers = React.useCallback(async () => {
    try {
      const data = await getAdminMembersApi();
      if (data && data.length > 0) {
        const backendMembers: MemberRecord[] = (data as Record<string, unknown>[]).map((d) => {
          const name = String(d.name || d.full_name || "عضو جديد");
          const rawType = String(d.type || d.member_type || "student");
          const memberType: MemberType = rawType.includes("free") || rawType.includes("مستقل") ? "freelancer" : "student";
          const quota = (d.current_quota || {}) as Record<string, number>;
          const hoursLimit = Number(d.hoursLimit ?? d.hours_limit ?? quota.allocated_hours ?? (memberType === "student" ? 24 : 32));
          const hoursUsed = Number(d.hoursUsed ?? d.hours_used ?? quota.used_hours ?? 0);
          const extraHours = Number(d.extraHours ?? d.extra_hours ?? quota.extra_hours ?? 0);
          const remainingHours = Math.max(0, hoursLimit - hoursUsed);
          const dueAmount = Number(d.dueAmount ?? d.due_amount ?? quota.extra_amount_due ?? 0);
          const joinedDate = String(d.joinedDate || d.created_at || "").split("T")[0];

          return {
            id: String(d.id),
            name,
            email: String(d.email || ""),
            phone: String(d.phone || ""),
            gender: (d.gender as "male" | "female") || "male",
            nationalId: String(d.nationalId || d.national_id || ""),
            avatarLetter: String(d.avatarLetter || name.charAt(0) || "م"),
            avatarColor:
              String(d.avatarColor ||
              (memberType === "student"
                ? "bg-emerald-100 text-emerald-800 border-emerald-200"
                : "bg-teal-100 text-teal-800 border-teal-200")),
            type: memberType,
            specialty: String(d.specialty || (memberType === "student" ? "طالب جامعي" : "مستقل")),
            joinedDate,
            hoursUsed,
            hoursLimit,
            extraHours,
            remainingHours,
            dueAmount,
            lastBooking: d.lastBooking && d.lastBooking !== "اليوم" ? String(d.lastBooking) : (isRTL ? "لا يوجد حجز بعد" : "No bookings yet"),
            status: (d.status as MemberStatus) || "active",
            hasPassword: Boolean(d.hasPassword ?? d.has_password ?? d.is_password_set ?? (d.status === "active")),
            isPasswordSet: Boolean(d.hasPassword ?? d.has_password ?? d.is_password_set ?? (d.status === "active")),
            renewalDate: typeof d.renewalDate === "string" ? d.renewalDate : (typeof d.renewal_date === "string" ? d.renewal_date : undefined),
            renewalDay: typeof d.renewalDay === "number" ? d.renewalDay : (typeof d.renewal_day === "number" ? d.renewal_day : undefined),
            daysUntilRenewal: typeof d.daysUntilRenewal === "number" ? d.daysUntilRenewal : (typeof d.days_until_renewal === "number" ? d.days_until_renewal : undefined),
            isRenewalDue: Boolean(d.is_renewal_due),
            renewalStatus: typeof d.renewal_status === "string" ? d.renewal_status : undefined,
            renewalHours: Number(d.renewal_hours ?? (memberType === "freelancer" ? 32 : 24)),
            weeklyLimit: Number(d.weekly_allocated_hours ?? (memberType === "freelancer" ? 8 : 6)),
            weeklyUsed: Number(d.weekly_used_hours ?? 0),
            weeklyRemaining: Number(d.weekly_remaining_hours ?? (memberType === "freelancer" ? 8 : 6)),
            currentWeek: Number(d.current_week ?? 1),
            totalWeeks: Number(d.total_weeks ?? 4),
            isStopped: Boolean(d.is_stopped ?? d.is_renewal_due),
            isDuesLocked: Boolean(d.is_dues_locked),
            isDuesOverride: Boolean(d.is_dues_override),
            bookingBlocked: Boolean(d.booking_blocked ?? d.bookingBlocked),
            bookingBlockReason: (d.booking_block_reason ?? d.bookingBlockReason ?? null) as string | null,
            weeklyBreakdown: Array.isArray(d.weekly_breakdown)
              ? (d.weekly_breakdown as MemberRecord["weeklyBreakdown"])
              : undefined,
            currentMonthYear:
              typeof d.current_month_year === "string"
                ? d.current_month_year
                : (typeof (d.current_quota as Record<string, unknown> | undefined)?.month === "string"
                    ? String((d.current_quota as Record<string, unknown>).month)
                    : undefined),
            history: (d.history as MemberRecord["history"]) || [],
          };
        });

        setMembers(backendMembers);
      } else {
        setMembers([]);
      }
    } catch (err) {
      console.error("Failed to load members from backend", err);
    }
  }, [isRTL]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const selectedMember = useMemo(() => {
    if (!selectedMemberId) return null;
    return members.find((mem) => mem.id === selectedMemberId) || null;
  }, [members, selectedMemberId]);

  const totalCount = members.length;
  const activeCount = members.filter(
    (mem) => mem.status === "active" || mem.status === "near_limit" || mem.status === "extra_hours"
  ).length;
  const freelancerCount = members.filter((mem) => mem.type === "freelancer").length;
  const studentCount = members.filter((mem) => mem.type === "student").length;
  const dueActiveMembers = useMemo(
    () => members.filter((mem) => mem.status !== "suspended" && mem.isRenewalDue),
    [members]
  );
  const activeEligibleMembers = useMemo(
    () => members.filter((mem) => mem.status !== "suspended"),
    [members]
  );

  const handleConfirmBulkRenew = async () => {
    if (bulkRenewing) return;
    const targets = bulkRenewAllActive || dueActiveMembers.length === 0
      ? activeEligibleMembers
      : dueActiveMembers;
    if (targets.length === 0) return;

    setBulkRenewing(true);
    setBulkRenewError(null);
    setRenewalFeedback(null);

    try {
      const res = await renewMembersBulkApi(
        targets.map((mem) => mem.id),
        { force: bulkRenewAllActive }
      );
      setRenewalFeedback({
        type: "success",
        message:
          res.message ||
          (isRTL
            ? `تم تجديد حصص ${res.renewed_count} عضو بنجاح للشهر الجديد.`
            : `Renewed ${res.renewed_count} members for the new cycle.`),
      });
      setBulkRenewOpen(false);
      await loadMembers();
      setTimeout(() => setRenewalFeedback(null), 6000);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "";
      setBulkRenewError(
        msg || (isRTL ? "تعذر تنفيذ التجديد الجماعي." : "Failed to bulk renew quotas.")
      );
    } finally {
      setBulkRenewing(false);
    }
  };

  const filters = [
    { id: "all", label: m?.filterAll || (isRTL ? "الكل" : "All") },
    { id: "active", label: isRTL ? "نشط" : "Active" },
    { id: "near_limit", label: m?.filterNearLimit || (isRTL ? "قارب على النهاية" : "Near Limit") },
    { id: "extra_hours", label: isRTL ? "ساعات إضافية" : "Extra Hours" },
    { id: "suspended", label: m?.filterSuspended || (isRTL ? "موقوف" : "Suspended") },
  ];

  const [updatingMemberId, setUpdatingMemberId] = useState<string | null>(null);

  const handleChangeCategoryAndGender = async (id: string, compositeValue: string) => {
    let newType: MemberType = "student";
    let newGender: "male" | "female" = "male";

    if (compositeValue === "student_female") {
      newType = "student";
      newGender = "female";
    } else if (compositeValue === "student_male") {
      newType = "student";
      newGender = "male";
    } else if (compositeValue === "freelancer_female") {
      newType = "freelancer";
      newGender = "female";
    } else if (compositeValue === "freelancer_male") {
      newType = "freelancer";
      newGender = "male";
    }

    const limit = newType === "student" ? 24 : 32;
    const weekly = newType === "student" ? 6 : 8;
    const avatarColor =
      newType === "student"
        ? "bg-emerald-50 text-emerald-800 border-emerald-200"
        : "bg-purple-50 text-purple-800 border-purple-200";

    setUpdatingMemberId(id);
    const prevMembers = [...members];
    setMembers((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              type: newType,
              gender: newGender,
              hoursLimit: limit,
              weeklyLimit: weekly,
              renewalHours: limit,
              remainingHours: Math.max(0, limit - m.hoursUsed),
              avatarColor,
            }
          : m
      )
    );

    try {
      await updateAdminMemberApi(id, {
        member_type: newType,
        type: newType,
        gender: newGender,
      });
      await loadMembers();
    } catch (err: unknown) {
      setMembers(prevMembers);
      const msg = err instanceof Error ? err.message : "";
      alert(msg || (isRTL ? "فشل تعديل الفئة على السيرفر." : "Failed to update category."));
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleChangeStatus = async (id: string, newStatus: "active" | "suspended") => {
    setUpdatingMemberId(id);
    const prevMembers = [...members];
    setMembers((prev) =>
      prev.map((m) => (m.id === id ? { ...m, status: newStatus } : m))
    );

    try {
      await updateAdminMemberApi(id, { status: newStatus });
    } catch (err: unknown) {
      setMembers(prevMembers);
      const msg = err instanceof Error ? err.message : "";
      alert(msg || (isRTL ? "فشل تعديل حالة العضوية على السيرفر." : "Failed to update status."));
    } finally {
      setUpdatingMemberId(null);
    }
  };

  const handleToggleStatus = (id: string) => {
    const mem = members.find((m) => m.id === id);
    if (!mem) return;
    const newStatus = mem.status === "suspended" ? "active" : "suspended";
    handleChangeStatus(id, newStatus);
  };

  const filteredAndSortedMembers = useMemo(() => {
    const result = members.filter((member) => {
      // Filter logic
      if (activeFilter === "active" && member.status !== "active") return false;
      if (activeFilter === "near_limit" && member.status !== "near_limit") return false;
      if (activeFilter === "extra_hours" && member.status !== "extra_hours") return false;
      if (activeFilter === "suspended" && member.status !== "suspended") return false;

      // Search query logic
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = member.name.toLowerCase().includes(q);
        const matchEmail = member.email ? member.email.toLowerCase().includes(q) : false;
        const matchSpecialty = member.specialty.toLowerCase().includes(q);
        return matchName || matchEmail || matchSpecialty;
      }

      return true;
    });

    // Sorting logic
    return result.sort((a, b) => {
      if (sortBy === "most_active") {
        return b.hoursUsed - a.hoursUsed;
      }
      if (sortBy === "least_active") {
        return a.hoursUsed - b.hoursUsed;
      }
      if (sortBy === "students_first") {
        if (a.type === "student" && b.type !== "student") return -1;
        if (a.type !== "student" && b.type === "student") return 1;
        return 0;
      }
      if (sortBy === "freelancers_first") {
        if (a.type === "freelancer" && b.type !== "freelancer") return -1;
        if (a.type !== "freelancer" && b.type === "freelancer") return 1;
        return 0;
      }
      return 0;
    });
  }, [members, activeFilter, searchQuery, sortBy]);

  return (
    <div className="space-y-5">
      {/* ── Page Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {onOpenMobileMenu && (
            <button
              type="button"
              onClick={onOpenMobileMenu}
              className="p-2 sm:p-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-slate-900 hover:bg-slate-50 shadow-2xs lg:hidden cursor-pointer shrink-0"
              aria-label="Open Sidebar Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              {m?.title || (isRTL ? "دليل الأعضاء المشتركين" : "Members Directory")}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {isRTL
                ? "إدارة وتتبع الأعضاء المعتمدين، الحصص الشهرية، وسجلات الحضور والحجوزات."
                : "Manage registered members, monthly quotas, and booking records."}
            </p>
          </div>
        </div>

        {activeEligibleMembers.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setBulkRenewError(null);
              setBulkRenewAllActive(dueActiveMembers.length === 0);
              setBulkRenewOpen(true);
            }}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold shadow-2xs transition-all cursor-pointer shrink-0 ${
              dueActiveMembers.length > 0
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-white hover:bg-slate-50 text-slate-700 border border-slate-200"
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>
              {dueActiveMembers.length > 0
                ? isRTL
                  ? `تجديد الشهر للمستحقين (${dueActiveMembers.length})`
                  : `Renew Due Members (${dueActiveMembers.length})`
                : isRTL
                ? "تجديد جماعي يدوي"
                : "Manual Bulk Renew"}
            </span>
          </button>
        )}
      </div>

      {/* ── 4 Summary Stat Cards (Clean & Quiet) ── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>{isRTL ? "إجمالي الأعضاء" : "Total Members"}</span>
            <Users className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-black text-slate-900">{totalCount}</div>
          <div className="text-[11px] text-slate-400">{isRTL ? "عضو مسجل معتمد" : "Registered members"}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>{isRTL ? "الأعضاء النشطون" : "Active Members"}</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{activeCount}</div>
          <div className="text-[11px] text-emerald-700 font-semibold">{isRTL ? "يحجزون الساعات بانتظام" : "Booking regularly"}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>{isRTL ? "مستقلين Freelancers" : "Freelancers"}</span>
            <Briefcase className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-black text-slate-900">{freelancerCount}</div>
          <div className="text-[11px] text-slate-400">{isRTL ? "8س/أسبوع (32س/شهر)" : "8h/wk (32h/mo)"}</div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-2xs space-y-1">
          <div className="flex items-center justify-between text-slate-400 text-xs font-semibold">
            <span>{isRTL ? "طلاب جامعيين" : "Students"}</span>
            <GraduationCap className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="text-2xl font-black text-slate-900">{studentCount}</div>
          <div className="text-[11px] text-slate-400">{isRTL ? "6س/أسبوع (24س/شهر)" : "6h/wk (24h/mo)"}</div>
        </div>
      </div>

      {/* ── Search, Filters, and Sorting Bar ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        {/* Search */}
        <div className="relative w-full max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={m?.searchPlaceholder || (isRTL ? "بحث باسم العضو أو التخصص..." : "Search by member name...")}
            className={`w-full bg-[#f8fafc] border border-slate-200 rounded-xl py-2 text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none focus:outline-none focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600 transition-all font-medium ${
              isRTL ? "pr-4 pl-9" : "pl-4 pr-9"
            }`}
          />
          <div className={`absolute top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none ${isRTL ? "left-3" : "right-3"}`}>
            <Search className="w-4 h-4" />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {filters.map((f) => {
              const isActive = activeFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setActiveFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "bg-[#0c2340] text-white shadow-xs"
                      : "text-slate-600 bg-slate-100 hover:bg-slate-200"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>

          {/* Quick Sort Dropdown */}
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-slate-400 font-semibold hidden sm:inline-flex items-center gap-1">
              <ArrowUpDown className="w-3.5 h-3.5" />
            </span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-[#f8fafc] border border-slate-200 text-slate-700 text-xs rounded-xl px-2.5 py-1.5 outline-none focus:outline-none focus:ring-1 focus:ring-emerald-600 focus:border-emerald-600 font-semibold cursor-pointer"
            >
              <option value="most_active">{isRTL ? "الأكثر استخداماً" : "Most Active"}</option>
              <option value="least_active">{isRTL ? "الأقل استخداماً" : "Least Active"}</option>
              <option value="freelancers_first">{isRTL ? "مستقلين أولاً" : "Freelancers First"}</option>
              <option value="students_first">{isRTL ? "طلاب أولاً" : "Students First"}</option>
            </select>
          </div>
        </div>
      </div>

      {deleteFeedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2.5 animate-in fade-in shadow-2xs ${
            deleteFeedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {deleteFeedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{deleteFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setDeleteFeedback(null)}
            className="text-slate-400 hover:text-slate-600 text-xs px-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {renewalFeedback && (
        <div
          className={`p-3.5 rounded-2xl border text-xs font-bold flex items-center justify-between gap-2.5 animate-in fade-in shadow-2xs ${
            renewalFeedback.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          <div className="flex items-center gap-2">
            {renewalFeedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{renewalFeedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setRenewalFeedback(null)}
            className="text-slate-400 hover:text-slate-600 text-xs px-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* ── Members Table Card ── */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-slate-500 font-bold text-start">
                <th className="py-3.5 px-4 text-start font-bold">
                  {isRTL ? "العضو" : "Member"}
                </th>
                <th className="py-3.5 px-4 text-center font-bold">
                  {isRTL ? "الفئة" : "Category"}
                </th>
                <th className="py-3.5 px-4 text-start font-bold min-w-[170px]">
                  {isRTL ? "استهلاك الرصيد الشهري" : "Monthly Usage"}
                </th>
                <th className="py-3.5 px-4 text-center font-bold">
                  {isRTL ? "حالة الحساب" : "Account Status"}
                </th>
                <th className="py-3.5 px-4 text-center font-bold">
                  {isRTL ? "الملف" : "Profile"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-xs sm:text-sm">
              {filteredAndSortedMembers.map((member) => {
                const percentage = member.hoursLimit > 0
                  ? Math.min(100, Math.round((member.hoursUsed / member.hoursLimit) * 100))
                  : 0;

                return (
                  <tr
                    key={member.id}
                    onClick={() => setSelectedMemberId(member.id)}
                    className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                  >
                    {/* Member Name, Email, Renewal Box & Specialty */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-full flex items-center justify-center font-black text-xs shrink-0 border ${member.avatarColor}`}
                          >
                            {member.avatarLetter}
                          </div>
                          <div className="space-y-1 min-w-0">
                            <div className="font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                              {member.name}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono">
                              {member.email}
                            </div>
                            <div className="text-[11px] text-slate-400 font-normal line-clamp-1 max-w-xs">
                              {member.specialty}
                            </div>
                            {member.bookingBlocked && (
                              <span
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 max-w-[220px]"
                                title={member.bookingBlockReason || undefined}
                              >
                                <Lock className="w-2.5 h-2.5 shrink-0" />
                                <span className="truncate">
                                  {isRTL
                                    ? member.bookingBlockReason
                                      ? `ممنوع: ${member.bookingBlockReason}`
                                      : "ممنوع من الحجز"
                                    : "Booking Blocked"}
                                </span>
                              </span>
                            )}
                            {member.status !== "suspended" && (
                              <div
                                onClick={(e) => e.stopPropagation()}
                                className={`mt-1.5 inline-flex items-center gap-2 p-1.5 rounded-xl border shadow-2xs ${
                                  member.isRenewalDue
                                    ? "bg-emerald-50 border-emerald-300"
                                    : "bg-slate-50 border-slate-200/90"
                                }`}
                              >
                                <button
                                  type="button"
                                  disabled={renewing && memberToRenew?.id === member.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setRenewModalError(null);
                                    setMemberToRenew(member);
                                  }}
                                  title={
                                    isRTL
                                      ? `تجديد الحصة الشهرية (${member.renewalHours ?? (member.type === "freelancer" ? 32 : 24)} ساعة — 4 أسابيع)`
                                      : `Renew monthly quota (${member.renewalHours ?? (member.type === "freelancer" ? 32 : 24)}h — 4 weeks)`
                                  }
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer shrink-0 active:scale-95 ${
                                    member.isRenewalDue
                                      ? "bg-emerald-600 hover:bg-emerald-700 text-white shadow-2xs"
                                      : "bg-white hover:bg-emerald-50 text-emerald-800 border border-emerald-200"
                                  }`}
                                >
                                  <RefreshCw className="w-3 h-3 shrink-0" />
                                  <span>
                                    {isRTL
                                      ? `تجديد الحصة (${member.renewalHours ?? (member.type === "freelancer" ? 32 : 24)}س)`
                                      : `Renew Quota (${member.renewalHours ?? (member.type === "freelancer" ? 32 : 24)}h)`}
                                  </span>
                                </button>
                                {member.renewalDate && (
                                  <span
                                    className={`text-[10px] font-semibold font-mono px-1.5 ${
                                      member.isRenewalDue ? "text-emerald-800 font-bold" : "text-slate-500"
                                    }`}
                                  >
                                    {member.isRenewalDue
                                      ? (isRTL ? "مستحق الآن" : "Due now")
                                      : (isRTL ? `موعده: ${member.renewalDate}` : `Due: ${member.renewalDate}`)}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Member Category & Gender Direct Select Box */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="relative inline-flex items-center">
                        <select
                          value={`${member.type}_${member.gender || "male"}`}
                          disabled={updatingMemberId === member.id}
                          onClick={(e) => e.stopPropagation()}
                          onChange={(e) => {
                            e.stopPropagation();
                            handleChangeCategoryAndGender(member.id, e.target.value);
                          }}
                          title={isRTL ? "تعديل الفئة" : "Change category"}
                          className={`appearance-none bg-white hover:bg-slate-50/80 border border-slate-200 hover:border-slate-300 text-slate-800 text-xs font-semibold rounded-xl py-1.5 pe-7 ps-3.5 transition-all outline-none focus:border-slate-400 focus:ring-1 focus:ring-slate-200 shadow-2xs cursor-pointer ${
                            updatingMemberId === member.id ? "opacity-60 cursor-not-allowed" : ""
                          }`}
                        >
                          <option value="student_male">{isRTL ? "طالب" : "Student"}</option>
                          <option value="student_female">{isRTL ? "طالبة" : "Student (F)"}</option>
                          <option value="freelancer_male">{isRTL ? "فريلانسر" : "Freelancer"}</option>
                          <option value="freelancer_female">{isRTL ? "فريلانسر (أنثى)" : "Freelancer (F)"}</option>
                        </select>
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute end-2 pointer-events-none" />
                      </div>
                    </td>

                    {/* Progress Bar & Hours (Weekly + Monthly) */}
                    <td className="py-3.5 px-4">
                      <div className="space-y-1 max-w-xs">
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-slate-700">
                          <span>
                            {member.hoursUsed} من {member.hoursLimit} س
                          </span>
                          {member.extraHours > 0 ? (
                            <span className="text-rose-600 font-bold text-[11px]">
                              +{member.extraHours} س إضافية
                            </span>
                          ) : (
                            <span className="text-slate-400 font-medium text-[11px]">
                              {isRTL
                                ? `أسبوع ${member.currentWeek ?? 1}/4 (${member.isStopped ? "متوقف" : `${member.weeklyUsed ?? 0}/${member.weeklyLimit ?? (member.type === "freelancer" ? 8 : 6)}س`})`
                                : `Wk ${member.currentWeek ?? 1}/4 (${member.isStopped ? "Stopped" : `${member.weeklyUsed ?? 0}/${member.weeklyLimit ?? (member.type === "freelancer" ? 8 : 6)}h`})`}
                            </span>
                          )}
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              member.status === "extra_hours"
                                ? "bg-rose-600"
                                : member.status === "near_limit"
                                ? "bg-amber-500"
                                : "bg-emerald-600"
                            }`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* 3. Account Status Direct Select Box */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="inline-flex flex-col items-center gap-1">
                        <div className="relative inline-flex items-center">
                          <select
                            value={member.status === "suspended" ? "suspended" : "active"}
                            disabled={updatingMemberId === member.id}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              e.stopPropagation();
                              handleChangeStatus(member.id, e.target.value as "active" | "suspended");
                            }}
                            title={isRTL ? "تعديل حالة الحساب" : "Change status"}
                            className={`appearance-none text-xs font-semibold rounded-xl py-1.5 pe-7 ps-3 border transition-all cursor-pointer outline-none shadow-2xs ${
                              member.status === "suspended"
                                ? "bg-rose-50/70 text-rose-700 border-rose-200 hover:border-rose-300 focus:border-rose-400 focus:ring-1 focus:ring-rose-200 font-bold"
                                : "bg-white hover:bg-slate-50/80 text-slate-800 border-slate-200 hover:border-slate-300 focus:border-slate-400 focus:ring-1 focus:ring-slate-200"
                            } ${updatingMemberId === member.id ? "opacity-60 cursor-not-allowed" : ""}`}
                          >
                            <option value="active">{isRTL ? "نشط" : "Active"}</option>
                            <option value="suspended">{isRTL ? "موقوف" : "Suspended"}</option>
                          </select>
                          <ChevronDown
                            className={`w-3.5 h-3.5 absolute end-2 pointer-events-none ${
                              member.status === "suspended" ? "text-rose-400" : "text-slate-400"
                            }`}
                          />
                        </div>

                        {/* Extra indicators if near limit or extra hours while active */}
                        {member.status === "extra_hours" && (
                          <span className="text-[10px] font-bold text-rose-600">
                            {isRTL ? "ساعات إضافية" : "Extra Hours"}
                          </span>
                        )}
                        {member.status === "near_limit" && (
                          <span className="text-[10px] font-bold text-amber-600">
                            {isRTL ? "قارب على النهاية" : "Near Limit"}
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Action: Open Member Profile Drawer & Full Details */}
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedMemberId(member.id);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:text-emerald-700 hover:border-emerald-300 hover:bg-emerald-50/50 transition-colors cursor-pointer shadow-2xs"
                          title={isRTL ? "عرض ملف العضو" : "View profile"}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{isRTL ? "عرض الملف" : "Profile"}</span>
                          <ChevronIcon className="w-3 h-3 text-slate-400" />
                        </button>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openBlockModal(member);
                          }}
                          className={`px-2.5 py-1.5 rounded-xl font-bold text-xs transition-colors cursor-pointer flex items-center gap-1 border shadow-2xs ${
                            member.bookingBlocked
                              ? "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200"
                              : "bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200"
                          }`}
                          title={
                            member.bookingBlocked
                              ? (isRTL ? "رفع منع الحجز عن العضو" : "Unblock booking")
                              : (isRTL ? "منع العضو من الحجز مع كتابة السبب" : "Block booking with reason")
                          }
                        >
                          {member.bookingBlocked ? (
                            <Unlock className="w-3.5 h-3.5" />
                          ) : (
                            <Lock className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {member.bookingBlocked
                              ? (isRTL ? "رفع المنع" : "Unblock")
                              : (isRTL ? "منع الحجز" : "Block")}
                          </span>
                        </button>

                        {/* Small Trash Delete Icon */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMemberToDelete(member);
                          }}
                          className="p-1.5 rounded-xl border border-rose-200 bg-rose-50/70 hover:bg-rose-100 text-rose-600 hover:border-rose-300 transition-colors cursor-pointer shadow-2xs group"
                          title={isRTL ? "حذف العضو نهائياً من قاعدة البيانات" : "Delete member permanently"}
                        >
                          <Trash2 className="w-3.5 h-3.5 group-hover:scale-110 transition-transform" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredAndSortedMembers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    {isRTL ? "لا يوجد أعضاء يطابقون خيارات البحث" : "No members match the search criteria"}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Slide-over Member Details Drawer ── */}
      <MemberDetailDrawer
        member={selectedMember}
        isOpen={Boolean(selectedMember)}
        onClose={() => setSelectedMemberId(null)}
        onToggleStatus={handleToggleStatus}
        onDeleteMember={(mem) => {
          setSelectedMemberId(null);
          setMemberToDelete(mem);
        }}
        onRequestRenew={(mem) => {
          setRenewModalError(null);
          setMemberToRenew(mem);
        }}
        onMemberUpdated={loadMembers}
      />

      {/* ── Manual Quota Renewal Confirmation Modal ── */}
      {memberToRenew && (
        <div className="fixed inset-0 z-[60] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <RefreshCw className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  {isRTL ? "تأكيد تجديد الحصة الشهرية" : "Confirm Monthly Quota Renewal"}
                </h3>
                <p className="text-xs text-emerald-700 font-bold">
                  {memberToRenew.type === "freelancer"
                    ? (isRTL ? "فريلانسر — 32 ساعة (8س × 4 أسابيع)" : "Freelancer — 32h (8h × 4 weeks)")
                    : (isRTL ? "طالب — 24 ساعة (6س × 4 أسابيع)" : "Student — 24h (6h × 4 weeks)")}
                </p>
              </div>
            </div>

            {renewModalError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{renewModalError}</span>
              </div>
            )}

            {!memberToRenew.isRenewalDue && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300/90 text-xs text-amber-900 space-y-1 leading-relaxed">
                <div className="flex items-center gap-2 font-extrabold text-amber-800">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    {isRTL
                      ? "تنبيه: لم يحن موعد تجديد حصة هذا العضو بعد!"
                      : "Notice: This member's renewal date has not arrived yet!"}
                  </span>
                </div>
                <p className="font-semibold">
                  {isRTL
                    ? `موعد تجديده المجدول هو: ${memberToRenew.renewalDate || "غير محدد"}. إذا أكدت التجديد الآن سيتم تجديد حصته فوراً على أي حال.`
                    : `Scheduled renewal date is: ${memberToRenew.renewalDate || "N/A"}. Confirming will renew their quota immediately anyway.`}
                </p>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200/80 space-y-2 text-xs text-slate-700 leading-relaxed">
              <p>
                {isRTL ? "العضو:" : "Member:"}{" "}
                <span className="font-bold text-slate-900">{memberToRenew.name}</span>
              </p>
              <p>
                {isRTL
                  ? `سيتم تجديد حصة العضو لدورة شهرية جديدة برصيد (${memberToRenew.renewalHours ?? (memberToRenew.type === "freelancer" ? 32 : 24)} ساعة) وتصفير استهلاك الدورة الجديدة فقط مع حفظ السجلات السابقة.`
                  : `Renew this member to a new monthly cycle with ${memberToRenew.renewalHours ?? (memberToRenew.type === "freelancer" ? 32 : 24)} hours.`}
              </p>
              {memberToRenew.renewalDate && (
                <p className="text-[11px] text-slate-500 font-mono">
                  {isRTL
                    ? `نهاية الدورة الحالية: ${memberToRenew.renewalDate}`
                    : `Current cycle ends: ${memberToRenew.renewalDate}`}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={renewing}
                onClick={() => {
                  setMemberToRenew(null);
                  setRenewModalError(null);
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                {isRTL ? "إلغاء" : "Cancel"}
              </button>

              <button
                type="button"
                disabled={renewing}
                onClick={handleConfirmRenewQuota}
                className={`flex-1 py-2.5 rounded-xl text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 ${
                  !memberToRenew.isRenewalDue
                    ? "bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400"
                    : "bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400"
                }`}
              >
                {renewing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRTL ? "جاري التجديد..." : "Renewing..."}</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    <span>
                      {isRTL
                        ? !memberToRenew.isRenewalDue
                          ? `تأكيد التجديد الآن (${memberToRenew.renewalHours ?? (memberToRenew.type === "freelancer" ? 32 : 24)}س)`
                          : `تأكيد التجديد (${memberToRenew.renewalHours ?? (memberToRenew.type === "freelancer" ? 32 : 24)}س)`
                        : `Confirm Renew (${memberToRenew.renewalHours ?? (memberToRenew.type === "freelancer" ? 32 : 24)}h)`}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Manual Bulk Monthly Renewal Modal ── */}
      {bulkRenewOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                <RefreshCw className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  {isRTL ? "تجديد جماعي يدوي للشهر" : "Manual Bulk Monthly Renewal"}
                </h3>
                <p className="text-xs text-slate-500 font-semibold">
                  {isRTL
                    ? "يفتح شهراً جديداً (24س للطالب / 32س للمستقل) ويتوقف تلقائياً بنهايته حتى موافقتك."
                    : "Starts a full new month (24h student / 32h freelancer) with manual-only next renewal."}
                </p>
              </div>
            </div>

            {bulkRenewError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{bulkRenewError}</span>
              </div>
            )}

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs text-slate-700">
              <div className="flex items-center justify-between font-bold">
                <span>{isRTL ? "الأعضاء المستحقون الآن:" : "Members due now:"}</span>
                <span className="text-emerald-700">{dueActiveMembers.length}</span>
              </div>
              <div className="flex items-center justify-between font-bold">
                <span>{isRTL ? "إجمالي الأعضاء النشطين:" : "Total active members:"}</span>
                <span className="text-slate-900">{activeEligibleMembers.length}</span>
              </div>

              {dueActiveMembers.length > 0 && (
                <label className="flex items-start gap-2 pt-2 border-t border-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bulkRenewAllActive}
                    onChange={(e) => setBulkRenewAllActive(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span className="leading-relaxed">
                    {isRTL
                      ? "تضمين الأعضاء النشطين الذين لم ينتهِ شهرهم بعد (تجديد مبكر للجميع من اليوم)"
                      : "Include active members whose current month has not ended yet (early renew all from today)"}
                  </span>
                </label>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={bulkRenewing}
                onClick={() => {
                  setBulkRenewOpen(false);
                  setBulkRenewError(null);
                }}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer disabled:opacity-50"
              >
                {isRTL ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={bulkRenewing}
                onClick={handleConfirmBulkRenew}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {bulkRenewing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRTL ? "جاري التجديد..." : "Renewing..."}</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" />
                    <span>
                      {isRTL
                        ? `تجديد (${bulkRenewAllActive || dueActiveMembers.length === 0 ? activeEligibleMembers.length : dueActiveMembers.length})`
                        : `Renew (${bulkRenewAllActive || dueActiveMembers.length === 0 ? activeEligibleMembers.length : dueActiveMembers.length})`}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal ── */}
      {memberToDelete && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl border border-slate-200 animate-in zoom-in-95">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  {isRTL ? "تأكيد حذف العضو نهائياً" : "Confirm Permanent Deletion"}
                </h3>
                <p className="text-xs text-rose-600 font-bold">
                  {isRTL ? "عملية مسح كاملة من قاعدة البيانات" : "Irreversible database wipe"}
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200/80 space-y-2 text-xs text-slate-700 leading-relaxed">
              <p>
                {isRTL ? "هل أنت متأكد من حذف العضو:" : "Are you sure you want to delete:"}{" "}
                <span className="font-bold text-slate-900 font-sans">{memberToDelete.name}</span>
              </p>
              <p className="text-slate-500 font-mono text-[11px]">
                {memberToDelete.email} • {memberToDelete.phone || ""}
              </p>
              <div className="pt-2 border-t border-rose-200/60 text-[11px] text-rose-800 font-medium leading-relaxed">
                ⚠️ {isRTL
                  ? "سيقوم السيرفر بحذف حسابه، وبريده الإلكتروني، وسجل حجوزاته، ورصيده، وبيانات طلبه نهائياً من قاعدة البيانات."
                  : "The server will completely delete this member's account, email, quotas, bookings, and applications from the database."}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setMemberToDelete(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                {isRTL ? "إلغاء" : "Cancel"}
              </button>

              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteMember}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer flex items-center justify-center gap-2 disabled:bg-rose-400"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRTL ? "جاري المسح من السيرفر..." : "Deleting..."}</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>{isRTL ? "نعم، حذف نهائي" : "Yes, Delete"}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Manual Admin Booking Block / Unblock Modal ── */}
      {blockModalMember && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => !togglingBlock && setBlockModalMember(null)}
        >
          <div
            dir={dir}
            className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => !togglingBlock && setBlockModalMember(null)}
              className="absolute top-4 end-4 p-1 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                  blockModalMember.bookingBlocked
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-rose-50 text-rose-700 border-rose-200"
                }`}
              >
                {blockModalMember.bookingBlocked ? (
                  <Unlock className="w-5 h-5" />
                ) : (
                  <Lock className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900">
                  {blockModalMember.bookingBlocked
                    ? (isRTL ? "رفع منع الحجز عن العضو" : "Unblock Member Booking")
                    : (isRTL ? "منع العضو من الحجز" : "Block Member from Booking")}
                </h3>
                <p className="text-xs text-slate-500 font-semibold">{blockModalMember.name}</p>
              </div>
            </div>

            {blockModalMember.bookingBlocked ? (
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-xs text-slate-700 leading-relaxed space-y-1.5">
                <p>
                  {isRTL
                    ? `سيتم رفع المنع عن (${blockModalMember.name}) ليتمكن من حجز المقاعد مباشرة.`
                    : `Booking access will be restored for ${blockModalMember.name}.`}
                </p>
                {blockModalMember.bookingBlockReason && (
                  <p className="font-bold text-rose-700">
                    {isRTL ? `السبب السابق: ${blockModalMember.bookingBlockReason}` : `Previous reason: ${blockModalMember.bookingBlockReason}`}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-slate-600 leading-relaxed">
                  {isRTL
                    ? "اكتب سبب منع العضو من الحجز (مثلاً: غياب متكرر، مخالفة أنظمة، تراكم مستحقات، أو أي سبب إداري). سيظهر السبب للعضو مباشرة."
                    : "Enter a reason for blocking this member from booking. The member will see this reason."}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {["غياب متكرر عن الحجوزات", "مخالفة أنظمة المساحة", "تراكم مستحقات مالية", "مراجعة إدارية"].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setBlockReason(preset)}
                      className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 cursor-pointer transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                <textarea
                  rows={3}
                  value={blockReason}
                  onChange={(e) => setBlockReason(e.target.value)}
                  placeholder={isRTL ? "اكتب سبب المنع هنا..." : "Write reason here..."}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-rose-500 focus:ring-2 focus:ring-rose-500/15"
                />
              </div>
            )}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                disabled={togglingBlock}
                onClick={() => setBlockModalMember(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                {isRTL ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={togglingBlock}
                onClick={handleConfirmBlockToggle}
                className={`flex-1 py-2.5 rounded-xl text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60 ${
                  blockModalMember.bookingBlocked
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {togglingBlock ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : blockModalMember.bookingBlocked ? (
                  <Unlock className="w-4 h-4" />
                ) : (
                  <Lock className="w-4 h-4" />
                )}
                <span>
                  {blockModalMember.bookingBlocked
                    ? (isRTL ? "تأكيد رفع المنع" : "Confirm Unblock")
                    : (isRTL ? "تأكيد منع الحجز" : "Confirm Block")}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
