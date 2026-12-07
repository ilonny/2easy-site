export type TGifSnapItem = {
  id: string;
  title: string;
  url: string;
  previewUrl: string;
  width: number;
  height: number;
};

type TGifSnapRaw = {
  id?: string | number;
  title?: string;
  url?: string;
  preview_url?: string;
  thumbnail_url?: string;
  preview?: string;
  source_url?: string;
  animated_preview?: { url?: string };
  width?: number;
  height?: number;
};

/** Same-origin proxy — CDN-first, warms shared server disk cache in background. */
export const boardMediaProxyUrl = (url: string) =>
  `/api/board-media?url=${encodeURIComponent(url)}&v=2`;

const giphyIdFromGifSnapId = (id: string) => {
  const match = /^giphy_(.+)$/i.exec(id);
  return match?.[1] || null;
};

/** Hosts that frequently time out from our network / server — skip when alternatives exist. */
const isUnreliableHost = (raw: string) => {
  try {
    const host = new URL(raw).hostname.toLowerCase();
    return host === "klipy.com" || host.endsWith(".klipy.com");
  } catch {
    return true;
  }
};

const firstReliable = (...candidates: Array<string | undefined | null>) => {
  for (const value of candidates) {
    const url = String(value || "").trim();
    if (!url) continue;
    if (isUnreliableHost(url)) continue;
    return url;
  }
  for (const value of candidates) {
    const url = String(value || "").trim();
    if (url) return url;
  }
  return "";
};

/** True static thumbs only (gifsnap /thumbnails). Giphy /200.webp is animated. */
const looksStaticThumb = (raw: string) => {
  const lower = raw.toLowerCase();
  return lower.includes("/thumbnails/") || lower.includes("/thumbnail/");
};

/** Full animated asset for board insert + server cache. */
const pickInsertUrl = (raw: TGifSnapRaw) => {
  const id = String(raw.id || "");
  const giphyId = giphyIdFromGifSnapId(id);
  const giphyGif = giphyId
    ? `https://media2.giphy.com/media/${giphyId}/giphy.gif`
    : "";
  const giphyWebp = giphyId
    ? `https://media2.giphy.com/media/${giphyId}/giphy.webp`
    : "";

  const animated = String(raw.animated_preview?.url || "").trim();
  const primary = String(raw.url || "").trim();
  const source = String(raw.source_url || "").trim();

  return firstReliable(
    giphyGif,
    giphyWebp,
    looksStaticThumb(animated) ? "" : animated,
    looksStaticThumb(primary) ? "" : primary,
    looksStaticThumb(source) ? "" : source,
    primary,
  );
};

/**
 * Grid preview: prefer small animated webp (Giphy 200.webp / animated_preview).
 * Prefer the insert asset over frozen /thumbnails/ so the search grid plays.
 */
const pickPreviewUrl = (raw: TGifSnapRaw, insertUrl: string) => {
  const id = String(raw.id || "");
  const giphyId = giphyIdFromGifSnapId(id);
  const giphyAnimatedPreview = giphyId
    ? `https://media2.giphy.com/media/${giphyId}/200.webp`
    : "";
  const animated = String(raw.animated_preview?.url || "").trim();
  const insertIsPlayable =
    !!insertUrl &&
    !looksStaticThumb(insertUrl) &&
    /\.(gif|webp)(\?|$)/i.test(insertUrl);

  return firstReliable(
    looksStaticThumb(animated) ? "" : animated,
    giphyAnimatedPreview,
    insertIsPlayable ? insertUrl : "",
    looksStaticThumb(String(raw.preview_url || "")) ? "" : raw.preview_url,
    looksStaticThumb(String(raw.preview || "")) ? "" : raw.preview,
    raw.preview_url,
    raw.thumbnail_url,
    raw.preview,
    insertUrl,
  );
};

const mapItem = (raw: TGifSnapRaw): TGifSnapItem | null => {
  const insertRemote = pickInsertUrl(raw);
  if (!insertRemote) return null;
  const previewRemote = pickPreviewUrl(raw, insertRemote);
  return {
    id: String(raw.id ?? insertRemote),
    title: String(raw.title || "GIF"),
    url: boardMediaProxyUrl(insertRemote),
    previewUrl: boardMediaProxyUrl(previewRemote),
    width: Number(raw.width) || 200,
    height: Number(raw.height) || 200,
  };
};

const fetchList = async (
  path: "/gifs/trending" | "/gifs/search" | "/stickers/trending" | "/stickers/search",
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<TGifSnapItem[]> => {
  const url = new URL("/api/board-gifsnap", window.location.origin);
  url.searchParams.set("path", path);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const response = await fetch(url.toString(), { signal, cache: "default" });
  if (!response.ok) {
    throw new Error(`GifSnap ${response.status}`);
  }
  const data = (await response.json()) as { data?: TGifSnapRaw[] } | TGifSnapRaw[];
  const list = Array.isArray(data) ? data : data.data || [];
  return list.map(mapItem).filter((item): item is TGifSnapItem => Boolean(item));
};

const LIST_LIMIT = 16;

export const fetchTrendingGifs = (limit = LIST_LIMIT, signal?: AbortSignal) =>
  fetchList("/gifs/trending", { limit: String(limit) }, signal);

export const searchGifs = (query: string, limit = LIST_LIMIT, signal?: AbortSignal) =>
  fetchList(
    "/gifs/search",
    { q: query, limit: String(limit) },
    signal,
  );

/**
 * GifSnap `/stickers/*` is empty on v1; internal API supports type=sticker
 * (may still be sparse — we also search `… sticker` via gifs).
 */
export const fetchTrendingStickers = (limit = LIST_LIMIT, signal?: AbortSignal) =>
  fetchList("/gifs/search", { q: "sticker", limit: String(limit) }, signal);

export const searchStickers = (
  query: string,
  limit = LIST_LIMIT,
  signal?: AbortSignal,
) => {
  const trimmed = query.trim();
  const q = /sticker/i.test(trimmed) ? trimmed : `${trimmed} sticker`;
  return fetchList("/gifs/search", { q, limit: String(limit) }, signal);
};
