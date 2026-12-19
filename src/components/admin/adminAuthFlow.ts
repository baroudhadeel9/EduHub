export interface AdminStoredSession {
  token?: string | null;
  authenticated?: boolean;
  admin?: unknown;
  [key: string]: unknown;
}

function getStoredAdminRole(admin: unknown): unknown {
  if (typeof admin === "object" && admin !== null && "role" in admin) {
    return (admin as { role?: unknown }).role;
  }
  return undefined;
}

export type AdminGuardFailureReason =
  | "unauthenticated"
  | "invalid_token"
  | "non_admin"
  | "expired_or_unauthorized"
  | "network_error";

export type AdminGuardCheckResult =
  | { status: "authorized"; shouldRender: true; redirectTo: null }
  | {
      status: "redirect";
      shouldRender: false;
      redirectTo: string;
      clearedSession: boolean;
      reason: AdminGuardFailureReason;
    };

export type AdminLoginAutoRedirectResult =
  | { action: "redirect"; target: string }
  | { action: "stay"; clearedSession: boolean; errorMessage?: string };

export interface MinimalFetchResponse {
  ok: boolean;
  json: () => Promise<unknown>;
}

export type MinimalFetchFn = (
  input: string,
  init?: { headers?: Record<string, string>; cache?: RequestCache; signal?: AbortSignal }
) => Promise<MinimalFetchResponse>;

export function normalizeAdminPathname(pathname?: string | null): string {
  if (!pathname) return "";
  const trimmed = pathname.trim();
  if (trimmed === "/") return "/";
  return trimmed.replace(/\/+$/, "");
}

export function isAdminLoginPath(pathname?: string | null): boolean {
  return normalizeAdminPathname(pathname) === "/admin/login";
}

export function resolveSafeAdminRedirectTarget(rawRedirect?: string | null): string {
  if (!rawRedirect) return "/admin/overview";
  const trimmed = rawRedirect.trim();
  const isExactOrSub = trimmed === "/admin" || trimmed.startsWith("/admin/") || trimmed.startsWith("/admin?");
  if (!isExactOrSub || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return "/admin/overview";
  }
  const pathOnly = normalizeAdminPathname(trimmed.split(/[?#]/)[0]);
  if ((pathOnly !== "/admin" && !pathOnly.startsWith("/admin/")) || isAdminLoginPath(pathOnly)) {
    return "/admin/overview";
  }
  return trimmed;
}

export function buildAdminLoginRedirectUrl(
  pathname?: string | null,
  reason?: "network_error"
): string {
  const safeTarget = resolveSafeAdminRedirectTarget(pathname);
  const params = new URLSearchParams({ redirect: safeTarget });
  if (reason) {
    params.set("reason", reason);
  }
  return `/admin/login?${params.toString()}`;
}

export async function verifyAdminGuardSession(params: {
  pathname?: string | null;
  getSession: () => AdminStoredSession | null;
  clearSession: () => void;
  fetchFn: MinimalFetchFn;
  signal?: AbortSignal;
}): Promise<AdminGuardCheckResult> {
  const { pathname, getSession, clearSession, fetchFn, signal } = params;

  if (isAdminLoginPath(pathname)) {
    return { status: "authorized", shouldRender: true, redirectTo: null };
  }

  const session = getSession();
  const token = typeof session?.token === "string" ? session.token.trim() : "";
  const isCookieSession = Boolean(session?.authenticated);
  const role = getStoredAdminRole(session?.admin);

  if (!session || (!token && !isCookieSession)) {
    return {
      status: "redirect",
      shouldRender: false,
      redirectTo: buildAdminLoginRedirectUrl(pathname),
      clearedSession: false,
      reason: "unauthenticated",
    };
  }

  if (token === "admin-session-active" || role !== "admin") {
    clearSession();
    return {
      status: "redirect",
      shouldRender: false,
      redirectTo: buildAdminLoginRedirectUrl(pathname),
      clearedSession: true,
      reason: role !== "admin" ? "non_admin" : "invalid_token",
    };
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Auth-Scope": "admin",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetchFn("/api/proxy/auth/me", {
      headers,
      cache: "no-store",
      signal,
    });

    if (!res.ok) {
      clearSession();
      return {
        status: "redirect",
        shouldRender: false,
        redirectTo: buildAdminLoginRedirectUrl(pathname),
        clearedSession: true,
        reason: "expired_or_unauthorized",
      };
    }

    const data = (await res.json().catch(() => null)) as { user?: { role?: unknown } } | null;
    const serverRole = data?.user?.role;

    if (serverRole !== "admin") {
      clearSession();
      return {
        status: "redirect",
        shouldRender: false,
        redirectTo: buildAdminLoginRedirectUrl(pathname),
        clearedSession: true,
        reason: "non_admin",
      };
    }

    return { status: "authorized", shouldRender: true, redirectTo: null };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    return {
      status: "redirect",
      shouldRender: false,
      redirectTo: buildAdminLoginRedirectUrl(pathname, "network_error"),
      clearedSession: false,
      reason: "network_error",
    };
  }
}

export async function checkAdminLoginAutoRedirect(params: {
  rawRedirect?: string | null;
  reasonParam?: string | null;
  getSession: () => AdminStoredSession | null;
  clearSession: () => void;
  fetchFn: MinimalFetchFn;
  signal?: AbortSignal;
}): Promise<AdminLoginAutoRedirectResult> {
  const { rawRedirect, reasonParam, getSession, clearSession, fetchFn, signal } = params;

  if (reasonParam === "network_error") {
    return {
      action: "stay",
      clearedSession: false,
      errorMessage: "تعذر التحقق من صلاحية الجلسة مع الخادم، يرجى إعادة المحاولة أو تسجيل الدخول.",
    };
  }

  const session = getSession();
  const token = typeof session?.token === "string" ? session.token.trim() : "";
  const isCookieSession = Boolean(session?.authenticated);
  const role = getStoredAdminRole(session?.admin);

  if (!session || (!token && !isCookieSession)) {
    return { action: "stay", clearedSession: false };
  }

  if (token === "admin-session-active" || role !== "admin") {
    clearSession();
    return { action: "stay", clearedSession: true };
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "X-Auth-Scope": "admin",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const res = await fetchFn("/api/proxy/auth/me", {
      headers,
      cache: "no-store",
      signal,
    });

    if (!res.ok) {
      clearSession();
      return { action: "stay", clearedSession: true };
    }

    const data = (await res.json().catch(() => null)) as { user?: { role?: unknown } } | null;
    if (data?.user?.role !== "admin") {
      clearSession();
      return { action: "stay", clearedSession: true };
    }

    return {
      action: "redirect",
      target: resolveSafeAdminRedirectTarget(rawRedirect),
    };
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw err;
    }
    return {
      action: "stay",
      clearedSession: false,
      errorMessage: "تعذر التحقق من صلاحية الجلسة مع الخادم، يرجى إعادة المحاولة أو تسجيل الدخول.",
    };
  }
}
