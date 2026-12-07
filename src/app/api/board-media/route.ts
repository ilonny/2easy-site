import { NextRequest, NextResponse } from "next/server";

const ALLOWED_HOST_SUFFIXES = [
  "gifsnap.com",
  "giphy.com",
  "tenor.com",
  "giphyusercontent.com",
  "klipy.com",
  "r2.dev",
];

const isAllowedUrl = (raw: string) => {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") {
      return false;
    }
    return ALLOWED_HOST_SUFFIXES.some(
      (suffix) =>
        url.hostname === suffix || url.hostname.endsWith(`.${suffix}`),
    );
  } catch {
    return false;
  }
};

const backendBase = () =>
  (
    process.env.NEXT_PUBLIC_BASE_URL ||
    process.env.BASE_URL ||
    "https://api.2easyeng.com"
  ).replace(/\/$/, "");

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Same-origin board media URL for <img> / fetch.
 * Durable bytes live on our API disk (`/api/board/media/cache` → uploads/board-media).
 * Shared for all users: first open fills the server cache, everyone else reuses it.
 */
const fetchWithTimeout = async (
  url: string,
  init: RequestInit,
  timeoutMs: number,
) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url");
  if (!raw || !isAllowedUrl(raw)) {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  try {
    const upstreamUrl = new URL(`${backendBase()}/api/board/media/cache`);
    upstreamUrl.searchParams.set("url", raw);
    // Stream bytes through BFF (still fills shared S3/disk for everyone).
    upstreamUrl.searchParams.set("redirect", "0");

    const upstream = await fetchWithTimeout(
      upstreamUrl.toString(),
      {
        headers: {
          Accept: "image/*,*/*",
          "User-Agent": "2easy-board-media/1.0",
        },
        // Prefer fresh fill of shared server cache over a stale empty edge miss.
        cache: "no-store",
        redirect: "follow",
      },
      12_000,
    );

    if (upstream.ok) {
      const contentType =
        upstream.headers.get("content-type") || "application/octet-stream";
      const buffer = await upstream.arrayBuffer();
      return new NextResponse(buffer, {
        headers: {
          "Content-Type": contentType,
          "Cache-Control":
            "public, max-age=86400, stale-while-revalidate=604800",
          "X-2easy-Media-Cache":
            upstream.headers.get("x-2easy-media-cache") || "backend",
        },
      });
    }

    // Fallback: direct CDN fetch so the board still works if API cache is down.
    // no-store — never keep a stale still-frame thumb in the Next cache.
    const direct = await fetchWithTimeout(
      raw,
      {
        headers: {
          Accept: "image/*,*/*",
          "User-Agent": "2easy-board-media/1.0",
        },
        cache: "no-store",
      },
      10_000,
    );
    if (!direct.ok) {
      return NextResponse.json({ error: "Upstream failed" }, { status: 502 });
    }
    const contentType =
      direct.headers.get("content-type") || "application/octet-stream";
    const buffer = await direct.arrayBuffer();
    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control":
          "public, max-age=86400, stale-while-revalidate=604800",
        "X-2easy-Media-Cache": "next-fallback",
      },
    });
  } catch {
    return NextResponse.json({ error: "Proxy failed" }, { status: 502 });
  }
}
