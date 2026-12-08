import { NextRequest, NextResponse } from "next/server";

const ADMIN_COOKIE_NAME = "eduhub_admin_token";
const MEMBER_COOKIE_NAME = "eduhub_member_token";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

function isHttpsRequest(req: NextRequest): boolean {
  const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol;
  return proto.includes("https");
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
  try {
    const body = (await req.json()) as { role?: unknown; token?: unknown };
    const role = body?.role;
    const token = typeof body?.token === "string" ? body.token.trim() : "";

    if ((role !== "admin" && role !== "member") || !token || token === "admin-session-active") {
      return NextResponse.json(
        { success: false, message: "بيانات الجلسة غير صالحة." },
        { status: 400 }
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
