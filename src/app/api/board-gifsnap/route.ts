import { NextRequest, NextResponse } from "next/server";

const BASE = "https://gifsnap.com/api/v1";
const ALLOWED_PATH = /^\/(gifs|stickers)\/(trending|search)$/;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Server-side GifSnap proxy — browser calls to trending occasionally hang. */
export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "";
  if (!ALLOWED_PATH.test(path)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const upstream = new URL(`${BASE}${path}`);
  req.nextUrl.searchParams.forEach((value, key) => {
    if (key === "path") return;
    upstream.searchParams.set(key, value);
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);
  try {
    const response = await fetch(upstream.toString(), {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    const text = await response.text();
    return new NextResponse(text, {
      status: response.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
      },
    });
  } catch {
    return NextResponse.json({ error: "GifSnap proxy failed" }, { status: 502 });
  } finally {
    clearTimeout(timer);
  }
}
