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

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Proxies sticker/GIF bytes so the board UI can preview & insert when CDNs block the browser. */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("url");
  if (!raw || !isAllowedUrl(raw)) {
    return NextResponse.json({ error: "Invalid url" }, { status: 400 });
  }

  try {
    const upstream = await fetch(raw, {
      headers: {
        Accept: "image/*,*/*",
        "User-Agent": "2easy-board-media/1.0",
      },
      cache: "force-cache",
    });
    if (!upstream.ok) {
      return NextResponse.json({ error: "Upstream failed" }, { status: 502 });
    }

    const contentType =
      upstream.headers.get("content-type") || "application/octet-stream";
    const buffer = await upstream.arrayBuffer();

    return new NextResponse(buffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      },
    });
  } catch {
    return NextResponse.json({ error: "Proxy failed" }, { status: 502 });
  }
}
