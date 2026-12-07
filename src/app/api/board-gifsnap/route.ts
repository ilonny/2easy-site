import { NextRequest, NextResponse } from "next/server";

/**
 * Multi-provider GIF/sticker search for the board picker.
 * 1) Giphy (GIPHY_API_KEY) — preferred when configured
 * 2) GifSnap internal + v1 — free fallback
 * 3) Static curated pack — last resort so the UI never hard-fails
 */

const GIPHY_BASE = "https://api.giphy.com/v1";
const GIFSNAP_INTERNAL = "https://gifsnap.com/api";
const GIFSNAP_V1 = "https://gifsnap.com/api/v1";

const ALLOWED_PATH = /^\/(gifs|stickers)\/(trending|search)$/;

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type TBoardGifItem = {
  id: string;
  title: string;
  url: string;
  preview_url: string;
  width: number;
  height: number;
  source?: string;
};

const CURATED: TBoardGifItem[] = [
  {
    id: "giphy_3o7TKSjRrfIPjeiVyM",
    title: "Thumbs up",
    url: "https://media2.giphy.com/media/3o7TKSjRrfIPjeiVyM/giphy.gif",
    preview_url: "https://media2.giphy.com/media/3o7TKSjRrfIPjeiVyM/200.webp",
    width: 480,
    height: 480,
    source: "curated",
  },
  {
    id: "giphy_l0MYt5jPR6QX5pnqM",
    title: "Party",
    url: "https://media2.giphy.com/media/l0MYt5jPR6QX5pnqM/giphy.gif",
    preview_url: "https://media2.giphy.com/media/l0MYt5jPR6QX5pnqM/200.webp",
    width: 480,
    height: 270,
    source: "curated",
  },
  {
    id: "giphy_JIX9t2j0ZTN9S",
    title: "Cat typing",
    url: "https://media2.giphy.com/media/JIX9t2j0ZTN9S/giphy.gif",
    preview_url: "https://media2.giphy.com/media/JIX9t2j0ZTN9S/200.webp",
    width: 460,
    height: 328,
    source: "curated",
  },
  {
    id: "giphy_5GoVLxqEohhlz2fn6q",
    title: "Happy dance",
    url: "https://media2.giphy.com/media/5GoVLxqEohhlz2fn6q/giphy.gif",
    preview_url: "https://media2.giphy.com/media/5GoVLxqEohhlz2fn6q/200.webp",
    width: 480,
    height: 360,
    source: "curated",
  },
  {
    id: "giphy_26BRuo6sLetdllPAQ",
    title: "Applause",
    url: "https://media2.giphy.com/media/26BRuo6sLetdllPAQ/giphy.gif",
    preview_url: "https://media2.giphy.com/media/26BRuo6sLetdllPAQ/200.webp",
    width: 480,
    height: 270,
    source: "curated",
  },
  {
    id: "giphy_xT9IgG50Fy7i0voRpC",
    title: "Mind blown",
    url: "https://media2.giphy.com/media/xT9IgG50Fy7i0voRpC/giphy.gif",
    preview_url: "https://media2.giphy.com/media/xT9IgG50Fy7i0voRpC/200.webp",
    width: 480,
    height: 270,
    source: "curated",
  },
  {
    id: "giphy_ICOgUNjpvO0PC",
    title: "Minions laugh",
    url: "https://media2.giphy.com/media/ICOgUNjpvO0PC/giphy.gif",
    preview_url: "https://media2.giphy.com/media/ICOgUNjpvO0PC/200.webp",
    width: 500,
    height: 281,
    source: "curated",
  },
  {
    id: "giphy_111ebonMs90YLu",
    title: "Excited",
    url: "https://media2.giphy.com/media/111ebonMs90YLu/giphy.gif",
    preview_url: "https://media2.giphy.com/media/111ebonMs90YLu/200.webp",
    width: 500,
    height: 213,
    source: "curated",
  },
];

const fetchJson = async (url: string, timeoutMs: number) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
      cache: "no-store",
      signal: controller.signal,
    });
    const text = await response.text();
    if (!response.ok) {
      return null;
    }
    try {
      return JSON.parse(text) as unknown;
    } catch {
      return null;
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
};

const okPayload = (data: TBoardGifItem[], provider: string) =>
  NextResponse.json(
    { data, pagination: { count: data.length }, provider },
    {
      headers: {
        "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
        "X-2easy-Gif-Provider": provider,
      },
    },
  );

type TGiphyImage = {
  url?: string;
  width?: string;
  height?: string;
  webp?: string;
};

type TGiphyItem = {
  id?: string;
  title?: string;
  images?: {
    original?: TGiphyImage;
    fixed_height_small?: TGiphyImage;
    preview_webp?: TGiphyImage;
    downsized?: TGiphyImage;
  };
};

const mapGiphy = (items: TGiphyItem[]): TBoardGifItem[] =>
  items
    .map((item) => {
      const id = String(item.id || "").trim();
      if (!id) return null;
      const original = item.images?.original;
      const small = item.images?.fixed_height_small;
      const preview = item.images?.preview_webp;
      const url =
        original?.url ||
        `https://media2.giphy.com/media/${id}/giphy.gif`;
      const previewUrl =
        preview?.url ||
        small?.webp ||
        small?.url ||
        `https://media2.giphy.com/media/${id}/200.webp`;
      return {
        id: `giphy_${id}`,
        title: String(item.title || "GIF"),
        url,
        preview_url: previewUrl,
        width: Number(original?.width || small?.width) || 200,
        height: Number(original?.height || small?.height) || 200,
        source: "giphy",
      } satisfies TBoardGifItem;
    })
    .filter((item): item is TBoardGifItem => Boolean(item));

const fromGiphy = async (params: {
  isSearch: boolean;
  isStickers: boolean;
  q: string;
  limit: string;
}) => {
  const key = (
    process.env.GIPHY_API_KEY ||
    process.env.NEXT_PUBLIC_GIPHY_API_KEY ||
    // Board sticker/GIF picker — Giphy API (SDK not used).
    "6JvJOx8VFdHIzkJ1cNrVNNi9CBhIcacT"
  ).trim();
  if (!key) return null;

  const kind = params.isStickers ? "stickers" : "gifs";
  const endpoint = params.isSearch ? "search" : "trending";
  const url = new URL(`${GIPHY_BASE}/${kind}/${endpoint}`);
  url.searchParams.set("api_key", key);
  url.searchParams.set("limit", params.limit);
  url.searchParams.set("rating", "pg-13");
  if (params.isSearch) {
    url.searchParams.set("q", params.q || (params.isStickers ? "cute" : "funny"));
  }

  const json = (await fetchJson(url.toString(), 6_000)) as {
    data?: TGiphyItem[];
  } | null;
  const data = mapGiphy(Array.isArray(json?.data) ? json!.data! : []);
  return data.length ? data : null;
};

type TGifSnapInternal = {
  results?: Array<{
    id?: string;
    title?: string;
    url?: string;
    preview?: string;
    thumbnail_url?: string;
    source_url?: string;
    width?: number;
    height?: number;
  }>;
};

type TGifSnapV1 = {
  data?: Array<{
    id?: string | number;
    title?: string;
    url?: string;
    preview_url?: string;
    thumbnail_url?: string;
    animated_preview?: { url?: string };
    width?: number;
    height?: number;
  }>;
};

const mapGifSnapInternal = (json: TGifSnapInternal | null): TBoardGifItem[] => {
  const results = Array.isArray(json?.results) ? json!.results! : [];
  return results
    .map((item) => {
      const url = String(item.url || item.source_url || "").trim();
      if (!url) return null;
      return {
        id: String(item.id || url),
        title: String(item.title || "GIF"),
        url,
        preview_url: String(
          item.preview || item.thumbnail_url || url,
        ),
        width: Number(item.width) || 200,
        height: Number(item.height) || 200,
        source: "gifsnap",
      } satisfies TBoardGifItem;
    })
    .filter((item): item is TBoardGifItem => Boolean(item));
};

const mapGifSnapV1 = (json: TGifSnapV1 | null): TBoardGifItem[] => {
  const results = Array.isArray(json?.data) ? json!.data! : [];
  return results
    .map((item) => {
      const url = String(item.url || "").trim();
      if (!url) return null;
      const preview = String(
        item.animated_preview?.url ||
          item.preview_url ||
          item.thumbnail_url ||
          url,
      );
      return {
        id: String(item.id || url),
        title: String(item.title || "GIF"),
        url,
        preview_url: preview,
        width: Number(item.width) || 200,
        height: Number(item.height) || 200,
        source: "gifsnap",
      } satisfies TBoardGifItem;
    })
    .filter((item): item is TBoardGifItem => Boolean(item));
};

const fromGifSnap = async (params: {
  isSearch: boolean;
  isStickers: boolean;
  q: string;
  limit: string;
}) => {
  // GifSnap /stickers is empty — always search gifs with a sticker hint.
  const q = params.isSearch
    ? params.q || (params.isStickers ? "sticker" : "funny")
    : params.isStickers
      ? "sticker"
      : "";

  const internal = new URL(
    `${GIFSNAP_INTERNAL}/${params.isSearch || params.isStickers ? "search" : "trending"}`,
  );
  internal.searchParams.set("limit", params.limit);
  internal.searchParams.set("offset", "0");
  internal.searchParams.set("type", "gif");
  if (q) internal.searchParams.set("q", q);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const json = (await fetchJson(
      internal.toString(),
      5_000 + attempt * 2_000,
    )) as TGifSnapInternal | null;
    const data = mapGifSnapInternal(json);
    if (data.length) return data;
  }

  const v1Path =
    params.isSearch || params.isStickers
      ? "/gifs/search"
      : "/gifs/trending";
  const v1 = new URL(`${GIFSNAP_V1}${v1Path}`);
  v1.searchParams.set("limit", params.limit);
  if (params.isSearch || params.isStickers) {
    v1.searchParams.set("q", q || "funny");
  }
  const v1Json = (await fetchJson(v1.toString(), 7_000)) as TGifSnapV1 | null;
  const v1Data = mapGifSnapV1(v1Json);
  return v1Data.length ? v1Data : null;
};

export async function GET(req: NextRequest) {
  const path = req.nextUrl.searchParams.get("path") || "";
  if (!ALLOWED_PATH.test(path)) {
    return NextResponse.json({ error: "Invalid path" }, { status: 400 });
  }

  const limit = req.nextUrl.searchParams.get("limit") || "16";
  const q = (req.nextUrl.searchParams.get("q") || "").trim();
  const isSearch = path.endsWith("/search");
  const isStickers = path.startsWith("/stickers");

  const params = { isSearch, isStickers, q, limit };

  try {
    const giphy = await fromGiphy(params);
    if (giphy?.length) {
      return okPayload(giphy, "giphy");
    }

    const gifsnap = await fromGifSnap(params);
    if (gifsnap?.length) {
      return okPayload(gifsnap, "gifsnap");
    }

    // Never hard-fail the picker — curated Giphy CDN pack always works.
    const curated = isSearch && q
      ? CURATED.filter((item) =>
          item.title.toLowerCase().includes(q.toLowerCase()),
        )
      : CURATED;
    return okPayload(curated.length ? curated : CURATED, "curated");
  } catch {
    return okPayload(CURATED, "curated");
  }
}
