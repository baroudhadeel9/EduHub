import { NextRequest, NextResponse } from "next/server";

const CLOUD_FALLBACK = "https://api.gazaeduhub.com/api";
const RENDER_DIRECT_FALLBACK = "https://eduhub-api-uz1z.onrender.com/api";

const HAS_EXPLICIT_BACKEND_URL = Boolean(process.env.BACKEND_API_URL);
const IS_LOCAL_ISOLATED =
  process.env.DISABLE_CLOUD_FALLBACK === "true" ||
  HAS_EXPLICIT_BACKEND_URL ||
  (!HAS_EXPLICIT_BACKEND_URL && process.env.NODE_ENV === "development");

const BACKEND_TARGET =
  process.env.BACKEND_API_URL ||
  (IS_LOCAL_ISOLATED
    ? "http://127.0.0.1:8000/api"
    : CLOUD_FALLBACK);

function isAdminRefererPath(referer: string): boolean {
  if (!referer) return false;
  try {
    const pathname = new URL(referer).pathname;
    return pathname === "/admin" || pathname.startsWith("/admin/");
  } catch {
    return false;
  }
}

// Background Keep-Alive tracker to prevent Render free-tier sleep (disabled in local isolation)
let lastKeepAlive = 0;

function triggerBackgroundKeepAlive() {
  if (IS_LOCAL_ISOLATED) return;
  if (BACKEND_TARGET.includes("127.0.0.1") || BACKEND_TARGET.includes("localhost")) return;
  const now = Date.now();
  if (now - lastKeepAlive > 7 * 60 * 1000) {
    lastKeepAlive = now;
    fetch(`${BACKEND_TARGET}/health`, {
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    }).catch(() => {});
  }
}

async function handleProxy(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  const segments = path || [];

  // Security check: Strict segment validation (Path Traversal / SSRF Prevention)
  const SEGMENT_REGEX = /^[a-zA-Z0-9_.-]+$/;
  for (const seg of segments) {
    if (
      !SEGMENT_REGEX.test(seg) ||
      seg === "." ||
      seg === ".." ||
      seg.includes("..") ||
      seg.includes("%")
    ) {
      return NextResponse.json(
        { success: false, message: "مسار غير صالح." },
        { status: 400 }
      );
    }
  }

  const pathStr = segments.join("/");
  const search = req.nextUrl.search;
  const targetUrl = `${BACKEND_TARGET}/${pathStr}${search}`;

  const forwardHeaders = new Headers();

  const auth = req.headers.get("authorization");
  const authScope = req.headers.get("x-auth-scope");
  const referer = req.headers.get("referer") || "";
  const adminCookieToken = req.cookies.get("eduhub_admin_token")?.value;
  const memberCookieToken = req.cookies.get("eduhub_member_token")?.value;

  const isExplicitRealBearer =
    Boolean(auth) &&
    auth !== "Bearer " &&
    auth !== "Bearer null" &&
    auth !== "Bearer undefined" &&
    auth !== "Bearer admin-session-active";

  if (isExplicitRealBearer && auth) {
    forwardHeaders.set("Authorization", auth);
  } else if (authScope === "admin" || pathStr.startsWith("admin/")) {
    if (adminCookieToken) {
      forwardHeaders.set("Authorization", `Bearer ${adminCookieToken}`);
    }
  } else if (
    authScope === "member" ||
    pathStr.startsWith("member/") ||
    pathStr === "bookings/my" ||
    pathStr.startsWith("members/my-quota")
  ) {
    // Exclude public auth endpoints inside member/ (e.g. member/login)
    if (pathStr !== "member/login" && memberCookieToken) {
      forwardHeaders.set("Authorization", `Bearer ${memberCookieToken}`);
    }
  } else if (pathStr === "bookings" || pathStr.startsWith("bookings/")) {
    const preferAdmin = isAdminRefererPath(referer);
    const tokenToUse = preferAdmin ? adminCookieToken : memberCookieToken;
    if (tokenToUse) {
      forwardHeaders.set("Authorization", `Bearer ${tokenToUse}`);
    }
  } else if (
    pathStr.startsWith("achievements/") ||
    pathStr === "auth/me" ||
    pathStr === "auth/logout"
  ) {
    const preferAdmin = isAdminRefererPath(referer);
    const tokenToUse = preferAdmin ? adminCookieToken : memberCookieToken;
    if (tokenToUse) {
      forwardHeaders.set("Authorization", `Bearer ${tokenToUse}`);
    }
  }
  // Public/unscoped routes intentionally receive NO auth cookie token to prevent cross-scope leaks.

  const accept = req.headers.get("accept") || "*/*";
  forwardHeaders.set("Accept", accept);

  const contentType = req.headers.get("content-type");
  if (contentType) forwardHeaders.set("Content-Type", contentType);

  const rangeHeader = req.headers.get("range");
  if (rangeHeader) forwardHeaders.set("Range", rangeHeader);

  // Forward client IP for accurate per-IP backend rate limiting
  const xff = req.headers.get("x-forwarded-for");
  if (xff) {
    forwardHeaders.set("X-Forwarded-For", xff.split(",")[0].trim());
  }
  const realIp = req.headers.get("x-real-ip");
  if (realIp) {
    forwardHeaders.set("X-Real-IP", realIp.trim());
  }

  const method = req.method;

  // Trigger non-blocking keep-alive ping to keep the cloud server warm
  triggerBackgroundKeepAlive();

  let body: BodyInit | null = null;
  if (method !== "GET" && method !== "HEAD") {
    try {
      const contentLengthHeader = Number(req.headers.get("content-length") || "0");
      const MAX_BODY_BYTES = 56 * 1024 * 1024; // Matches backend 52MB video upload limit + multipart overhead
      if (Number.isFinite(contentLengthHeader) && contentLengthHeader > MAX_BODY_BYTES) {
        return NextResponse.json(
          { success: false, message: "حجم الطلب يتجاوز الحد الأقصى المسموح به." },
          { status: 413 }
        );
      }
      const buffer = await req.arrayBuffer();
      if (buffer.byteLength > MAX_BODY_BYTES) {
        return NextResponse.json(
          { success: false, message: "حجم الطلب يتجاوز الحد الأقصى المسموح به." },
          { status: 413 }
        );
      }
      if (buffer.byteLength > 0) {
        body = buffer;
      }
    } catch {
      body = null;
    }
  }

  let upstreamRes: Response | null = null;
  const isIdempotentMethod = method === "GET" || method === "HEAD" || method === "OPTIONS";

  try {
    upstreamRes = await fetch(targetUrl, {
      method,
      headers: forwardHeaders,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
    });
  } catch (err: unknown) {
    // Only retry safe/idempotent requests on fallback targets when no explicit BACKEND_API_URL is set
    if (!IS_LOCAL_ISOLATED && isIdempotentMethod) {
      if (targetUrl.includes("127.0.0.1") || targetUrl.includes("localhost")) {
        try {
          const fallbackUrl = `${CLOUD_FALLBACK}/${pathStr}${search}`;
          upstreamRes = await fetch(fallbackUrl, {
            method,
            headers: forwardHeaders,
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          });
        } catch (fallbackErr) {
          console.error("Cloud fallback error:", fallbackErr);
        }
      }

      // If upstream failed or SSL certificate is still pending, retry with Render direct fallback
      if (!upstreamRes) {
        try {
          await new Promise((r) => setTimeout(r, 800));
          const retryUrl = `${RENDER_DIRECT_FALLBACK}/${pathStr}${search}`;
          upstreamRes = await fetch(retryUrl, {
            method,
            headers: forwardHeaders,
            cache: "no-store",
            signal: AbortSignal.timeout(15000),
          });
        } catch (retryErr) {
          console.error("Direct Render fallback failed:", retryErr);
        }
      }
    }

    if (!upstreamRes) {
      console.error("Next.js Proxy upstream error:", err);
      const isLocalTarget =
        targetUrl.includes("127.0.0.1") || targetUrl.includes("localhost");
      return NextResponse.json(
        {
          success: false,
          message:
            IS_LOCAL_ISOLATED || isLocalTarget
              ? "تعذر الاتصال بسيرفر الباك إند المحلي (127.0.0.1:8000). الوضع المحلي معزول تماماً عن الإنتاج."
              : "تعذر الاتصال بسيرفر الباك إند حالياً. يرجى الانتظار ثوانٍ حتى يستيقظ السيرفر من وضع الخمول.",
        },
        {
          status: 502,
        }
      );
    }
  }

  const resHeaders = new Headers();
  const upContentType = upstreamRes.headers.get("content-type");
  if (upContentType) {
    resHeaders.set("Content-Type", upContentType);
  }
  const upContentDisposition = upstreamRes.headers.get("content-disposition");
  if (upContentDisposition) {
    resHeaders.set("Content-Disposition", upContentDisposition);
  }
  const upContentRange = upstreamRes.headers.get("content-range");
  if (upContentRange) {
    resHeaders.set("Content-Range", upContentRange);
  }
  const upAcceptRanges = upstreamRes.headers.get("accept-ranges");
  if (upAcceptRanges) {
    resHeaders.set("Accept-Ranges", upAcceptRanges);
  }
  const upContentLength = upstreamRes.headers.get("content-length");
  if (upContentLength && !upstreamRes.headers.get("content-encoding")) {
    resHeaders.set("Content-Length", upContentLength);
  }
  resHeaders.set("X-Content-Type-Options", "nosniff");

  if (
    upstreamRes.ok &&
    pathStr.startsWith("achievements/") &&
    upContentType?.startsWith("image/")
  ) {
    resHeaders.set("Cache-Control", "private, max-age=3600");
  } else if (
    upstreamRes.ok &&
    method === "GET" &&
    pathStr.startsWith("cms/media/")
  ) {
    resHeaders.set("Cache-Control", "public, max-age=3600");
  } else {
    resHeaders.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  }

  return new NextResponse(upstreamRes.body, {
    status: upstreamRes.status,
    headers: resHeaders,
  });
}

export async function GET(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, ctx);
}

export async function POST(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, ctx);
}

export async function PUT(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, ctx);
}

export async function PATCH(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, ctx);
}

export async function DELETE(
  req: NextRequest,
  ctx: { params: Promise<{ path: string[] }> }
) {
  return handleProxy(req, ctx);
}

export async function OPTIONS(req: NextRequest) {
  const origin = req.headers.get("origin");

  // Same-origin requests without an origin header
  if (!origin) {
    return new NextResponse(null, { status: 204 });
  }

  const allowedOrigins = [
    "https://gazaeduhub.com",
    "https://www.gazaeduhub.com",
    ...(process.env.NODE_ENV !== "production"
      ? ["http://localhost:3000", "http://127.0.0.1:3000"]
      : []),
  ];

  if (!allowedOrigins.includes(origin)) {
    return new NextResponse(null, { status: 403 });
  }

  return new NextResponse(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept, X-Auth-Scope",
      "Access-Control-Max-Age": "86400",
    },
  });
}
