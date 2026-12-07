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
  animated_preview?: { url?: string };
  width?: number;
  height?: number;
};

/** Same-origin proxy — GifSnap CDN often fails to load directly in the browser. */
export const boardMediaProxyUrl = (url: string) =>
  `/api/board-media?url=${encodeURIComponent(url)}`;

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
  // Last resort: even unreliable hosts, so the item is still selectable.
  for (const value of candidates) {
    const url = String(value || "").trim();
    if (url) return url;
  }
  return "";
};

/** Prefer one canonical Giphy URL so every user hits the same shared cache key. */
const preferBrowserFriendlyUrl = (
  raw: TGifSnapRaw,
  fallback: string,
): string => {
  const id = String(raw.id || "");
  const giphyId = giphyIdFromGifSnapId(id);
  const giphyWebp = giphyId
    ? `https://media2.giphy.com/media/${giphyId}/giphy.webp`
    : "";

  // Strip tracking query from animated_preview so it matches server normalize.
  let animated = String(raw.animated_preview?.url || "").trim();
  if (animated && giphyId) {
    animated = giphyWebp;
  }

  return firstReliable(
    giphyWebp,
    animated,
    raw.preview_url,
    raw.thumbnail_url,
    raw.preview,
    fallback,
    raw.url,
  );
};

const mapItem = (raw: TGifSnapRaw): TGifSnapItem | null => {
  const remoteUrl = String(raw.url || "").trim();
  if (!remoteUrl && !raw.id) return null;
  const previewRemote = preferBrowserFriendlyUrl(
    raw,
    String(raw.preview_url || raw.thumbnail_url || raw.preview || remoteUrl),
  );
  const insertRemote = preferBrowserFriendlyUrl(raw, remoteUrl || previewRemote);
  if (!insertRemote) return null;
  return {
    id: String(raw.id ?? insertRemote),
    title: String(raw.title || "GIF"),
    url: boardMediaProxyUrl(insertRemote),
    previewUrl: boardMediaProxyUrl(previewRemote || insertRemote),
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

  const response = await fetch(url.toString(), { signal, cache: "no-store" });
  if (!response.ok) {
    throw new Error(`GifSnap ${response.status}`);
  }
  const data = (await response.json()) as { data?: TGifSnapRaw[] } | TGifSnapRaw[];
  const list = Array.isArray(data) ? data : data.data || [];
  return list.map(mapItem).filter((item): item is TGifSnapItem => Boolean(item));
};

export const fetchTrendingGifs = (limit = 24, signal?: AbortSignal) =>
  fetchList("/gifs/trending", { limit: String(limit) }, signal);

export const searchGifs = (query: string, limit = 24, signal?: AbortSignal) =>
  fetchList(
    "/gifs/search",
    { q: query, limit: String(limit) },
    signal,
  );

/**
 * GifSnap `/stickers/*` currently returns empty lists.
 * Sticker packs are still available via GIF search (`… sticker`).
 */
export const fetchTrendingStickers = (limit = 24, signal?: AbortSignal) =>
  fetchList("/gifs/search", { q: "sticker", limit: String(limit) }, signal);

export const searchStickers = (
  query: string,
  limit = 24,
  signal?: AbortSignal,
) => {
  const trimmed = query.trim();
  const q = /sticker/i.test(trimmed) ? trimmed : `${trimmed} sticker`;
  return fetchList("/gifs/search", { q, limit: String(limit) }, signal);
};
