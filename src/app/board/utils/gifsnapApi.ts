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

const giphyIdFromAnyId = (id: string) => {
  const snap = /^giphy_(.+)$/i.exec(id);
  if (snap?.[1]) return snap[1];
  // Bare Giphy ids from Giphy API mapping
  if (/^[a-zA-Z0-9]+$/.test(id) && id.length >= 6 && id.length <= 20) {
    return id;
  }
  return null;
};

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

const looksStaticThumb = (raw: string) => {
  const lower = raw.toLowerCase();
  return lower.includes("/thumbnails/") || lower.includes("/thumbnail/");
};

const pickInsertUrl = (raw: TGifSnapRaw) => {
  const id = String(raw.id || "");
  const giphyId = giphyIdFromAnyId(id);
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
    // Prefer CDN originals from payload when already giphy/r2.
    /\.giphy\.com\//i.test(primary) ? primary : "",
    giphyGif,
    giphyWebp,
    looksStaticThumb(animated) ? "" : animated,
    looksStaticThumb(primary) ? "" : primary,
    looksStaticThumb(source) ? "" : source,
    primary,
  );
};

const pickPreviewUrl = (raw: TGifSnapRaw, insertUrl: string) => {
  const id = String(raw.id || "");
  const giphyId = giphyIdFromAnyId(id);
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

const fetchListOnce = async (
  path: "/gifs/trending" | "/gifs/search" | "/stickers/trending" | "/stickers/search",
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<TGifSnapItem[]> => {
  const url = new URL("/api/board-gifsnap", window.location.origin);
  url.searchParams.set("path", path);
  Object.entries(params).forEach(([key, value]) => {
    url.searchParams.set(key, value);
  });

  const response = await fetch(url.toString(), { signal, cache: "no-store" });
  if (!response.ok) {
    throw new Error(`GIF provider ${response.status}`);
  }
  const data = (await response.json()) as { data?: TGifSnapRaw[] } | TGifSnapRaw[];
  const list = Array.isArray(data) ? data : data.data || [];
  return list.map(mapItem).filter((item): item is TGifSnapItem => Boolean(item));
};

const fetchList = async (
  path: "/gifs/trending" | "/gifs/search" | "/stickers/trending" | "/stickers/search",
  params: Record<string, string>,
  signal?: AbortSignal,
): Promise<TGifSnapItem[]> => {
  try {
    const first = await fetchListOnce(path, params, signal);
    if (first.length) return first;
  } catch (error) {
    if (signal?.aborted) throw error;
  }
  // One retry — covers Next cold compile / transient GifSnap blips.
  const second = await fetchListOnce(path, params, signal);
  if (!second.length) {
    throw new Error("GIF provider empty");
  }
  return second;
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

/** Stickers via gifs search — dedicated sticker feeds are empty on GifSnap. */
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
