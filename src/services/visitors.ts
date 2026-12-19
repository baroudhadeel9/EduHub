import {
  API_BASE_URL,
  extractErrorMessage,
  getAdminHeaders,
  safeJsonParse,
} from "./apiClient";

/**
 * ── Visitor Requests API ──
 */
export async function submitVisitorRequestApi(data: {
  name: string;
  phone: string;
  email: string;
  visitDate: string;
  durationHours?: number;
  startHour?: number;
  endHour?: number;
  visitTime?: string;
  purpose: string;
}) {
  const response = await fetch(`${API_BASE_URL}/visitor-passes`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      fullName: data.name,
      phone: data.phone,
      email: data.email,
      visitDate: data.visitDate,
      purpose: data.purpose,
      duration_hours: data.durationHours,
      durationHours: data.durationHours,
      startHour: data.startHour,
      endHour: data.endHour,
      visitTime: data.visitTime,
      visit_time: data.visitTime,
      notes: data.visitTime
        ? `وقت الزيارة: ${data.visitTime} (المدة: ${data.durationHours || 3} ساعات)`
        : undefined,
    }),
  });

  const result = await safeJsonParse<Record<string, unknown>>(response);
  if (!response.ok || !result) {
    throw new Error(extractErrorMessage(result, response, "تعذر تقديم طلب الزيارة."));
  }
  return result;
}

export async function getAdminVisitorRequestsApi(status?: string) {
  const url =
    status && status !== "all"
      ? `${API_BASE_URL}/admin/visitor-passes?status=${encodeURIComponent(status)}`
      : `${API_BASE_URL}/admin/visitor-passes`;

  const response = await fetch(url, {
    method: "GET",
    headers: getAdminHeaders(),
    cache: "no-store",
  });

  const result = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(result?.message || "تعذر تحميل طلبات الزوار.");
  }
  const rawList = (result.data || []) as Record<string, unknown>[];
  return rawList.map((item) => ({
    ...item,
    name: item.name || item.full_name || "",
  }));
}

export async function updateVisitorRequestStatusApi(
  id: string | number,
  status: "approved" | "rejected" | "pending",
  rejectionReason?: string,
  adminNotes?: string,
  seatId?: number | string,
  roomId?: number | string
) {
  const response = await fetch(`${API_BASE_URL}/admin/visitor-passes/${id}/status`, {
    method: "PATCH",
    headers: getAdminHeaders({
      "Content-Type": "application/json",
    }),
    body: JSON.stringify({
      status,
      status_note: rejectionReason || adminNotes,
      seat_id: seatId,
      room_id: roomId,
    }),
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || "تعذر تحديث حالة طلب الزيارة.");
  }
  return result.data;
}

export async function getVisitorPassAvailableSeatsApi(id: string | number) {
  const response = await fetch(`${API_BASE_URL}/admin/visitor-passes/${id}/available-seats`, {
    method: "GET",
    headers: getAdminHeaders(),
    cache: "no-store",
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || "تعذر جلب المقاعد المتاحة للزائر.");
  }
  return result;
}

export async function sendVisitorPassEmailApi(id: string | number) {
  const response = await fetch(`${API_BASE_URL}/admin/visitor-passes/${id}/send-email`, {
    method: "POST",
    headers: getAdminHeaders({
      "Content-Type": "application/json",
    }),
  });

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.message || "تعذر إرسال بريد تأكيد التصريح للزائر.");
  }
  return result;
}
