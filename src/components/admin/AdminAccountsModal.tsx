"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useLanguage } from "@/context/LanguageContext";
import {
  AdminAccountSummary,
  getAdminAccountsApi,
  createAdminAccountApi,
} from "@/services/applications";
import {
  X,
  ShieldCheck,
  UserPlus,
  Mail,
  Lock,
  User,
  CheckCircle2,
  AlertCircle,
  Loader2,
} from "lucide-react";

interface AdminAccountsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function AdminAccountsModal({ isOpen, onClose }: AdminAccountsModalProps) {
  const { locale, dir } = useLanguage();
  const isRTL = dir === "rtl" || locale === "ar";

  const [admins, setAdmins] = useState<AdminAccountSummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [currentAdminPassword, setCurrentAdminPassword] = useState("");

  const handleClose = useCallback(() => {
    if (submitting) return;
    setPassword("");
    setCurrentAdminPassword("");
    setFeedback(null);
    onClose();
  }, [submitting, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setLoading(true);
      setFeedback(null);
    });
    void getAdminAccountsApi()
      .then((res) => {
        if (!cancelled) setAdmins(res.data || []);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setFeedback({
            type: "error",
            text: err instanceof Error ? err.message : (isRTL ? "تعذر تحميل حسابات الأدمن." : "Failed to load admins."),
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, isRTL]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, handleClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (name.trim().length < 2) {
      setFeedback({ type: "error", text: isRTL ? "يرجى إدخال الاسم الكامل." : "Please enter full name." });
      return;
    }
    if (!email.trim()) {
      setFeedback({ type: "error", text: isRTL ? "يرجى إدخال البريد الإلكتروني." : "Please enter email." });
      return;
    }
    if (password.length < 8) {
      setFeedback({
        type: "error",
        text: isRTL ? "كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل." : "Password must be at least 8 characters.",
      });
      return;
    }
    if (!currentAdminPassword) {
      setFeedback({
        type: "error",
        text: isRTL ? "يرجى إدخال كلمة مرور حسابك الحالي للتأكيد." : "Please confirm with your current password.",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await createAdminAccountApi({
        name: name.trim(),
        email: email.trim(),
        password,
        current_admin_password: currentAdminPassword,
      });
      setAdmins((prev) => [...prev, res.data]);
      setName("");
      setEmail("");
      setPassword("");
      setCurrentAdminPassword("");
      setFeedback({
        type: "success",
        text: res.message || (isRTL ? "تم إنشاء حساب الأدمن بنجاح." : "Admin account created."),
      });
    } catch (err: unknown) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : (isRTL ? "تعذر إنشاء حساب الأدمن." : "Failed to create admin."),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir={dir}
      className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isRTL ? "إدارة حسابات الأدمن" : "Admin Accounts"}
        className="w-full max-w-lg bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-950">
                {isRTL ? "إدارة حسابات الأدمن" : "Admin Accounts"}
              </h2>
              <p className="text-[11px] text-slate-500 font-medium">
                {isRTL ? "إضافة بريد إلكتروني إداري جديد بصلاحيات كاملة" : "Add a new admin email with full access"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={isRTL ? "إغلاق" : "Close"}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {feedback && (
            <div
              className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                feedback.type === "success"
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-rose-50 border-rose-200 text-rose-800"
              }`}
            >
              {feedback.type === "success" ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {/* Existing Admins List */}
          <div>
            <h3 className="text-xs font-black text-slate-700 mb-2">
              {isRTL ? "حسابات الأدمن الحالية" : "Current Admin Accounts"}
            </h3>
            {loading ? (
              <div className="py-4 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                <span>{isRTL ? "جاري التحميل..." : "Loading..."}</span>
              </div>
            ) : (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {admins.map((admin) => (
                  <div
                    key={admin.id}
                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{admin.name}</p>
                      <p className="text-[11px] text-slate-500 truncate dir-ltr">{admin.email}</p>
                    </div>
                    {admin.is_current && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 shrink-0">
                        {isRTL ? "الحساب الحالي" : "Current"}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Create New Admin Form */}
          <form onSubmit={handleSubmit} className="space-y-3 pt-3 border-t border-slate-100">
            <h3 className="text-xs font-black text-slate-800 flex items-center gap-1.5">
              <UserPlus className="w-4 h-4 text-emerald-600" />
              <span>{isRTL ? "إضافة أدمن جديد" : "Add New Admin"}</span>
            </h3>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "الاسم الكامل" : "Full Name"}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={isRTL ? "مثال: هديل بارود" : "Full name"}
                  className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "البريد الإلكتروني الجديد" : "New Admin Email"}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="email"
                  dir="ltr"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin2@example.com"
                  className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "كلمة المرور الجديدة (8 أحرف على الأقل)" : "New Password (min 8 chars)"}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="password"
                  autoComplete="new-password"
                  dir="ltr"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "كلمة مرور حسابك الحالي للتأكيد" : "Your Current Admin Password"}
              </label>
              <div className="relative">
                <ShieldCheck className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3" />
                <input
                  type="password"
                  autoComplete="current-password"
                  dir="ltr"
                  value={currentAdminPassword}
                  onChange={(e) => setCurrentAdminPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full ps-9 pe-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-600/20 focus:border-emerald-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-black transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <UserPlus className="w-4 h-4" />
              )}
              <span>{isRTL ? "إنشاء حساب الأدمن" : "Create Admin Account"}</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
