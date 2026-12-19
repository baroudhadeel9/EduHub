import { NextRequest, NextResponse } from "next/server";

const ADMIN_COOKIE_NAME = "eduhub_admin_token";
const MEMBER_COOKIE_NAME = "eduhub_member_token";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

const CLOUD_FALLBACK = "https://api.gazaeduhub.com/api";
const HAS_EXPLICIT_BACKEND_URL = Boolean(process.env.BACKEND_API_URL);
const IS_LOCAL_ISOLATED =
  process.env.DISABLE_CLOUD_FALLBACK === "true" ||
  (!HAS_EXPLICIT_BACKEND_URL && process.env.NODE_ENV === "development");
const BACKEND_TARGET =
  process.env.BACKEND_API_URL ||
  (IS_LOCAL_ISOLATED ? "http://127.0.0.1:8000/api" : CLOUD_FALLBACK);

function isHttpsRequest(req: NextRequest): boolean {
  const protoHeader = req.headers.get("x-forwarded-proto");
  if (protoHeader) {
    return protoHeader.split(",")[0].trim().toLowerCase() === "https";
  }
  const host = (req.headers.get("host") || req.nextUrl.host || "").toLowerCase();
  const isLocalHost =
    host.startsWith("localhost") ||
    host.startsWith("127.0.0.1") ||
    host.startsWith("[::1]");
  if (req.nextUrl.protocol === "https:") return true;
  if (process.env.NODE_ENV === "production" && !isLocalHost) return true;
  return false;
}

function isSameOriginRequest(req: NextRequest): boolean {
  const reqHost = (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    req.nextUrl.host ||
    ""
  )
    .split(",")[0]
    .trim()
    .toLowerCase();

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host.toLowerCase() === reqHost;
    } catch {
      return false;
    }
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host.toLowerCase() === reqHost;
    } catch {
      return false;
    }
  }

  // Require Origin or Referer for browser state-changing cookie requests
  return false;
}

async function verifySessionTokenWithBackend(
  token: string,
  expectedRole: "admin" | "member"
): Promise<{ ok: boolean; status: number }> {
  try {
    const res = await fetch(`${BACKEND_TARGET}/auth/me`, {
      method: "GET",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${token}`,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      return { ok: false, status: res.status === 401 || res.status === 403 ? 401 : 502 };
    }

    const json = (await res.json()) as {
      user?: { role?: string; status?: string };
    };
    const user = json?.user;
    if (!user || user.status !== "active") {
      return { ok: false, status: 403 };
    }
    if (expectedRole === "admin" && user.role !== "admin") {
      return { ok: false, status: 403 };
    }
    if (expectedRole === "member" && user.role !== "member" && user.role !== "admin") {
      return { ok: false, status: 403 };
    }
    return { ok: true, status: 200 };
  } catch {
    return { ok: false, status: 502 };
  }
}

export async function GET(req: NextRequest) {
  const hasAdmin = Boolean(req.cookies.get(ADMIN_COOKIE_NAME)?.value);
  const hasMember = Boolean(req.cookies.get(MEMBER_COOKIE_NAME)?.value);

  return NextResponse.json(
    {
      success: true,
      authenticated: {
        admin: hasAdmin,
        member: hasMember,
      },
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );
}

export async function POST(req: NextRequest) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json(
      { success: false, message: "طلب غير مصرح به (مصدر غير متطابق)." },
      { status: 403 }
    );
  }

  const contentType = (req.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return NextResponse.json(
      { success: false, message: "نوع المحتوى يجب أن يكون application/json." },
      { status: 415 }
    );
  }

  try {
    const body = (await req.json()) as { role?: unknown; token?: unknown };
    const role = body?.role;
    const token = typeof body?.token === "string" ? body.token.trim() : "";

    if (
      (role !== "admin" && role !== "member") ||
      !token ||
      token.length > 512 ||
      token === "admin-session-active"
    ) {
      return NextResponse.json(
        { success: false, message: "بيانات الجلسة غير صالحة." },
        { status: 400 }
      );
    }

    const verification = await verifySessionTokenWithBackend(token, role);
    if (!verification.ok) {
      return NextResponse.json(
        {
          success: false,
          message:
            verification.status === 502
              ? "تعذر التحقق من الجلسة مع الخادم حالياً."
              : "رمز الجلسة غير صالح أو غير مصرح به.",
        },
        { status: verification.status }
      );
    }

    const cookieName = role === "admin" ? ADMIN_COOKIE_NAME : MEMBER_COOKIE_NAME;
    const secure = isHttpsRequest(req);

    const response = NextResponse.json(
      { success: true },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate",
        },
      }
    );

    response.cookies.set(cookieName, token, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: COOKIE_MAX_AGE_SECONDS,
    });

    return response;
  } catch {
    return NextResponse.json(
      { success: false, message: "تعذر معالجة الجلسة." },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!isSameOriginRequest(req)) {
    return NextResponse.json(
      { success: false, message: "طلب غير مصرح به (مصدر غير متطابق)." },
      { status: 403 }
    );
  }

  let role: string | null = req.nextUrl.searchParams.get("role");
  if (!role) {
    try {
      const body = (await req.json()) as { role?: unknown };
      if (typeof body?.role === "string") {
        role = body.role;
      }
    } catch {
      // Optional JSON body
    }
  }

  const secure = isHttpsRequest(req);
  const response = NextResponse.json(
    { success: true },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate",
      },
    }
  );

  const clearCookie = (name: string) => {
    response.cookies.set(name, "", {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: 0,
    });
  };

  if (role === "admin") {
    clearCookie(ADMIN_COOKIE_NAME);
  } else if (role === "member") {
    clearCookie(MEMBER_COOKIE_NAME);
  } else {
    clearCookie(ADMIN_COOKIE_NAME);
    clearCookie(MEMBER_COOKIE_NAME);
  }

  return response;
}
