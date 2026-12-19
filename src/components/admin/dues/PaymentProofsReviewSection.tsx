"use client";

import React, { useEffect, useState } from "react";
import { sanitizeExternalUrl } from "@/utils/url";
import {
  CheckCircle2,
  Eye,
  FileCheck2,
  Loader2,
  Receipt,
  X,
  XCircle,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import {
  approvePaymentProofApi,
  DuesPaymentProofAdminItem,
  rejectPaymentProofApi,
} from "@/services/dues";

interface PaymentProofsReviewSectionProps {
  proofs: DuesPaymentProofAdminItem[];
  isRTL: boolean;
  dir: "rtl" | "ltr";
  onReviewed: (resultMessage?: string) => void;
  externalSelectedProof?: DuesPaymentProofAdminItem | null;
  onClearExternalSelected?: () => void;
}

export default function PaymentProofsReviewSection({
  proofs,
  isRTL,
  dir,
  onReviewed,
  externalSelectedProof,
  onClearExternalSelected,
}: PaymentProofsReviewSectionProps) {
  const [selectedProof, setSelectedProof] = useState<DuesPaymentProofAdminItem | null>(null);
  const [adminNote, setAdminNote] = useState("");
  const [approvedAmountInput, setApprovedAmountInput] = useState("");
  const [submitting, setSubmitting] = useState<"approve" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const [imgRetryKey, setImgRetryKey] = useState(0);

  const activeProof = externalSelectedProof ?? selectedProof;

  useEffect(() => {
    if (!activeProof) {
      setApprovedAmountInput("");
      return;
    }
    setError(null);
    setAdminNote("");
    setImgError(false);
    setImgRetryKey((k) => k + 1);
    const defaultAmt =
      activeProof.reported_amount ??
      activeProof.member?.current_due_amount ??
      activeProof.amount_due_snapshot;
    setApprovedAmountInput(defaultAmt !== null && defaultAmt !== undefined && defaultAmt > 0 ? String(defaultAmt) : "");
  }, [activeProof]);

  const closeModal = () => {
    if (submitting) return;
    setSelectedProof(null);
    setAdminNote("");
    setApprovedAmountInput("");
    setError(null);
    setImgError(false);
    onClearExternalSelected?.();
  };

  const currentDue = Number(activeProof?.member?.current_due_amount ?? activeProof?.amount_due_snapshot ?? 0);
  const parsedApproved = Number(approvedAmountInput);
  const hasValidApprovedAmount = Number.isFinite(parsedApproved) && parsedApproved > 0;
  const effectiveApproved = hasValidApprovedAmount ? Math.round(parsedApproved * 100) / 100 : currentDue;
  const remainingDuePreview = currentDue > 0 ? Math.max(0, Math.round((currentDue - effectiveApproved) * 100) / 100) : 0;
  const isPartialPreview = currentDue > 0 && remainingDuePreview > 0.009;
  const safeImageUrl = sanitizeExternalUrl(activeProof?.image_url);

  const handleApprove = async () => {
    if (!activeProof || submitting) return;
    if (approvedAmountInput.trim() !== "" && (!Number.isFinite(parsedApproved) || parsedApproved <= 0 || parsedApproved > 99999)) {
      setError(isRTL ? "يرجى إدخال مبلغ معتمد صالح أكبر من 0 وأقل من 99,999." : "Please enter a valid approved amount between 0.01 and 99,999.");
      return;
    }
    if (currentDue <= 0 && !hasValidApprovedAmount) {
      setError(isRTL ? "يرجى تحديد المبلغ المعتمد للدفعة المسبقة." : "Please specify the approved advance payment amount.");
      return;
    }
    setSubmitting("approve");
    setError(null);
    try {
      const res = await approvePaymentProofApi(
        activeProof.id,
        adminNote.trim() || undefined,
        hasValidApprovedAmount ? parsedApproved : undefined
      );
      setSelectedProof(null);
      setAdminNote("");
      setApprovedAmountInput("");
      onClearExternalSelected?.();
      onReviewed(res.message);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "تعذر اعتماد إشعار الدفع.");
    } finally {
      setSubmitting(null);
    }
  };

  const handleReject = async () => {
    if (!activeProof || submitting) return;
    setSubmitting("reject");
    setError(null);
    try {
      const res = await rejectPaymentProofApi(activeProof.id, adminNote.trim() || undefined);
      setSelectedProof(null);
      setAdminNote("");
      setApprovedAmountInput("");
      onClearExternalSelected?.();
      onReviewed(res.message);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "تعذر رفض إشعار الدفع.");
    } finally {
      setSubmitting(null);
    }
  };

  if (proofs.length === 0 && !activeProof) {
    return null;
  }

  return (
    <>
      {proofs.length > 0 && (
        <div className="bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/50 rounded-2xl border border-emerald-200/90 p-4 sm:p-5 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center border border-emerald-200 shrink-0">
                <Receipt className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-black text-brand-navy flex items-center gap-2">
                  <span>
                    {isRTL ? "إشعارات الدفع المرفقة بانتظار الاعتماد" : "Pending Payment Receipts"}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-extrabold bg-emerald-600 text-white">
                    {proofs.length}
                  </span>
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-600 font-medium">
                  {isRTL
                    ? "عند اعتماد الإشعار يتم خصم المبلغ المعتمد فقط من مستحقات العضو، ويبقى أي رصيد غير مدفوع كدين قائم."
                    : "Approving a receipt deducts only the approved amount; any remaining balance stays as debt."}
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {proofs.map((proof) => (
              <div
                key={proof.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-bold text-slate-900 text-xs sm:text-sm truncate">
                      {proof.member?.name || `عضو #${proof.user_id}`}
                    </div>
                    <div className="text-[11px] text-slate-500 font-medium mt-0.5">
                      {proof.payment_method_label}
                    </div>
                    {proof.transaction_reference && (
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5 truncate">
                        Ref: {proof.transaction_reference}
                      </div>
                    )}
                  </div>
                  <div className="text-end shrink-0">
                    <div className="text-sm font-black font-mono text-amber-700">
                      {proof.reported_amount ?? proof.amount_due_snapshot} ₪
                    </div>
                    <div className="text-[10px] text-slate-400 font-mono">
                      {proof.created_at_formatted || ""}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setAdminNote("");
                      setImgError(false);
                      setImgRetryKey((k) => k + 1);
                      setSelectedProof(proof);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs cursor-pointer transition-all"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{isRTL ? "معاينة الإشعار واعتماده" : "Review & Approve"}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preview / Approve / Reject Modal */}
      {activeProof && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            dir={dir}
            className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <button
              type="button"
              onClick={closeModal}
              disabled={Boolean(submitting)}
              className="absolute top-4 end-4 p-1.5 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
                <FileCheck2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-brand-navy">
                  {isRTL ? "مراجعة إشعار الدفع" : "Review Payment Receipt"}
                </h3>
                <p className="text-xs text-slate-500 font-semibold">
                  {activeProof.member?.name || `عضو #${activeProof.user_id}`}
                </p>
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 text-xs">
              <div>
                <span className="text-slate-400 block text-[11px]">{isRTL ? "وسيلة التحويل" : "Method"}</span>
                <span className="font-bold text-slate-800">{activeProof.payment_method_label}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[11px]">{isRTL ? "المبلغ المستحق الحالي" : "Current Due"}</span>
                <span className="font-black font-mono text-amber-700">
                  {activeProof.member?.current_due_amount ?? activeProof.amount_due_snapshot} ₪
                </span>
              </div>
              {activeProof.reported_amount !== null && (
                <div>
                  <span className="text-slate-400 block text-[11px]">{isRTL ? "المبلغ المذكور بالإشعار" : "Reported Amount"}</span>
                  <span className="font-bold font-mono text-slate-800">{activeProof.reported_amount} ₪</span>
                </div>
              )}
              {activeProof.sender_name && (
                <div>
                  <span className="text-slate-400 block text-[11px]">{isRTL ? "اسم المحوّل" : "Sender"}</span>
                  <span className="font-bold text-slate-800">{activeProof.sender_name}</span>
                </div>
              )}
              {activeProof.transaction_reference && (
                <div className="col-span-2">
                  <span className="text-slate-400 block text-[11px]">{isRTL ? "رقم المرجع" : "Reference"}</span>
                  <span className="font-bold font-mono text-slate-800">{activeProof.transaction_reference}</span>
                </div>
              )}
              {activeProof.notes && (
                <div className="col-span-2">
                  <span className="text-slate-400 block text-[11px]">{isRTL ? "ملاحظات العضو" : "Member Notes"}</span>
                  <span className="font-medium text-slate-700">{activeProof.notes}</span>
                </div>
              )}
            </div>

            {/* Receipt Image Preview */}
            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-100/70">
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-[11px] font-bold text-slate-600">
                <span>{isRTL ? "صورة إشعار الدفع المرفقة" : "Attached Receipt Image"}</span>
                {safeImageUrl && (
                  <a
                    href={safeImageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-700 hover:underline"
                  >
                    <span>{isRTL ? "فتح بالحجم الكامل" : "Open full image"}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
              <div className="max-h-72 overflow-auto flex flex-col items-center justify-center p-2 bg-slate-900/5 min-h-[120px]">
                {imgError || !safeImageUrl ? (
                  <div className="p-4 text-center space-y-2">
                    <p className="text-xs font-bold text-rose-700">
                      {isRTL ? "تعذر عرض صورة الإشعار مباشرة." : "Could not load receipt preview."}
                    </p>
                    {safeImageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setImgError(false);
                          setImgRetryKey((k) => k + 1);
                        }}
                        className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        {isRTL ? "إعادة تحميل الصورة" : "Retry Image"}
                      </button>
                    )}
                  </div>
                ) : (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    key={`${activeProof.id}-${imgRetryKey}`}
                    src={safeImageUrl}
                    alt="Payment receipt"
                    onError={() => setImgError(true)}
                    className="max-h-64 w-auto rounded-lg object-contain shadow-xs"
                  />
                )}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isRTL ? "المبلغ المعتمد للخصم (شيكل)" : "Approved Amount to Deduct (NIS)"}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                max="99999"
                value={approvedAmountInput}
                onChange={(e) => setApprovedAmountInput(e.target.value)}
                disabled={Boolean(submitting)}
                placeholder={isRTL ? "أدخل المبلغ الفعلي المحوّل..." : "Enter actual transferred amount..."}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold font-mono text-slate-800 outline-none focus:border-emerald-500"
              />
              {isPartialPreview && (
                <p className="mt-1.5 text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                  {isRTL
                    ? `دفعة جزئية: سيتم خصم ${effectiveApproved} شيكل ويبقى دين بمبلغ ${remainingDuePreview} شيكل.`
                    : `Partial payment: ${effectiveApproved} NIS will be deducted and ${remainingDuePreview} NIS stays as debt.`}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {isRTL ? "ملاحظة الإدارة (تظهر للعضو عند الرفض أو في السجل)" : "Admin Note (Optional)"}
              </label>
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder={isRTL ? "مثال: تم تأكيد التحويل أو سبب الرفض..." : "Confirmation note or rejection reason..."}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
              <button
                type="button"
                disabled={Boolean(submitting)}
                onClick={handleReject}
                className="sm:flex-1 py-2.5 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {submitting === "reject" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <XCircle className="w-4 h-4" />
                )}
                <span>{isRTL ? "رفض الإشعار" : "Reject Receipt"}</span>
              </button>

              <button
                type="button"
                disabled={Boolean(submitting)}
                onClick={handleApprove}
                className="sm:flex-[1.6] py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-md flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {submitting === "approve" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{isRTL ? "جاري الاعتماد..." : "Approving..."}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {isPartialPreview
                        ? (isRTL ? `اعتماد خصم (${effectiveApproved} ₪) وإبقاء المتبقي دين` : `Approve (${effectiveApproved} NIS) & Keep Debt`)
                        : (isRTL ? "اعتماد وتصفير المستحقات" : "Approve & Clear Dues")}
                    </span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
