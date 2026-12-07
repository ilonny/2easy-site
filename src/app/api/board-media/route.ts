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

const asImageResponse = (
  buffer: ArrayBuffer,
  contentType: string,
  cacheHeader: string,
) =>
  new NextResponse(buffer, {
    headers: {
      "Content-Type": contentType || "application/octet-stream",
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      "X-2easy-Media-Cache": cacheHeader,
    },
  });

/** Warm shared API disk cache without blocking the user response. */
const warmSharedCache = (raw: string) => {
  try {
    const warmUrl = new URL(`${backendBase()}/api/board/media/cache`);
    warmUrl.searchParams.set("url", raw);
    warmUrl.searchParams.set("redirect", "0");
    void fetch(warmUrl.toString(), {
      headers: {
        Accept: "image/*,*/*",
        "User-Agent": "2easy-board-media-warm/1.0",
      },
      cache: "no-store",
    }).catch(() => undefined);
  } catch {
    /* ignore */
  }
};

/**
 * Same-origin board media for <img> / fetch.
 * Fast path: CDN. Background: fill shared server disk cache for everyone.
 */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url");
  if (!raw || !isAllowedUrl(raw)) {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  // Kick off shared cache fill immediately; do not await.
  warmSharedCache(raw);

  // 1) CDN first — search grid / insert must not wait on API.
  try {
    const direct = await fetchWithTimeout(
      raw,
      {
        headers: {
          Accept: "image/*,*/*",
          "User-Agent": "2easy-board-media/1.0",
        },
        cache: "no-store",
        redirect: "follow",
      },
      8_000,
    );
    if (direct.ok) {
      const contentType =
        direct.headers.get("content-type") || "application/octet-stream";
      return asImageResponse(
        await direct.arrayBuffer(),
        contentType,
        "cdn-warm",
      );
    }
  } catch {
    /* try shared cache next */
  }

  // 2) Shared server cache (short wait — may already be warm).
  try {
    const upstreamUrl = new URL(`${backendBase()}/api/board/media/cache`);
    upstreamUrl.searchParams.set("url", raw);
    upstreamUrl.searchParams.set("redirect", "0");
    const upstream = await fetchWithTimeout(
      upstreamUrl.toString(),
      {
        headers: {
          Accept: "image/*,*/*",
          "User-Agent": "2easy-board-media/1.0",
        },
        cache: "no-store",
        redirect: "follow",
      },
      4_000,
    );
    if (upstream.ok) {
      const contentType =
        upstream.headers.get("content-type") || "application/octet-stream";
      return asImageResponse(
        await upstream.arrayBuffer(),
        contentType,
        upstream.headers.get("x-2easy-media-cache") || "backend",
      );
    }
  } catch {
    /* fall through */
  }

  return NextResponse.json({ error: "Proxy failed" }, { status: 502 });
}
