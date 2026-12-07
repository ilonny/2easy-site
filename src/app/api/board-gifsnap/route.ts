import { NextRequest, NextResponse } from "next/server";

/**
 * GifSnap internal API is faster/stabler than /api/v1 for search.
 * We keep a v1 fallback for stickers/gifs shapes the board already understands.
 */
const INTERNAL_BASE = "https://gifsnap.com/api";
const V1_BASE = "https://gifsnap.com/api/v1";

const ALLOWED_PATH = /^\/(gifs|stickers)\/(trending|search)$/;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fetchText = async (url: string, timeoutMs: number) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    const text = await response.text();
    return { ok: response.ok, status: response.status, text };
  } finally {
    clearTimeout(timer);
  }
};

type TInternalItem = {
  id?: string;
  title?: string;
  url?: string;
  preview?: string;
  thumbnail_url?: string;
  source_url?: string;
  width?: number;
  height?: number;
};

/** Normalize internal `{ results }` → v1-like `{ data }` for the board client. */
const normalizeInternal = (text: string) => {
  const parsed = JSON.parse(text) as {
    results?: TInternalItem[];
    data?: unknown;
  };
  if (Array.isArray(parsed.data)) {
    return text;
  }
  const results = Array.isArray(parsed.results) ? parsed.results : [];
  const data = results.map((item) => ({
    id: item.id,
    title: item.title || "GIF",
    // Prefer R2 / gifsnap media URL; keep source as last resort.
    url: item.url || item.source_url || "",
    preview_url: item.preview || item.thumbnail_url || "",
    thumbnail_url: item.thumbnail_url || item.preview || "",
    width: item.width || 200,
    height: item.height || 200,
    source: "gifsnap",
  }));
  return JSON.stringify({ data, pagination: { count: data.length } });
};

/** Server-side GifSnap proxy — prefer internal API, fall back to v1. */
export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "";
  if (!ALLOWED_PATH.test(path)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const limit = req.nextUrl.searchParams.get("limit") || "16";
  const q = req.nextUrl.searchParams.get("q") || "";
  const isSearch = path.endsWith("/search");
  const isStickers = path.startsWith("/stickers");
  const type = isStickers ? "sticker" : "gif";

  const internal = new URL(
    `${INTERNAL_BASE}/${isSearch ? "search" : "trending"}`,
  );
  internal.searchParams.set("limit", limit);
  internal.searchParams.set("offset", "0");
  internal.searchParams.set("type", type);
  if (isSearch) {
    internal.searchParams.set("q", q || (isStickers ? "sticker" : "funny"));
  }

  try {
    const primary = await fetchText(internal.toString(), 7_000);
    if (primary.ok) {
      const body = normalizeInternal(primary.text);
      return new NextResponse(body, {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Cache-Control": "public, max-age=120, stale-while-revalidate=600",
          "X-2easy-Gifsnap": "internal",
        },
      });
    }

    // Fallback: legacy v1
    const v1 = new URL(`${V1_BASE}${path}`);
    req.nextUrl.searchParams.forEach((value, key) => {
      if (key === "path") return;
      v1.searchParams.set(key, value);
    });
    if (!v1.searchParams.has("limit")) {
      v1.searchParams.set("limit", limit);
    }
    const secondary = await fetchText(v1.toString(), 8_000);
    if (!secondary.ok) {
      return NextResponse.json(
        { error: "GifSnap proxy failed" },
        { status: 502 },
      );
    }
    return new NextResponse(secondary.text, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=120, stale-while-revalidate=600",
        "X-2easy-Gifsnap": "v1",
      },
    });
  } catch {
    return NextResponse.json({ error: "GifSnap proxy failed" }, { status: 502 });
  }
}
