import { API_BASE_URL, extractErrorMessage, getAdminHeaders, safeJsonParse } from "./apiClient";

export interface SmsBalanceInfo {
  success: boolean;
  balance: number;
  sender: string;
  senders: Array<{ id: string; text: string; status: string; default?: string }>;
  total_sent_in_db: number;
}

export interface SmsLogItem {
  id: number;
  recipient_phone: string;
  recipient_name: string | null;
  message: string;
  sender_name: string;
  type: string;
  status: "sent" | "failed";
  response_code: string | null;
  created_at: string;
}

export async function getSmsBalanceApi(): Promise<SmsBalanceInfo> {
  const response = await fetch(`${API_BASE_URL}/admin/sms/balance`, {
    headers: getAdminHeaders(),
    cache: "no-store",
  });
  const data = await safeJsonParse<SmsBalanceInfo>(response);
  if (!response.ok || !data) {
    throw new Error(extractErrorMessage(data, response, "تعذر جلب رصيد الـ SMS."));
  }
  return data;
}

export async function getSmsLogsApi(
  type?: string
): Promise<{ success: boolean; data: SmsLogItem[]; pagination?: { total?: number; last_page?: number; current_page?: number } }> {
  const url = type
    ? `${API_BASE_URL}/admin/sms/logs?type=${encodeURIComponent(type)}`
    : `${API_BASE_URL}/admin/sms/logs`;
  const response = await fetch(url, {
    headers: getAdminHeaders(),
    cache: "no-store",
  });
  const data = await safeJsonParse<{ success: boolean; data: SmsLogItem[]; pagination?: { total?: number; last_page?: number; current_page?: number } }>(response);
  if (!response.ok || !data) {
    throw new Error(extractErrorMessage(data, response, "تعذر جلب سجل رسائل الـ SMS."));
  }
  return data;
}

export async function sendSingleSmsApi(
  phone: string,
  message: string,
  recipientName?: string
): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`${API_BASE_URL}/admin/sms/send`, {
    method: "POST",
    headers: getAdminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ phone, message, recipient_name: recipientName }),
  });
  const data = await safeJsonParse<{ success: boolean; message: string }>(response);
  if (!response.ok || !data?.success) {
    throw new Error(extractErrorMessage(data, response, "فشل إرسال رسالة الـ SMS."));
  }
  return data;
}

export async function broadcastSmsApi(
  target: "all" | "male" | "female" | "students" | "freelancers",
  message: string
): Promise<{ success: boolean; message: string; recipients_count: number }> {
  const response = await fetch(`${API_BASE_URL}/admin/sms/broadcast`, {
    method: "POST",
    headers: getAdminHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ target, message }),
  });
  const data = await safeJsonParse<{ success: boolean; message: string; recipients_count: number }>(response);
  if (!response.ok || !data?.success) {
    throw new Error(extractErrorMessage(data, response, "فشل إرسال التعميم الجماعي."));
  }
  return data;
}
