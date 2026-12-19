const REMOTE_API_URL =
  process.env.NODE_ENV === "development" ||
  process.env.DISABLE_CLOUD_FALLBACK === "true"
    ? "http://127.0.0.1:8000/api"
    : "https://eduhub-api-uz1z.onrender.com/api";

export const API_BASE_URL =
  typeof window !== "undefined"
    ? "/api/proxy"
    : process.env.BACKEND_API_URL ||
      process.env.NEXT_PUBLIC_API_BASE_URL ||
      REMOTE_API_URL;

export const ADMIN_COOKIE_NAME = "eduhub_admin_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function persistHttpOnlyCookie(
  role: "admin" | "member",
  token: string
): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ role, token }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function clearHttpOnlyCookie(role: "admin" | "member"): Promise<void> {
  if (typeof window === "undefined") return;
  try {
    await fetch(`/api/auth/session?role=${role}`, {
      method: "DELETE",
      credentials: "same-origin",
    });
  } catch {
    // Best-effort cookie clearing
  }
}

export function getAdminHeaders(
  extraHeaders: Record<string, string> = {}
): Record<string, string> {
  return {
    Accept: "application/json",
    "X-Auth-Scope": "admin",
    ...extraHeaders,
  };
}

export function getAdminToken(): string | null {
  return null;
}

export async function safeJsonParse<T = unknown>(response: Response): Promise<T | null> {
  try {
    return (await response.json()) as T;
  } catch {
    return null;
  }
}

export function extractErrorMessage(
  result: unknown,
  response: Response,
  defaultMessage: string
): string {
  const r = result as Record<string, unknown> | null;

  let msg: string | null = null;
  if (r && r.errors && typeof r.errors === "object") {
    const values = Object.values(r.errors);
    if (values.length > 0) {
      const first = values[0];
      if (Array.isArray(first) && first.length > 0 && typeof first[0] === "string") {
        msg = first[0];
      }
    }
  }

  if (!msg && r && typeof r.message === "string" && r.message.trim()) {
    msg = r.message;
  }

  // Friendly Arabic translations for common Laravel upload/validation errors
  if (msg) {
    if (msg.includes("proof file failed to upload") || msg.includes("proofFile")) {
      return "تعذر رفع ملف الإثبات. يرجى التأكد من اختيار ملف بحجم مناسب (أقل من 15 ميجابايت).";
    }
    if (msg.includes("charger photo failed to upload") || msg.includes("chargerPhoto")) {
      return "تعذر رفع صورة الشاحن. يرجى التأكد من أن الصورة واضحة وبحجم مناسب.";
    }
    if (msg.includes("failed to upload")) {
      return "تعذر رفع الملف المرفق. يرجى اختيار ملف أصغر حجماً والمحاولة مرة أخرى.";
    }
    return msg;
  }

  if (response.status >= 500) {
    return "الخادم قيد التجهيز أو الاستجابة حالياً، يرجى المحاولة بعد لحظات.";
  }
  if (response.status === 401) {
    return "جلسة الدخول منتهية أو غير مصرح بها. يرجى تسجيل الدخول مجدداً.";
  }
  if (response.status === 403) {
    return "ليس لديك الصلاحية المطلوبة لتنفيذ هذا الإجراء.";
  }
  return defaultMessage;
}
