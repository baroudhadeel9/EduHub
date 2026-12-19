"use client";

import React, { useState, useRef } from "react";
import {
  AlertTriangle,
  Building2,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  ImagePlus,
  Loader2,
  Lock,
  Send,
  ShieldCheck,
  Smartphone,
  Unlock,
  Upload,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import {
  DuesPaymentInstructions,
  DuesPaymentProofItem,
  uploadDuesPaymentProofApi,
} from "@/services/applications";
import { sanitizeExternalUrl } from "@/utils/url";
import { compressImageIfNeeded } from "../application/types";

interface MemberDuesPaymentBannerProps {
  dueAmount: number;
  extraHours?: number;
  isDuesLocked?: boolean;
  isDuesOverride?: boolean;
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
  isDuesOverride = false,
  paymentInstructions,
  latestPaymentProof,
  isRTL,
  onProofUploaded,
}: MemberDuesPaymentBannerProps) {
  const hasDues = dueAmount > 0;
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  // Keep upload box open automatically whenever member owes money or is locked, and toggleable at 0 dues
  const [manualToggle, setManualToggle] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<string>("jawwal_pay");
  const [reportedAmount, setReportedAmount] = useState<string>(hasDues ? String(dueAmount) : "");
  const [senderName, setSenderName] = useState("");
  const [transactionRef, setTransactionRef] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const showPanel = hasDues || isDuesLocked || manualToggle;

  const channels =
    paymentInstructions?.channels && paymentInstructions.channels.length > 0
      ? paymentInstructions.channels
      : DEFAULT_CHANNELS;

  const headlineText = hasDues
    ? isRTL
      ? "عليك مستحقات مالية — يرجى السداد وإرفاق الإشعار"
      : "Outstanding Dues — Pay & Upload Receipt"
    : isRTL
    ? "بوابة الدفع وإرفاق إشعارات السداد"
    : "Payment Channels & Receipt Upload";

  const subText = hasDues
    ? isRTL
      ? "يمكنك التحويل عبر أحد الأرقام أدناه ثم إرفاق صورة إشعار الدفع لتتم مراجعته من الإدارة."
      : "Transfer via one of the channels below and upload your receipt for admin review."
    : isRTL
    ? "أرقام التحويل المعتمدة ثابتة هنا دائماً — يمكنك إرفاق صورة إشعار الدفع في أي وقت."
    : "Official payment numbers are always available here — upload a receipt anytime.";

  const handleCopy = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0] || null;
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    if (!selected) {
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    const allowedImgMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedImgMimes.includes(selected.type.toLowerCase())) {
      setError(isRTL ? "يرجى اختيار ملف صورة صالح (JPG / PNG / WebP / GIF)." : "Please select a valid JPG, PNG, WebP, or GIF image.");
      setFile(null);
      setPreviewUrl(null);
      return;
    }
    if (selected.size > 15 * 1024 * 1024) {
      setError(isRTL ? "حجم الصورة الأصلي كبير جداً (أقصى حد 15 ميجابايت)." : "Image exceeds 15MB max limit.");
      setFile(null);
      setPreviewUrl(null);
      return;
    }

    setError(null);
    setCompressing(true);
    try {
      const compressed = await compressImageIfNeeded(selected, 1600, 0.85);
      const finalFile = compressed || selected;
      if (finalFile.size > 4 * 1024 * 1024) {
        setError(
          isRTL
            ? "حجم الصورة بعد الضغط لا يزال أكبر من 4 ميجابايت، يرجى اختيار لقطة شاشة أصغر حجماً."
            : "Image remains above 4MB after compression; please pick a smaller screenshot."
        );
        setFile(null);
        setPreviewUrl(null);
        return;
      }
      setFile(finalFile);
      setPreviewUrl(URL.createObjectURL(finalFile));
    } finally {
      setCompressing(false);
    }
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

    const trimmedAmt = reportedAmount.trim();
    if (trimmedAmt) {
      const numAmt = Number(trimmedAmt);
      if (!Number.isFinite(numAmt) || numAmt <= 0 || numAmt > 99999) {
        setError(isRTL ? "يرجى إدخال مبلغ محوّل صالح أكبر من الصفر." : "Please enter a valid transferred amount greater than 0.");
        return;
      }
    } else if (!hasDues) {
      setError(isRTL ? "يرجى كتابة المبلغ المحوّل بالإشعار." : "Please enter the transferred amount.");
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

      const res = await uploadDuesPaymentProofApi(formData);
      setSuccessMsg(
        res.message ||
          (isRTL
            ? "شكراً لدفعك، وسيتم مراجعة الإشعار من قبل الإدارة."
            : "Thank you for your payment. Your receipt will be reviewed by the administration.")
      );
      handleClearFile();
      setTransactionRef("");
      onProofUploaded?.(res.data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : isRTL ? "تعذر إرسال إشعار الدفع." : "Failed to upload receipt.");
    } finally {
      setSubmitting(false);
    }
  };

  const renderChannelIcon = (key: string) => {
    if (key === "jawwal_pay") return <Smartphone className="w-4 h-4 text-emerald-700 shrink-0" />;
    if (key === "pal_pay") return <Wallet className="w-4 h-4 text-sky-700 shrink-0" />;
    return <Building2 className="w-4 h-4 text-brand-navy shrink-0" />;
  };

  const containerTheme = isDuesLocked
    ? "bg-gradient-to-br from-rose-50 via-white to-amber-50/60 border-rose-300/90 text-rose-950"
    : isDuesOverride && hasDues
    ? "bg-gradient-to-br from-indigo-50/80 via-white to-emerald-50/50 border-indigo-200/90 text-slate-900"
    : hasDues
    ? "bg-gradient-to-br from-amber-50/90 via-white to-rose-50/30 border-amber-300/90 text-amber-950"
    : "bg-gradient-to-br from-slate-50 via-white to-emerald-50/50 border-slate-200/90 text-slate-800";

  return (
    <div className={`rounded-2xl border px-3.5 py-3 sm:px-4 sm:py-3.5 space-y-3 shadow-2xs transition-all ${containerTheme}`}>
      {/* Header Row (Always visible; compact bar when balance is 0) */}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <div
            className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center shrink-0 border ${
              isDuesLocked
                ? "bg-rose-100 text-rose-700 border-rose-200"
                : isDuesOverride && hasDues
                ? "bg-indigo-100 text-indigo-700 border-indigo-200"
                : hasDues
                ? "bg-amber-100 text-amber-700 border-amber-200"
                : "bg-emerald-100 text-emerald-700 border-emerald-200"
            }`}
          >
            {isDuesLocked ? (
              <Lock className="w-4 h-4" />
            ) : isDuesOverride && hasDues ? (
              <Unlock className="w-4 h-4" />
            ) : hasDues ? (
              <AlertTriangle className="w-4 h-4" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="text-xs sm:text-sm font-black tracking-tight">{headlineText}</span>
              {hasDues ? (
                <span
                  className={`text-[10.5px] font-black font-mono px-2 py-0.5 rounded-full border ${
                    isDuesLocked
                      ? "bg-rose-600 text-white border-rose-700"
                      : "bg-amber-100 text-amber-900 border-amber-300"
                  }`}
                >
                  {dueAmount} ₪{extraHours > 0 ? ` (+${extraHours}س)` : ""}
                </span>
              ) : (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {isRTL ? "0 ₪ خالص" : "0 NIS Clear"}
                </span>
              )}
              {!showPanel && latestPaymentProof?.status === "pending" && (
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                  {isRTL ? "إشعار قيد المراجعة" : "Proof Pending"}
                </span>
              )}
            </div>
            {(showPanel || hasDues || isDuesLocked) && (
              <p className="text-[11px] font-semibold opacity-90 leading-relaxed mt-0.5">{subText}</p>
            )}
          </div>
        </div>

        {!hasDues && !isDuesLocked && (
          <button
            type="button"
            onClick={() => setManualToggle((prev) => !prev)}
            aria-expanded={showPanel}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-navy hover:bg-slate-800 text-white text-[11px] font-bold shadow-2xs transition-all cursor-pointer shrink-0 active:scale-95"
          >
            <Upload className="w-3.5 h-3.5 text-emerald-400" />
            <span>
              {isRTL ? "الدفع / إرفاق إشعار" : "Pay / Upload Receipt"}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-300 transition-transform duration-200 ${showPanel ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>

      {successMsg && (
        <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {showPanel && (
        <div className="space-y-3 pt-1">
          {/* 3 Official Payment Channels */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {channels.map((ch) => {
              const isCopied = copiedKey === ch.key;
              return (
                <div
                  key={ch.key}
                  className="flex items-center justify-between gap-2 bg-white border border-slate-200/90 hover:border-emerald-300 rounded-xl px-3 py-2 shadow-2xs transition-all"
                >
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-bold text-slate-500 flex items-center gap-1.5">
                      {renderChannelIcon(ch.key)}
                      <span className="truncate text-slate-700">{isRTL ? ch.label_ar : ch.label_en}</span>
                    </div>
                    <div className="text-xs font-black font-mono text-[#0c2340] mt-0.5 tracking-wide" dir="ltr">
                      {ch.number}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(ch.key, ch.number)}
                    className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 text-slate-700 hover:text-emerald-800 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors shrink-0 border border-transparent hover:border-emerald-200"
                    title={isRTL ? "نسخ الرقم" : "Copy number"}
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span className="text-emerald-700">{isRTL ? "نسخ" : "Copied"}</span>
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
              className={`rounded-xl border px-3 py-2 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs ${
                latestPaymentProof.status === "pending"
                  ? "bg-white border-amber-300 text-amber-950"
                  : latestPaymentProof.status === "rejected"
                  ? "bg-white border-rose-300 text-rose-950"
                  : "bg-emerald-50/90 border-emerald-200 text-emerald-950"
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
                        ? `شكراً لدفعك، وسيتم مراجعة الإشعار من قبل الإدارة (${latestPaymentProof.payment_method_label})`
                        : `Thank you for your payment — Receipt (${latestPaymentProof.payment_method_label}) is under administration review`
                      : latestPaymentProof.status === "rejected"
                      ? isRTL
                        ? "تم رفض إشعار الدفع السابق — يرجى إرفاق صورة أوضح"
                        : "Previous receipt rejected — Please upload a clearer photo"
                      : isRTL
                      ? `آخر إشعار دفع معتمد (${latestPaymentProof.payment_method_label})`
                      : `Latest receipt approved (${latestPaymentProof.payment_method_label})`}
                  </div>
                  {latestPaymentProof.admin_note && (
                    <div className="text-[11px] font-semibold opacity-90">{latestPaymentProof.admin_note}</div>
                  )}
                </div>
              </div>

              {sanitizeExternalUrl(latestPaymentProof.image_url) && (
                <a
                  href={sanitizeExternalUrl(latestPaymentProof.image_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] font-bold text-emerald-800 hover:underline shrink-0"
                >
                  {isRTL ? "عرض الإشعار ↗" : "View receipt ↗"}
                </a>
              )}
            </div>
          )}

          {/* Receipt Upload Form */}
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200/90 p-3.5 sm:p-4 space-y-3 text-slate-800 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs sm:text-sm font-black text-[#0c2340] flex items-center gap-2">
                <ImagePlus className="w-4 h-4 text-emerald-600" />
                <span>
                  {isRTL ? "إرفاق صورة إشعار الدفع" : "Upload Payment Receipt Image"}
                </span>
              </div>
              {!hasDues && !isDuesLocked && (
                <button
                  type="button"
                  onClick={() => setManualToggle(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

          {error && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
              {error}
            </div>
          )}

          {/* Visual Payment Method Selector Pills */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {channels.map((ch) => {
              const selected = paymentMethod === ch.key;
              return (
                <button
                  key={ch.key}
                  type="button"
                  onClick={() => setPaymentMethod(ch.key)}
                  className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    selected
                      ? "bg-emerald-600 text-white border-emerald-700 shadow-2xs"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span>{isRTL ? ch.label_ar : ch.label_en}</span>
                  <span className={`font-mono text-[11px] ${selected ? "text-emerald-100" : "text-slate-400"}`} dir="ltr">
                    {ch.number}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "المبلغ المحوّل (شيكل)" : "Amount (NIS)"}
              </label>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={reportedAmount}
                onChange={(e) => setReportedAmount(e.target.value)}
                placeholder={hasDues ? String(dueAmount) : "مثال: 6"}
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
                placeholder={isRTL ? "اسم الحساب المحوّل منه" : "Sender name"}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                {isRTL ? "رقم العملية / ملاحظة" : "Ref / Note (Optional)"}
              </label>
              <input
                type="text"
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder={isRTL ? "رقم المرجع أو ملاحظة" : "Reference #"}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 font-mono"
              />
            </div>
          </div>

          {/* Dropzone + Preview */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <label className="flex-1 flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border-2 border-dashed border-emerald-300 bg-emerald-50/50 hover:bg-emerald-50 text-emerald-900 text-xs font-bold cursor-pointer transition-colors">
              <Upload className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="truncate">
                {compressing
                  ? isRTL
                    ? "جاري تجهيز وضغط الصورة..."
                    : "Compressing image..."
                  : file
                  ? file.name
                  : isRTL
                  ? "اضغط هنا لإرفاق صورة إشعار الدفع (JPG / PNG)"
                  : "Click to upload receipt screenshot (JPG / PNG)"}
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            {previewUrl && (
              <div className="relative w-20 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0 self-center shadow-2xs">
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

            <button
              type="submit"
              disabled={submitting || compressing || !file}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 text-white text-xs font-extrabold shadow-sm cursor-pointer transition-all shrink-0 active:scale-95"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>{isRTL ? "جاري الإرسال..." : "Submitting..."}</span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  <span>{isRTL ? "إرسال إشعار الدفع" : "Submit Receipt"}</span>
                </>
              )}
            </button>
          </div>
          </form>
        </div>
      )}
    </div>
  );
}
