import { NextRequest, NextResponse } from "next/server";

const CLOUD_FALLBACK = "https://api.gazaeduhub.com/api";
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

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  // Validate ID is numeric to prevent path traversal
  if (!id || !/^\d+$/.test(id)) {
    return new NextResponse(null, { status: 400 });
  }

  const targetUrl = `${BACKEND_TARGET}/events/${id}/image`;

  try {
    let res = await fetch(targetUrl, {
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    if (
      !IS_LOCAL_ISOLATED &&
      !res.ok &&
      res.status >= 500 &&
      (targetUrl.includes("127.0.0.1") || targetUrl.includes("localhost"))
    ) {
      try {
        res = await fetch(`${CLOUD_FALLBACK}/events/${id}/image`, {
          cache: "no-store",
          signal: AbortSignal.timeout(15000),
        });
      } catch {}
    }

    if (!res.ok) {
      return new NextResponse(null, { status: res.status });
    }

    const rawContentType = res.headers.get("content-type") || "image/jpeg";
    const normalizedMime = rawContentType.split(";")[0].trim().toLowerCase();
    const allowedMimes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const contentType = allowedMimes.includes(normalizedMime) ? normalizedMime : "image/jpeg";

    return new NextResponse(res.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Failed to stream event image:", error);
    return new NextResponse(null, { status: 500 });
  }
}

