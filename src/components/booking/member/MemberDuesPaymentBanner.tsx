"use client";

import React, { useState, useRef } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ImagePlus,
  Loader2,
  Send,
  Upload,
  X,
  Clock,
  XCircle,
} from "lucide-react";
import {
  DuesPaymentInstructions,
  DuesPaymentProofItem,
  uploadDuesPaymentProofApi,
} from "@/services/applications";

interface MemberDuesPaymentBannerProps {
  dueAmount: number;
  extraHours?: number;
  isDuesLocked?: boolean;
  paymentInstructions?: DuesPaymentInstructions;
  latestPaymentProof?: DuesPaymentProofItem | null;
  isRTL: boolean;
  onProofUploaded?: (proof: DuesPaymentProofItem) => void;
}

const DEFAULT_CHANNELS = [
  { key: "jawwal_pay", label_ar: "جوال بي", label_en: "Jawwal Pay", number: "0595658536" },
  { key: "pal_pay", label_ar: "بال بي", label_en: "PalPay", number: "0567480870" },
  { key: "bank_of_palestine", label_ar: "بنك فلسطين", label_en: "Bank of Palestine", number: "0567480870" },
];

export default function MemberDuesPaymentBanner({
  dueAmount,
  extraHours = 0,
  isDuesLocked = false,
  paymentInstructions,
  latestPaymentProof,
  isRTL,
  onProofUploaded,
}: MemberDuesPaymentBannerProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(
    Boolean(isDuesLocked && (!latestPaymentProof || latestPaymentProof.status === "rejected"))
  );
  const [paymentMethod, setPaymentMethod] = useState<string>("jawwal_pay");
  const [reportedAmount, setReportedAmount] = useState<string>(dueAmount > 0 ? String(dueAmount) : "");
  const [senderName, setSenderName] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [notes, setNotes] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (dueAmount <= 0 && !isDuesLocked) {
    return null;
  }

  const channels =
    paymentInstructions?.channels && paymentInstructions.channels.length > 0
      ? paymentInstructions.channels
      : DEFAULT_CHANNELS;

  const mainMessage = isRTL
    ? paymentInstructions?.message_ar || "يرجى تسديد مستحقات التي عليكم ليتم فتح الرصيد الأسبوعي تلقائياً"
    : paymentInstructions?.message_en || "Please pay your outstanding dues so your weekly quota opens automatically.";

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    if (!selected) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    if (!selected.type.startsWith("image/")) {
      setError(isRTL ? "يرجى اختيار ملف صورة صالح (JPG / PNG / WebP)." : "Please select a valid image file.");
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    if (selected.size > 8 * 1024 * 1024) {
      setError(isRTL ? "حجم الصورة يتجاوز الحد الأقصى (8 ميجابايت)." : "Image exceeds 8MB max limit.");
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    setError(null);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleClearFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccessMsg(null);

    if (!file) {
      setError(isRTL ? "يرجى إرفاق صورة إشعار الدفع أولاً." : "Please attach your payment receipt photo first.");
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("payment_method", paymentMethod);
      formData.append("proof_image", file);
      if (reportedAmount.trim()) formData.append("reported_amount", reportedAmount.trim());
      if (senderName.trim()) formData.append("sender_name", senderName.trim());
      if (transactionRef.trim()) formData.append("transaction_reference", transactionRef.trim());
      if (notes.trim()) formData.append("notes", notes.trim());

      const res = await uploadDuesPaymentProofApi(formData);
      setSuccessMsg(res.message);
      handleClearFile();
      setTransactionRef("");
      setNotes("");
      setFormOpen(false);
      onProofUploaded?.(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : isRTL ? "تعذر إرسال إشعار الدفع." : "Failed to upload receipt.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`mt-3 rounded-2xl border p-3.5 sm:p-4 space-y-3 shadow-2xs ${
        isDuesLocked
          ? "bg-rose-50/90 border-rose-300 text-rose-950"
          : "bg-amber-50/90 border-amber-300 text-amber-950"
      }`}
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              isDuesLocked
                ? "bg-rose-100 text-rose-700 border-rose-200"
                : "bg-amber-100 text-amber-700 border-amber-200"
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs sm:text-sm font-black">
                {mainMessage}
              </span>
              {isDuesLocked && (
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                  {isRTL ? "الأسبوع مقفول للسداد" : "Weekly Lock Active"}
                </span>
              )}
            </div>
            <p className="text-[11px] font-semibold opacity-90">
              {isRTL
                ? `المبلغ المستحق عليك: ${dueAmount} شيكل${extraHours > 0 ? ` (${extraHours} ساعة إضافية)` : ""}. لن يُفتح الرصيد الأسبوعي التالي إلا بعد السداد واعتماد إشعار الدفع.`
                : `Outstanding balance: ${dueAmount} NIS${extraHours > 0 ? ` (${extraHours} extra hrs)` : ""}. Subsequent weekly allowance remains locked until paid & verified.`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setFormOpen((prev) => !prev)}
          className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-extrabold shadow-xs transition-all cursor-pointer shrink-0 active:scale-95 ${
            isDuesLocked
              ? "bg-rose-600 hover:bg-rose-700 text-white"
              : "bg-amber-600 hover:bg-amber-700 text-white"
          }`}
        >
          <Upload className="w-3.5 h-3.5" />
          <span>
            {formOpen
              ? isRTL
                ? "إخفاء نموذج الإشعار"
                : "Hide Upload Form"
              : latestPaymentProof?.status === "pending"
              ? isRTL
                ? "تحديث صورة إشعار الدفع"
                : "Replace Receipt"
              : isRTL
              ? "إرفاق صورة إشعار الدفع"
              : "Upload Payment Receipt"}
          </span>
        </button>
      </div>

      {/* Payment Channels */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {channels.map((ch) => {
          const isCopied = copiedKey === ch.key;
          return (
            <div
              key={ch.key}
              className="flex items-center justify-between gap-2 bg-white/95 border border-slate-200/90 rounded-xl px-3 py-2 shadow-2xs"
            >
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                  <CreditCard className="w-3 h-3 text-emerald-700 shrink-0" />
                  <span className="truncate">{isRTL ? ch.label_ar : ch.label_en}</span>
                </div>
                <div className="text-xs sm:text-sm font-black font-mono text-slate-900 mt-0.5" dir="ltr">
                  {ch.number}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(ch.key, ch.number)}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0"
                title={isRTL ? "نسخ الرقم" : "Copy number"}
              >
                {isCopied ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span className="text-emerald-700">{isRTL ? "تم" : "Copied"}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>{isRTL ? "نسخ" : "Copy"}</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Latest Proof Status Feedback */}
      {latestPaymentProof && (
        <div
          className={`rounded-xl border px-3 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
            latestPaymentProof.status === "pending"
              ? "bg-white/90 border-amber-300 text-amber-900"
              : latestPaymentProof.status === "rejected"
              ? "bg-white/90 border-rose-300 text-rose-900"
              : "bg-emerald-50 border-emerald-200 text-emerald-900"
          }`}
        >
          <div className="flex items-start gap-2">
            {latestPaymentProof.status === "pending" ? (
              <Clock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            ) : latestPaymentProof.status === "rejected" ? (
              <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            )}
            <div className="space-y-0.5">
              <div className="font-extrabold">
                {latestPaymentProof.status === "pending"
                  ? isRTL
                    ? `تم استلام إشعار الدفع (${latestPaymentProof.payment_method_label}) وهو بانتظار مراجعة الإدارة`
                    : `Receipt submitted (${latestPaymentProof.payment_method_label}) — Pending admin approval`
                  : latestPaymentProof.status === "rejected"
                  ? isRTL
                    ? "تم رفض إشعار الدفع السابق — يرجى إرفاق صورة أوضح"
                    : "Previous receipt rejected — Please upload a clearer photo"
                  : isRTL
                  ? "تم اعتماد إشعار الدفع"
                  : "Receipt approved"}
              </div>
              {latestPaymentProof.admin_note && (
                <div className="text-[11px] font-semibold opacity-90">
                  {latestPaymentProof.admin_note}
                </div>
              )}
            </div>
          </div>

          {latestPaymentProof.image_url && (
            <a
              href={latestPaymentProof.image_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] font-bold text-emerald-800 hover:underline shrink-0"
            >
              {isRTL ? "عرض الإشعار المرفق ↗" : "View receipt ↗"}
            </a>
          )}
        </div>
      )}

      {successMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Upload Receipt Form */}
      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 space-y-3 text-slate-800 shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <h5 className="text-xs sm:text-sm font-black text-brand-navy flex items-center gap-1.5">
              <ImagePlus className="w-4 h-4 text-emerald-600" />
              <span>{isRTL ? "إرفاق صورة إشعار الدفع للتحقق" : "Attach Payment Receipt Image"}</span>
            </h5>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "وسيلة التحويل *" : "Payment Channel *"}
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500"
              >
                <option value="jawwal_pay">جوال بي — 0595658536</option>
                <option value="pal_pay">بال بي — 0567480870</option>
                <option value="bank_of_palestine">بنك فلسطين — 0567480870</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "المبلغ المحوّل (شيكل)" : "Transferred Amount (NIS)"}
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={reportedAmount}
                onChange={(e) => setReportedAmount(e.target.value)}
                placeholder={String(dueAmount)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "اسم المحوّل (اختياري)" : "Sender Name (Optional)"}
              </label>
              <input
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder={isRTL ? "اسم الحساب المحوّل منه" : "Account holder name"}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "رقم المرجع / العملية (اختياري)" : "Transaction Reference (Optional)"}
              </label>
              <input
                type="text"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder={isRTL ? "مثال: 123456" : "e.g. 123456"}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {isRTL ? "صورة إشعار الدفع (لقطة شاشة التحويل) *" : "Receipt Screenshot / Photo *"}
            </label>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <label className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/40 hover:bg-emerald-50 text-emerald-800 text-xs font-bold cursor-pointer transition-colors">
                <Upload className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {file ? file.name : isRTL ? "اختر صورة إشعار الدفع (JPG / PNG)" : "Choose receipt image"}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {previewUrl && (
                <div className="relative w-20 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0 self-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={previewUrl} alt="Receipt preview" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={handleClearFile}
                    className="absolute top-0.5 end-0.5 p-0.5 rounded-full bg-slate-900/75 text-white cursor-pointer"
                    aria-label="Remove"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              {isRTL ? "ملاحظات إضافية (اختياري)" : "Notes (Optional)"}
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={isRTL ? "أي تفاصيل إضافية للإدارة..." : "Any extra notes..."}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              {isRTL ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={submitting || !file}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-400 text-white text-xs font-extrabold shadow-xs cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{isRTL ? "جاري الإرسال..." : "Uploading..."}</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>{isRTL ? "إرسال إشعار الدفع" : "Submit Receipt"}</span>
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
