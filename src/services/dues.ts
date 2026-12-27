import { API_BASE_URL, extractErrorMessage, getAdminHeaders, safeJsonParse } from "./apiClient";

export interface DuesPaymentProofAdminItem {
  id: number;
  user_id: number;
  amount_due_snapshot: number;
  reported_amount: number | null;
  payment_method: "jawwal_pay" | "pal_pay" | "bank_of_palestine" | string;
  payment_method_label: string;
  sender_name: string | null;
  transaction_reference: string | null;
  notes: string | null;
  proof_file_name: string | null;
  proof_file_mime: string | null;
  status: "pending" | "approved" | "rejected" | string;
  admin_note: string | null;
  reviewed_at: string | null;
  settlement_id: number | null;
  image_url: string;
  created_at: string | null;
  created_at_formatted?: string | null;
  reviewer_name?: string | null;
  member?: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    member_type: string;
    current_due_amount: number;
    current_extra_hours: number;
  } | null;
}

export interface MemberDueItem {
  id: number | string;
  name: string;
  email: string;
  phone: string;
  member_type: string;
  type: string;
  status: string;
  hours_limit: number;
  hours_used: number;
  extra_hours: number;
  due_amount: number;
  hourly_rate: number;
  month: string;
  reason?: string | null;
  notes?: string | null;
  quota_id?: number | null;
  is_dues_locked?: boolean;
  is_dues_override?: boolean;
  booking_blocked?: boolean;
  booking_block_reason?: string | null;
  booking_blocked_at?: string | null;
  pending_payment_proof?: DuesPaymentProofAdminItem | null;
  joined_at?: string | null;
}

export interface GetAdminDuesResponse {
  success: boolean;
  data: MemberDueItem[];
  count: number;
  summary: {
    total_amount: number;
    total_extra_hours: number;
    total_members_with_dues: number;
    pending_proofs_count?: number;
  };
}

/**
 * Fetch members with financial dues for Admin
 */
export async function getAdminDuesApi(params?: {
  query?: string;
  type?: string;
  onlyDebtors?: boolean;
}): Promise<GetAdminDuesResponse> {
  const searchParams = new URLSearchParams();
  if (params?.query) searchParams.append("query", params.query);
  if (params?.type && params.type !== "all") searchParams.append("type", params.type);
  if (params?.onlyDebtors !== undefined) {
    searchParams.append("onlyDebtors", String(params.onlyDebtors));
  }

  const queryStr = searchParams.toString() ? `?${searchParams.toString()}` : "";
  const response = await fetch(`${API_BASE_URL}/admin/dues${queryStr}`, {
    method: "GET",
    headers: getAdminHeaders(),
    cache: "no-store",
  });

  if (response.ok) {
    const parsed = await safeJsonParse<GetAdminDuesResponse>(response);
    if (!parsed) {
      throw new Error("استجابة الخادم غير صالحة عند تحميل المستحقات المالية.");
    }
    return parsed;
  }

  // Only fall back to /admin/members when /admin/dues is missing (404); surface 401/403/5xx clearly
  if (response.status !== 404) {
    const errJson = await safeJsonParse(response);
    throw new Error(extractErrorMessage(errJson, response, `تعذر تحميل المستحقات المالية (HTTP ${response.status}).`));
  }

  // Legacy fallback from admin members list if backend dues endpoint isn't deployed (404)
  const membersRes = await fetch(`${API_BASE_URL}/admin/members`, {
    method: "GET",
    headers: getAdminHeaders(),
    cache: "no-store",
  });
  if (!membersRes.ok) {
    const errJson = await safeJsonParse(membersRes);
    throw new Error(extractErrorMessage(errJson, membersRes, `تعذر تحميل المستحقات المالية (HTTP ${membersRes.status}).`));
  }
  const membersJson = await safeJsonParse<{ data?: unknown[] }>(membersRes);
  const members = Array.isArray(membersJson?.data) ? membersJson.data : [];
  const debtors = (members as Array<Record<string, unknown>>)
    .map((m) => {
      const extraHours = Number(m.extra_hours || m.extraHours || 0);
      const dueAmount = Number(m.due_amount || m.dueAmount || m.extra_amount_due || 0);
      const hourlyRate = Number(m.hourly_extra_rate || m.hourly_rate || 2);
      return {
        id: m.id as number | string,
        name: String(m.name || ""),
        email: String(m.email || ""),
        phone: String(m.phone || ""),
        member_type: String(m.member_type || m.type || "student"),
        type: String(m.member_type || m.type || "student"),
        status: String(m.status || "active"),
        hours_limit: Number(m.hours_limit || m.hoursLimit || 35),
        hours_used: Number(m.hours_used || m.hoursUsed || 0),
        extra_hours: extraHours,
        due_amount: dueAmount,
        hourly_rate: hourlyRate,
        month: new Date().toISOString().slice(0, 7),
        joined_at: (m.joinedDate as string) || null,
      };
    })
    .filter((m) => (params?.onlyDebtors === false ? true : m.due_amount > 0));

  const totalAmount = debtors.reduce((sum, d) => sum + d.due_amount, 0);
  const totalExtraHours = debtors.reduce((sum, d) => sum + d.extra_hours, 0);

  return {
    success: true,
    data: debtors,
    count: debtors.length,
    summary: {
      total_amount: totalAmount,
      total_extra_hours: totalExtraHours,
      total_members_with_dues: debtors.length,
    },
  };
}

/**
 * Settle member financial dues
 */
export async function settleMemberDuesApi(
  id: number | string,
  data?: { amount?: number; payment_method?: string; notes?: string }
): Promise<{ success?: boolean; message?: string; data?: unknown }> {
  try {
    const response = await fetch(`${API_BASE_URL}/admin/dues/${id}/settle`, {
      method: "POST",
      headers: getAdminHeaders({
        "Content-Type": "application/json",
      }),
      body: JSON.stringify(data || {}),
    });

    const resJson = await safeJsonParse<{ success?: boolean; message?: string; data?: unknown }>(response);
    if (response.ok) {
      if (!resJson) {
        throw new Error("استجابة الخادم غير صالحة بعد تسوية المستحقات.");
      }
      return resJson;
    }
    throw new Error(extractErrorMessage(resJson, response, "فشل تسوية المستحقات."));
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "فشل تسوية المستحقات.";
    throw new Error(msg);
  }
}

/**
 * Record / Add financial due on a member or external debtor
 */
export async function createMemberDueApi(data: {
  user_id?: number | string;
  name?: string;
  phone?: string;
  email?: string;
  member_type?: string;
  amount: number;
  extra_hours?: number;
  notes?: string;
}): Promise<{
  success: boolean;
  message: string;
  data: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    member_type: string;
    due_amount: number;
    extra_hours: number;
    is_external?: boolean;
  };
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/admin/dues`, {
      method: "POST",
      headers: getAdminHeaders({
        "Content-Type": "application/json",
      }),
      body: JSON.stringify(data),
    });

    const resJson = await safeJsonParse<{
      success: boolean;
      message: string;
      data: {
        id: number;
        name: string;
        email: string;
        phone: string | null;
        member_type: string;
        due_amount: number;
        extra_hours: number;
        is_external?: boolean;
      };
    }>(response);
    if (!response.ok || !resJson || resJson.success === false) {
      throw new Error(extractErrorMessage(resJson, response, "فشل تسجيل المستحق المالي."));
    }

    return resJson;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "فشل تسجيل المستحق المالي.";
    throw new Error(msg);
  }
}

/**
 * Adjust (Increase or Decrease) member or visitor financial due
 */
export async function adjustMemberDueApi(
  memberId: number | string,
  payload: {
    action: "increase" | "decrease";
    amount: number;
    notes?: string;
  }
): Promise<{
  success: boolean;
  message: string;
  data: {
    member_id: number | string;
    name: string;
    action: "increase" | "decrease";
    adjusted_amount: number;
    new_due_amount: number;
  };
}> {
  try {
    const response = await fetch(`${API_BASE_URL}/admin/dues/${memberId}/adjust`, {
      method: "POST",
      headers: getAdminHeaders({
        "Content-Type": "application/json",
      }),
      body: JSON.stringify(payload),
    });

    const resJson = await safeJsonParse<{
      success: boolean;
      message: string;
      data: {
        member_id: number | string;
        name: string;
        action: "increase" | "decrease";
        adjusted_amount: number;
        new_due_amount: number;
      };
    }>(response);
    if (!response.ok || !resJson || resJson.success === false) {
      throw new Error(extractErrorMessage(resJson, response, "فشل تعديل المستحق المالي."));
    }

    return resJson;
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : "فشل تعديل المستحق المالي.";
    throw new Error(msg);
  }
}

export interface DuesSettlementItem {
  id: number;
  member_name: string;
  member_phone: string | null;
  member_type: string | null;
  admin_name: string;
  amount: number;
  extra_hours: number;
  month_year: string;
  payment_method: string;
  notes: string | null;
  settled_at: string | null;
}

export interface GetDuesHistoryResponse {
  success: boolean;
  data: DuesSettlementItem[];
  count: number;
  total_collected: number;
}

/**
 * Fetch audit log of past dues settlements
 */
export async function getDuesHistoryApi(
  memberId?: number | string
): Promise<GetDuesHistoryResponse> {
  try {
    const query = memberId ? `?member_id=${encodeURIComponent(String(memberId))}` : "";
    const response = await fetch(`${API_BASE_URL}/admin/dues/history${query}`, {
      method: "GET",
      headers: getAdminHeaders(),
      cache: "no-store",
    });

    if (response.ok) {
      const parsed = await safeJsonParse<GetDuesHistoryResponse>(response);
      if (parsed) return parsed;
    }
  } catch {
    // fallback
  }

  return { success: false, data: [], count: 0, total_collected: 0 };
}

export async function getAdminPaymentProofsApi(
  status: "pending" | "approved" | "rejected" | "all" = "pending"
): Promise<{
  success: boolean;
  data: DuesPaymentProofAdminItem[];
  count: number;
  pending_count: number;
}> {
  const response = await fetch(`${API_BASE_URL}/admin/dues/payment-proofs?status=${encodeURIComponent(status)}`, {
    method: "GET",
    headers: getAdminHeaders(),
    cache: "no-store",
  });
  const resJson = await safeJsonParse<{
    success: boolean;
    data: DuesPaymentProofAdminItem[];
    count: number;
    pending_count: number;
  }>(response);
  if (!response.ok || !resJson) {
    throw new Error(extractErrorMessage(resJson, response, "تعذر تحميل إشعارات الدفع."));
  }
  return resJson;
}

export async function approvePaymentProofApi(
  id: number,
  adminNote?: string,
  approvedAmount?: number
): Promise<{
  success: boolean;
  message: string;
  data?: {
    proof: DuesPaymentProofAdminItem;
    settlement_id: number | null;
    settled_amount: number;
    remaining_due: number;
    is_partial?: boolean;
    is_dues_locked: boolean;
  };
}> {
  const payload: { admin_note?: string; approved_amount?: number } = {};
  if (adminNote) payload.admin_note = adminNote;
  if (typeof approvedAmount === "number" && Number.isFinite(approvedAmount) && approvedAmount > 0) {
    payload.approved_amount = Number(approvedAmount.toFixed(2));
  }
  const response = await fetch(`${API_BASE_URL}/admin/dues/payment-proofs/${id}/approve`, {
    method: "POST",
    headers: getAdminHeaders({
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(payload),
  });
  const resJson = await safeJsonParse<{
    success: boolean;
    message: string;
    data?: {
      proof: DuesPaymentProofAdminItem;
      settlement_id: number | null;
      settled_amount: number;
      remaining_due: number;
      is_partial?: boolean;
      is_dues_locked: boolean;
    };
  }>(response);
  if (!response.ok || !resJson?.success) {
    throw new Error(extractErrorMessage(resJson, response, "تعذر اعتماد إشعار الدفع."));
  }
  return resJson;
}

export async function rejectPaymentProofApi(
  id: number,
  adminNote?: string
): Promise<{
  success: boolean;
  message: string;
  data?: DuesPaymentProofAdminItem;
}> {
  const response = await fetch(`${API_BASE_URL}/admin/dues/payment-proofs/${id}/reject`, {
    method: "POST",
    headers: getAdminHeaders({
      "Content-Type": "application/json",
    }),
    body: JSON.stringify(adminNote ? { admin_note: adminNote } : {}),
  });
  const resJson = await safeJsonParse<{
    success: boolean;
    message: string;
    data?: DuesPaymentProofAdminItem;
  }>(response);
  if (!response.ok || !resJson?.success) {
    throw new Error(extractErrorMessage(resJson, response, "تعذر رفض إشعار الدفع."));
  }
  return resJson;
}

export async function toggleMemberDuesUnlockApi(
  memberId: number | string,
  unlock = true
): Promise<{
  success: boolean;
  message: string;
  data?: {
    member_id: number;
    due_amount: number;
    is_dues_locked: boolean;
    is_dues_override: boolean;
    weekly_remaining_hours: number;
  };
}> {
  const response = await fetch(`${API_BASE_URL}/admin/members/${memberId}/dues-unlock`, {
    method: "POST",
    headers: getAdminHeaders({
      "Content-Type": "application/json",
    }),
    body: JSON.stringify({ unlock }),
  });
  const resJson = await safeJsonParse<{
    success: boolean;
    message: string;
    data?: {
      member_id: number;
      due_amount: number;
      is_dues_locked: boolean;
      is_dues_override: boolean;
      weekly_remaining_hours: number;
    };
  }>(response);
  if (!response.ok || !resJson?.success) {
    throw new Error(extractErrorMessage(resJson, response, "تعذر تحديث حالة فتح الأسبوع للعضو."));
  }
  return resJson;
}
