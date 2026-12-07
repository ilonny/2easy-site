"use client";

import {
  fetchTrendingGifs,
  fetchTrendingStickers,
  searchGifs,
  searchStickers,
  type TGifSnapItem,
} from "@/app/board/utils/gifsnapApi";
import {
  FC,
  FormEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import styles from "./boardHolst.module.css";

/** Holst reaction-stamp set (order matches their popover). */
export const BOARD_REACTIONS = [
  { emoji: "👍", label: "Нравится" },
  { emoji: "❤️", label: "Сердце" },
  { emoji: "⭐", label: "Звезда" },
  { emoji: "+1", label: "+1" },
  { emoji: "👎", label: "Не нравится" },
  { emoji: "❓", label: "Вопрос" },
  { emoji: "✅", label: "Галочка" },
  { emoji: "❌", label: "Крестик" },
] as const;

/** Holst emoji tab — static unicode pack. */
export const BOARD_EMOJI_STICKERS = [
  "😀",
  "😎",
  "🤩",
  "🥳",
  "😇",
  "🤯",
  "😴",
  "🫡",
  "🦊",
  "🐱",
  "🐶",
  "🦄",
  "🚀",
  "💡",
  "🎯",
  "📚",
  "✏️",
  "🧠",
  "🌟",
  "🌈",
  "☀️",
  "🌙",
  "☕",
  "🍕",
] as const;

type TMediaTab = "stickers" | "emoji" | "gifs";

type TCursorPoint = { x: number; y: number };

type TReactionsProps = {
  onPick: (emoji: string, fontSize: number | undefined, cursor: TCursorPoint) => void;
  onClose?: () => void;
};

export const BoardReactionsPanel: FC<TReactionsProps> = ({
  onPick,
  onClose,
}) => (
  <div className={styles.mediaPanel} role="menu" aria-label="Реакции">
    <div className={styles.reactionGridHolst}>
      {BOARD_REACTIONS.map((item) => (
        <button
          key={item.label}
          type="button"
          className={styles.reactionStamp}
          title={item.label}
          onClick={(event) => {
            onPick(item.emoji, item.emoji === "+1" ? 64 : 72, {
              x: event.clientX,
              y: event.clientY,
            });
            onClose?.();
          }}
        >
          {item.emoji}
        </button>
      ))}
    </div>
  </div>
);

type TStickersGifsProps = {
  onPickEmoji: (emoji: string, cursor: TCursorPoint) => void;
  onPickImage: (
    item: TGifSnapItem,
    tab: "stickers" | "gifs",
    cursor: TCursorPoint,
  ) => void;
  onClose?: () => void;
};

type TCache = Partial<Record<"stickers" | "gifs", TGifSnapItem[]>>;

export const BoardStickersGifsPanel: FC<TStickersGifsProps> = ({
  onPickEmoji,
  onPickImage,
  onClose,
}) => {
  const [tab, setTab] = useState<TMediaTab>("stickers");
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<TGifSnapItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const cacheRef = useRef<TCache>({});

  useEffect(() => {
    if (tab === "emoji") {
      setItems([]);
      setLoading(false);
      setError(null);
      return;
    }

    const trimmed = query.trim();
    const cacheKey = tab;
    // Instant paint from cache when opening trending (empty query).
    if (!trimmed && cacheRef.current[cacheKey]?.length) {
      setItems(cacheRef.current[cacheKey] || []);
      setLoading(false);
      setError(null);
    } else {
      setItems([]);
      setLoading(true);
      setError(null);
    }

    const controller = new AbortController();
    let cancelled = false;
    const delay = trimmed ? 220 : 0;
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const list =
            tab === "stickers"
              ? trimmed
                ? await searchStickers(trimmed, 16, controller.signal)
                : await fetchTrendingStickers(16, controller.signal)
              : trimmed
                ? await searchGifs(trimmed, 16, controller.signal)
                : await fetchTrendingGifs(16, controller.signal).catch(
                    async (err) => {
                      // Trending is flaky in some networks — fall back to a search.
                      if (controller.signal.aborted || cancelled) throw err;
                      return searchGifs("funny", 16, controller.signal);
                    },
                  );

          if (cancelled || controller.signal.aborted) return;
          if (!trimmed) {
            cacheRef.current[cacheKey] = list;
          }
          setItems(list);
          setError(null);
        } catch (err) {
          if (cancelled || controller.signal.aborted) return;
          setItems([]);
          setError("Не удалось загрузить. Попробуйте ещё раз.");
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      })();
    }, delay);

    return () => {
      cancelled = true;
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [tab, query]);

  const onSearch = (event: FormEvent) => {
    event.preventDefault();
    // Force refresh with current query (effect already tracks query; bump via trim noop).
    setQuery((value) => value.trim());
  };

  const showGrid = items.length > 0;
  const showStatus = !showGrid;

  return (
    <div
      className={styles.mediaPanelWide}
      role="dialog"
      aria-label="Стикеры и GIF"
      data-board-touch-scroll
    >
      <div className={styles.mediaTabs3}>
        <button
          type="button"
          className={`${styles.mediaTab} ${tab === "stickers" ? styles.mediaTabActive : ""}`}
          onClick={() => {
            setTab("stickers");
            setQuery("");
          }}
        >
          Стикеры
        </button>
        <button
          type="button"
          className={`${styles.mediaTab} ${tab === "emoji" ? styles.mediaTabActive : ""}`}
          onClick={() => {
            setTab("emoji");
            setQuery("");
          }}
        >
          Эмодзи
        </button>
        <button
          type="button"
          className={`${styles.mediaTab} ${tab === "gifs" ? styles.mediaTabActive : ""}`}
          onClick={() => {
            setTab("gifs");
            setQuery("");
          }}
        >
          GIF
        </button>
      </div>

      {tab === "emoji" ? (
        <div className={styles.reactionGrid}>
          {BOARD_EMOJI_STICKERS.map((emoji) => (
            <button
              key={emoji}
              type="button"
              className={styles.reactionBtn}
              title={emoji}
              onClick={(event) => {
                onPickEmoji(emoji, {
                  x: event.clientX,
                  y: event.clientY,
                });
                onClose?.();
              }}
            >
              {emoji}
            </button>
          ))}
        </div>
      ) : (
        <>
          <form
            className={styles.mediaSearch}
            onSubmit={onSearch}
            onPointerDown={(event) => event.stopPropagation()}
            onMouseDown={(event) => event.stopPropagation()}
          >
            <input
              type="text"
              className={styles.mediaSearchInput}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onPointerDown={(event) => {
                event.stopPropagation();
                event.currentTarget.focus({ preventScroll: true });
              }}
              onMouseDown={(event) => {
                event.stopPropagation();
                event.currentTarget.focus({ preventScroll: true });
              }}
              onKeyDown={(event) => event.stopPropagation()}
              onKeyUp={(event) => event.stopPropagation()}
              placeholder={
                tab === "stickers" ? "Поиск стикеров…" : "Поиск GIF…"
              }
              aria-label={tab === "stickers" ? "Поиск стикеров" : "Поиск GIF"}
              autoComplete="off"
              enterKeyHint="search"
            />
            <button
              type="submit"
              className={styles.mediaSearchBtn}
              onPointerDown={(event) => event.stopPropagation()}
            >
              Найти
            </button>
          </form>

          <div className={styles.mediaGrid}>
            {showStatus ? (
              <div className={styles.mediaStatus}>
                {loading
                  ? "Загрузка…"
                  : error
                    ? error
                    : "Ничего не найдено"}
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={styles.mediaThumb}
                  title={`${item.title} — перетащите на холст`}
                  onClick={(event) => {
                    onPickImage(item, tab, {
                      x: event.clientX,
                      y: event.clientY,
                    });
                    onClose?.();
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.previewUrl}
                    alt={item.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    draggable={false}
                    onError={(event) => {
                      // Do not fall back to the full insert GIF (often multi‑MB) —
                      // that was causing slow 502s in the search grid.
                      event.currentTarget.style.visibility = "hidden";
                    }}
                  />
                </button>
              ))
            )}
          </div>
          <div className={styles.mediaCredit}>
            Giphy / GifSnap · открытые источники
          </div>
        </>
      )}
    </div>
  );
};
