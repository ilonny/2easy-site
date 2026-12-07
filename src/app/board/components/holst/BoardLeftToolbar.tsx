"use client";

import { insertFrameLayout } from "@/app/board/utils/boardFrameLayouts";
import { clientToSceneCoords } from "@/app/board/utils/boardExcalidrawCoords";
import {
  insertBoardEmojiStamp,
  insertBoardImageFromUrl,
} from "@/app/board/utils/boardMediaInsert";
import {
  insertBoardComment,
  insertStickyNote,
  STICKY_NOTE_COLORS,
  type TStickyNoteColor,
} from "@/app/board/utils/boardStickyNote";
import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type {
  ExcalidrawImperativeAPI,
  ToolType,
} from "@excalidraw/excalidraw/types";
import {
  BOARD_DEFAULT_STROKE_COLOR,
  BOARD_DEFAULT_STROKE_WIDTH,
} from "@/app/board/utils/boardEditorDefaults";
import { FC, useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { BoardExerciseIntroTip } from "./BoardExerciseIntroTip";
import { BoardChromeFlyout } from "./BoardChromeFlyout";
import {
  BoardReactionsPanel,
  BoardStickersGifsPanel,
} from "./BoardMediaPanel";
import {
  BoardPlaceGhost,
  type TBoardPlaceGhostPayload,
} from "./BoardPlaceGhost";
import {
  IconComment,
  IconConnector,
  IconDiamond,
  IconEllipse,
  IconEraser,
  IconExercise,
  IconHand,
  IconImage,
  IconLaser,
  IconLine,
  IconPen,
  IconPlus,
  IconReaction,
  IconRoundedRect,
  IconSection,
  IconSelect,
  IconShape,
  IconSticky,
  IconSticker,
  IconTemplates,
  IconText,
} from "./BoardToolIcons";
import { BoardToolTip } from "./BoardToolTip";
import styles from "./boardHolst.module.css";

type TProps = {
  api: ExcalidrawImperativeAPI | null;
  onComment?: () => void;
  onOpenExercise?: () => void;
  exercisePlaceActive?: boolean;
};

type TFlyout =
  | "templates"
  | "sticky"
  | "shapes"
  | "pen"
  | "stamp"
  | "reactions"
  | "more"
  | null;

type TPlacePayload = TBoardPlaceGhostPayload;

/** Excalidraw STROKE_WIDTH.thin / bold / extraBold */
const PEN_WIDTHS = [
  { value: 1, label: "Тонкое" },
  { value: 2, label: "Среднее" },
  { value: 4, label: "Толстое" },
] as const;

const PEN_COLORS = [
  "#1e1e1e",
  "#e03131",
  "#2f9e44",
  "#1971c2",
  "#f08c00",
  "#9c36b5",
  "#ffffff",
] as const;

const setTool = (
  api: ExcalidrawImperativeAPI,
  type: ToolType,
  extras?: { roundness?: "round" | "sharp" },
) => {
  if (extras?.roundness) {
    api.updateScene({
      appState: {
        currentItemRoundness: extras.roundness,
      },
    });
  }
  api.setActiveTool({ type });
};

const isChromeEvent = (event: Event) => {
  const path = typeof event.composedPath === "function" ? event.composedPath() : [];
  for (const node of path) {
    if (!(node instanceof Element)) continue;
    if (
      node.matches?.(
        "[data-board-flyout-portal], [data-board-place-banner], [class*='topBar'], [class*='topIsland'], [class*='leftRail']",
      ) ||
      node.closest?.(
        "[data-board-flyout-portal], [data-board-place-banner], [class*='topBar'], [class*='topIsland'], [class*='leftRail']",
      )
    ) {
      return true;
    }
  }
  const target = event.target;
  if (!(target instanceof Element)) return false;
  return Boolean(
    target.closest?.(
      "[data-board-flyout-portal], [data-board-place-banner], [class*='topBar'], [class*='topIsland'], [class*='leftRail']",
    ),
  );
};

export const BoardLeftToolbar: FC<TProps> = ({
  api,
  onComment,
  onOpenExercise,
  exercisePlaceActive = false,
}) => {
  const [activeTool, setActiveTool] = useState<string>("selection");
  const [flyout, setFlyout] = useState<TFlyout>(null);
  const [strokeWidth, setStrokeWidth] = useState(BOARD_DEFAULT_STROKE_WIDTH);
  const [strokeColor, setStrokeColor] = useState(BOARD_DEFAULT_STROKE_COLOR);
  const [placePayload, setPlacePayload] = useState<TPlacePayload | null>(null);
  const [placeCursor, setPlaceCursor] = useState<{ x: number; y: number } | null>(
    null,
  );
  const railRef = useRef<HTMLDivElement>(null);
  const templatesRef = useRef<HTMLButtonElement>(null);
  const stickyRef = useRef<HTMLButtonElement>(null);
  const shapesRef = useRef<HTMLButtonElement>(null);
  const penRef = useRef<HTMLButtonElement>(null);
  const stampRef = useRef<HTMLButtonElement>(null);
  const reactionsRef = useRef<HTMLButtonElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const exerciseRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!api) {
      return;
    }
    const appState = api.getAppState();
    setActiveTool(appState.activeTool.type);
    setStrokeWidth(
      Number(appState.currentItemStrokeWidth) || BOARD_DEFAULT_STROKE_WIDTH,
    );
    setStrokeColor(
      String(appState.currentItemStrokeColor || BOARD_DEFAULT_STROKE_COLOR),
    );
    return api.onChange((_elements, next) => {
      setActiveTool(next.activeTool.type);
      setStrokeWidth(
        Number(next.currentItemStrokeWidth) || BOARD_DEFAULT_STROKE_WIDTH,
      );
      setStrokeColor(
        String(next.currentItemStrokeColor || BOARD_DEFAULT_STROKE_COLOR),
      );
    });
  }, [api]);

  useEffect(() => {
    if (!flyout) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target) {
        return;
      }
      if (railRef.current?.contains(target)) {
        return;
      }
      if (isChromeEvent(event)) {
        return;
      }
      setFlyout(null);
    };
    window.addEventListener("pointerdown", onPointerDown);
    return () => window.removeEventListener("pointerdown", onPointerDown);
  }, [flyout]);

  const armPlace = useCallback(
    (
      payload: TPlacePayload,
      cursor?: { x: number; y: number } | null,
    ) => {
      if (!api) {
        return;
      }
      setFlyout(null);
      setPlacePayload(payload);
      setPlaceCursor(cursor ?? null);
      api.setActiveTool({ type: "selection" });
      setActiveTool("selection");
    },
    [api],
  );

  const clearPlace = useCallback(() => {
    setPlacePayload(null);
    setPlaceCursor(null);
  }, []);

  useEffect(() => {
    if (!placePayload || !api) {
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target) {
        return;
      }
      if (railRef.current?.contains(target)) {
        return;
      }
      // Never steal clicks from the sticker search field / flyouts.
      if (isChromeEvent(event)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const point = clientToSceneCoords(api, event.clientX, event.clientY);
      const payload = placePayload;
      clearPlace();
      if (payload.kind === "comment") {
        insertBoardComment(api, point);
      } else if (payload.kind === "sticky") {
        insertStickyNote(api, payload.color, point);
      } else if (payload.kind === "emoji") {
        insertBoardEmojiStamp(api, payload.emoji, payload.fontSize, point);
      } else if (payload.kind === "image") {
        void insertBoardImageFromUrl(api, payload.url, {
          maxSize: payload.maxSize,
          animated: payload.animated,
          at: point,
          naturalWidth: payload.naturalWidth,
          naturalHeight: payload.naturalHeight,
        }).catch((error) => {
          console.error(error);
          toast("Не удалось поставить стикер/GIF на доску", {
            type: "error",
          });
        });
      }
      setActiveTool("selection");
      api.setActiveTool({ type: "selection" });
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        clearPlace();
      }
    };
    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [api, placePayload, clearPlace]);

  const pickTool = useCallback(
    (type: ToolType, extras?: { roundness?: "round" | "sharp" }) => {
      if (!api) {
        return;
      }
      setFlyout(null);
      clearPlace();
      setTool(api, type, extras);
      setActiveTool(type);
    },
    [api, clearPlace],
  );

  const pickPen = useCallback(() => {
    if (!api) {
      return;
    }
    clearPlace();
    const appState = api.getAppState();
    const width =
      Number(appState.currentItemStrokeWidth) || BOARD_DEFAULT_STROKE_WIDTH;
    // Prefer a thin pen when opening the tool for the first time this session
    // if Excalidraw still has an extra-bold default from shapes.
    const nextWidth = width >= 4 ? BOARD_DEFAULT_STROKE_WIDTH : width;
    api.updateScene({
      appState: {
        currentItemStrokeWidth: nextWidth,
        currentItemStrokeColor:
          appState.currentItemStrokeColor || BOARD_DEFAULT_STROKE_COLOR,
      },
      captureUpdate: CaptureUpdateAction.NEVER,
    });
    setTool(api, "freedraw");
    setActiveTool("freedraw");
    setStrokeWidth(nextWidth);
    setFlyout((value) => (value === "pen" ? null : "pen"));
  }, [api, clearPlace]);

  const setPenWidth = useCallback(
    (value: number) => {
      if (!api) return;
      api.updateScene({
        appState: { currentItemStrokeWidth: value },
        captureUpdate: CaptureUpdateAction.NEVER,
      });
      setStrokeWidth(value);
      setTool(api, "freedraw");
      setActiveTool("freedraw");
    },
    [api],
  );

  const setPenColor = useCallback(
    (color: string) => {
      if (!api) return;
      api.updateScene({
        appState: { currentItemStrokeColor: color },
        captureUpdate: CaptureUpdateAction.NEVER,
      });
      setStrokeColor(color);
      setTool(api, "freedraw");
      setActiveTool("freedraw");
    },
    [api],
  );

  const startCommentPlace = useCallback(() => {
    setFlyout(null);
    if (onComment) {
      onComment();
      return;
    }
    if (!api) {
      return;
    }
    armPlace({ kind: "comment" });
  }, [api, armPlace, onComment]);

  const pickSticky = useCallback(
    (color: TStickyNoteColor, cursor?: { x: number; y: number }) => {
      armPlace({ kind: "sticky", color }, cursor);
    },
    [armPlace],
  );

  const pickLayout = useCallback(
    (columns: 1 | 2 | 3) => {
      if (!api) {
        return;
      }
      setFlyout(null);
      clearPlace();
      window.setTimeout(() => {
        insertFrameLayout(api, columns);
        setActiveTool("selection");
      }, 0);
    },
    [api, clearPlace],
  );

  const closeFlyout = useCallback(() => setFlyout(null), []);

  const placingSticky = placePayload?.kind === "sticky";
  const placingComment = placePayload?.kind === "comment";
  const placingStamp =
    placePayload?.kind === "emoji" || placePayload?.kind === "image";

  const disabled = !api;
  const shapeActive =
    activeTool === "rectangle" ||
    activeTool === "ellipse" ||
    activeTool === "diamond";
  const moreActive =
    activeTool === "arrow" ||
    activeTool === "line" ||
    activeTool === "eraser" ||
    activeTool === "laser" ||
    activeTool === "image";

  return (
    <div
      className={styles.leftRail}
      ref={railRef}
      role="toolbar"
      aria-label="Board tools"
      data-board-touch-scroll
    >
      {placePayload ? (
        <BoardPlaceGhost payload={placePayload} initialPos={placeCursor} />
      ) : null}
      <BoardToolTip content="Выбор · V">
        <button
          type="button"
          className={`${styles.railBtn} ${activeTool === "selection" && !flyout ? styles.railBtnActive : ""}`}
          aria-label="Выбор"
          disabled={disabled}
          onClick={() => pickTool("selection")}
        >
          <IconSelect />
        </button>
      </BoardToolTip>
      <BoardToolTip content="Рука — перемещение холста · H">
        <button
          type="button"
          className={`${styles.railBtn} ${activeTool === "hand" ? styles.railBtnActive : ""}`}
          aria-label="Рука"
          disabled={disabled}
          onClick={() => pickTool("hand")}
        >
          <IconHand />
        </button>
      </BoardToolTip>

      <span className={styles.railDivider} aria-hidden />

      <BoardToolTip
        content="Шаблоны и фреймы"
        isDisabled={flyout === "templates"}
      >
        <button
          ref={templatesRef}
          type="button"
          className={`${styles.railBtn} ${flyout === "templates" ? styles.railBtnActive : ""}`}
          aria-label="Шаблоны и фреймы"
          disabled={disabled}
          onClick={() =>
            setFlyout((value) => (value === "templates" ? null : "templates"))
          }
        >
          <IconTemplates />
        </button>
      </BoardToolTip>
      {flyout === "templates" ? (
        <BoardChromeFlyout
          anchorRef={templatesRef}
          className={styles.flyoutPortal}
          role="menu"
          aria-label="Шаблоны"
        >
          <div className={styles.flyout}>
            <button
              type="button"
              className={styles.flyoutItem}
              onClick={() => pickLayout(1)}
            >
              <IconSection /> Пустой фрейм
            </button>
            <button
              type="button"
              className={styles.flyoutItem}
              onClick={() => pickLayout(2)}
            >
              <IconTemplates /> 2 колонки
            </button>
            <button
              type="button"
              className={styles.flyoutItem}
              onClick={() => pickLayout(3)}
            >
              <IconTemplates /> 3 колонки
            </button>
          </div>
        </BoardChromeFlyout>
      ) : null}

      <BoardToolTip
        content={
          placingSticky
            ? "Перетащите на холст · Esc — отмена"
            : "Стикер"
        }
        isDisabled={flyout === "sticky"}
      >
        <button
          ref={stickyRef}
          type="button"
          className={`${styles.railBtn} ${flyout === "sticky" || placingSticky ? styles.railBtnActive : ""}`}
          aria-label="Стикер"
          aria-pressed={placingSticky}
          disabled={disabled}
          onClick={() => {
            if (placingSticky) {
              clearPlace();
              return;
            }
            setFlyout((value) => (value === "sticky" ? null : "sticky"));
          }}
        >
          <IconSticky />
        </button>
      </BoardToolTip>
      {flyout === "sticky" ? (
        <BoardChromeFlyout
          anchorRef={stickyRef}
          className={styles.flyoutPortal}
          role="listbox"
          aria-label="Цвет стикера"
        >
          <div className={styles.flyout}>
            <div className={styles.colorGrid}>
              {STICKY_NOTE_COLORS.map((color) => (
                <button
                  key={color.background}
                  type="button"
                  className={styles.colorSwatch}
                  style={{
                    backgroundColor: color.background,
                    borderColor: color.stroke,
                  }}
                  aria-label={`Стикер ${color.background}`}
                  title="Перетащите на холст"
                  onClick={(event) =>
                    pickSticky(color, {
                      x: event.clientX,
                      y: event.clientY,
                    })
                  }
                />
              ))}
            </div>
          </div>
        </BoardChromeFlyout>
      ) : null}

      <BoardToolTip content="Текст · T">
        <button
          type="button"
          className={`${styles.railBtn} ${activeTool === "text" ? styles.railBtnActive : ""}`}
          aria-label="Текст"
          disabled={disabled}
          onClick={() => pickTool("text")}
        >
          <IconText />
        </button>
      </BoardToolTip>

      <BoardToolTip content="Фигуры" isDisabled={flyout === "shapes"}>
        <button
          ref={shapesRef}
          type="button"
          className={`${styles.railBtn} ${shapeActive || flyout === "shapes" ? styles.railBtnActive : ""}`}
          aria-label="Фигуры"
          disabled={disabled}
          onClick={() =>
            setFlyout((value) => (value === "shapes" ? null : "shapes"))
          }
        >
          <IconShape />
        </button>
      </BoardToolTip>
      {flyout === "shapes" ? (
        <BoardChromeFlyout
          anchorRef={shapesRef}
          className={styles.flyoutPortal}
          role="menu"
          aria-label="Фигуры"
        >
          <div className={styles.shapesFlyout}>
            <div className={styles.shapesGrid}>
              <BoardToolTip content="Прямоугольник">
                <button
                  type="button"
                  className={`${styles.shapesCell} ${activeTool === "rectangle" ? styles.shapesCellActive : ""}`}
                  aria-label="Прямоугольник"
                  onClick={() => pickTool("rectangle", { roundness: "sharp" })}
                >
                  <IconShape />
                </button>
              </BoardToolTip>
              <BoardToolTip content="Скруглённый прямоугольник">
                <button
                  type="button"
                  className={styles.shapesCell}
                  aria-label="Скруглённый прямоугольник"
                  onClick={() => pickTool("rectangle", { roundness: "round" })}
                >
                  <IconRoundedRect />
                </button>
              </BoardToolTip>
              <BoardToolTip content="Эллипс">
                <button
                  type="button"
                  className={`${styles.shapesCell} ${activeTool === "ellipse" ? styles.shapesCellActive : ""}`}
                  aria-label="Эллипс"
                  onClick={() => pickTool("ellipse")}
                >
                  <IconEllipse />
                </button>
              </BoardToolTip>
              <BoardToolTip content="Ромб">
                <button
                  type="button"
                  className={`${styles.shapesCell} ${activeTool === "diamond" ? styles.shapesCellActive : ""}`}
                  aria-label="Ромб"
                  onClick={() => pickTool("diamond")}
                >
                  <IconDiamond />
                </button>
              </BoardToolTip>
              <BoardToolTip content="Стрелка">
                <button
                  type="button"
                  className={`${styles.shapesCell} ${activeTool === "arrow" ? styles.shapesCellActive : ""}`}
                  aria-label="Стрелка"
                  onClick={() => pickTool("arrow")}
                >
                  <IconConnector />
                </button>
              </BoardToolTip>
              <BoardToolTip content="Линия">
                <button
                  type="button"
                  className={`${styles.shapesCell} ${activeTool === "line" ? styles.shapesCellActive : ""}`}
                  aria-label="Линия"
                  onClick={() => pickTool("line")}
                >
                  <IconLine />
                </button>
              </BoardToolTip>
            </div>
          </div>
        </BoardChromeFlyout>
      ) : null}

      <BoardToolTip content="Перо · P" isDisabled={flyout === "pen"}>
        <button
          ref={penRef}
          type="button"
          className={`${styles.railBtn} ${activeTool === "freedraw" || flyout === "pen" ? styles.railBtnActive : ""}`}
          aria-label="Перо"
          aria-expanded={flyout === "pen"}
          disabled={disabled}
          onClick={pickPen}
        >
          <IconPen />
        </button>
      </BoardToolTip>
      {flyout === "pen" ? (
        <BoardChromeFlyout
          anchorRef={penRef}
          className={styles.flyoutPortal}
          role="menu"
          aria-label="Перо"
        >
          <div className={styles.flyout}>
            <div className={styles.flyoutLabel}>Толщина</div>
            <div className={styles.penWidthRow}>
              {PEN_WIDTHS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className={`${styles.penWidthBtn} ${strokeWidth === item.value ? styles.penWidthBtnActive : ""}`}
                  aria-label={item.label}
                  aria-pressed={strokeWidth === item.value}
                  title={item.label}
                  onClick={() => setPenWidth(item.value)}
                >
                  <span
                    className={styles.penWidthPreview}
                    style={{ height: Math.max(2, item.value) }}
                  />
                </button>
              ))}
            </div>
            <div className={styles.flyoutLabel}>Цвет</div>
            <div className={styles.colorGrid}>
              {PEN_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className={styles.colorSwatch}
                  style={{
                    backgroundColor: color,
                    outline:
                      strokeColor.toLowerCase() === color
                        ? "2px solid #3f28c6"
                        : undefined,
                    outlineOffset: 1,
                    borderColor:
                      color === "#ffffff" || color === "#1e1e1e"
                        ? "#d0d0d8"
                        : color,
                  }}
                  aria-label={`Цвет ${color}`}
                  aria-pressed={strokeColor.toLowerCase() === color}
                  onClick={() => setPenColor(color)}
                />
              ))}
            </div>
          </div>
        </BoardChromeFlyout>
      ) : null}

      <BoardToolTip content="Секция — нарисовать фрейм">
        <button
          type="button"
          className={`${styles.railBtn} ${activeTool === "frame" ? styles.railBtnActive : ""}`}
          aria-label="Секция"
          disabled={disabled}
          onClick={() => pickTool("frame")}
        >
          <IconSection />
        </button>
      </BoardToolTip>

      <BoardToolTip
        content={
          placingComment
            ? "Перетащите на холст · Esc — отмена"
            : "Комментарий"
        }
      >
        <button
          type="button"
          className={`${styles.railBtn} ${placingComment ? styles.railBtnActive : ""}`}
          aria-label="Комментарий"
          aria-pressed={placingComment}
          disabled={disabled}
          onPointerDown={(event) => {
            // Ensure the button owns the gesture (SVG icons no longer steal hits).
            event.stopPropagation();
          }}
          onClick={(event) => {
            event.preventDefault();
            event.stopPropagation();
            if (placingComment) {
              clearPlace();
              return;
            }
            startCommentPlace();
          }}
        >
          <IconComment />
        </button>
      </BoardToolTip>

      <BoardToolTip
        content={
          exercisePlaceActive
            ? "Перетащите интерактивное задание на холст · Esc — отмена"
            : "Интерактивное задание"
        }
      >
        <button
          ref={exerciseRef}
          type="button"
          className={`${styles.railBtn} ${exercisePlaceActive ? styles.railBtnActive : ""}`}
          aria-label="Интерактивное задание"
          aria-pressed={exercisePlaceActive}
          disabled={disabled || !onOpenExercise}
          onClick={() => {
            setFlyout(null);
            clearPlace();
            onOpenExercise?.();
          }}
        >
          <IconExercise />
        </button>
      </BoardToolTip>
      <BoardExerciseIntroTip
        anchorRef={exerciseRef}
        enabled={Boolean(onOpenExercise) && !disabled}
      />

      <BoardToolTip
        content={
          placingStamp
            ? "Перетащите на холст · Esc — отмена"
            : "Стикеры, эмодзи и GIF"
        }
        isDisabled={flyout === "stamp"}
      >
        <button
          ref={stampRef}
          type="button"
          className={`${styles.railBtn} ${flyout === "stamp" || placingStamp ? styles.railBtnActive : ""}`}
          aria-label="Стикеры, эмодзи и GIF"
          aria-pressed={placingStamp}
          disabled={disabled}
          onClick={() => {
            // Drop any armed sticker/GIF so the search field stays clickable.
            clearPlace();
            setFlyout((value) => (value === "stamp" ? null : "stamp"));
          }}
        >
          <IconSticker />
        </button>
      </BoardToolTip>
      {flyout === "stamp" && api ? (
        <BoardChromeFlyout
          anchorRef={stampRef}
          className={styles.flyoutPortal}
          preferBottom
          aria-label="Стикеры и GIF"
        >
          <BoardStickersGifsPanel
            onPickEmoji={(emoji, cursor) =>
              armPlace({ kind: "emoji", emoji, fontSize: 96 }, cursor)
            }
            onPickImage={(item, tab, cursor) =>
              armPlace(
                {
                  kind: "image",
                  url: item.url,
                  previewUrl: item.previewUrl,
                  maxSize: tab === "stickers" ? 200 : 260,
                  animated: true,
                  naturalWidth: item.width,
                  naturalHeight: item.height,
                },
                cursor,
              )
            }
            onClose={closeFlyout}
          />
        </BoardChromeFlyout>
      ) : null}

      <BoardToolTip content="Реакции" isDisabled={flyout === "reactions"}>
        <button
          ref={reactionsRef}
          type="button"
          className={`${styles.railBtn} ${flyout === "reactions" ? styles.railBtnActive : ""}`}
          aria-label="Реакции"
          disabled={disabled}
          onClick={() =>
            setFlyout((value) => (value === "reactions" ? null : "reactions"))
          }
        >
          <IconReaction />
        </button>
      </BoardToolTip>
      {flyout === "reactions" && api ? (
        <BoardChromeFlyout
          anchorRef={reactionsRef}
          className={styles.flyoutPortal}
          preferBottom
          role="menu"
          aria-label="Реакции"
        >
          <BoardReactionsPanel
            onPick={(emoji, fontSize, cursor) =>
              armPlace({ kind: "emoji", emoji, fontSize }, cursor)
            }
            onClose={closeFlyout}
          />
        </BoardChromeFlyout>
      ) : null}

      <BoardToolTip
        content="Ещё инструменты"
        isDisabled={flyout === "more"}
      >
        <button
          ref={moreRef}
          type="button"
          className={`${styles.railBtn} ${moreActive || flyout === "more" ? styles.railBtnActive : ""}`}
          aria-label="Ещё инструменты"
          disabled={disabled}
          onClick={() =>
            setFlyout((value) => (value === "more" ? null : "more"))
          }
        >
          <IconPlus />
        </button>
      </BoardToolTip>
      {flyout === "more" ? (
        <BoardChromeFlyout
          anchorRef={moreRef}
          className={styles.flyoutPortal}
          preferBottom
          role="menu"
          aria-label="Ещё"
        >
          <div className={styles.moreFlyout}>
            <BoardToolTip content="Изображение">
              <button
                type="button"
                className={`${styles.shapesCell} ${activeTool === "image" ? styles.shapesCellActive : ""}`}
                aria-label="Изображение"
                onClick={() => pickTool("image")}
              >
                <IconImage />
              </button>
            </BoardToolTip>
            <BoardToolTip content="Ластик · E">
              <button
                type="button"
                className={`${styles.shapesCell} ${activeTool === "eraser" ? styles.shapesCellActive : ""}`}
                aria-label="Ластик"
                onClick={() => pickTool("eraser")}
              >
                <IconEraser />
              </button>
            </BoardToolTip>
            <BoardToolTip content="Лазерная указка">
              <button
                type="button"
                className={`${styles.shapesCell} ${activeTool === "laser" ? styles.shapesCellActive : ""}`}
                aria-label="Лазер"
                onClick={() => pickTool("laser")}
              >
                <IconLaser />
              </button>
            </BoardToolTip>
            <BoardToolTip content="Стрелка">
              <button
                type="button"
                className={`${styles.shapesCell} ${activeTool === "arrow" ? styles.shapesCellActive : ""}`}
                aria-label="Стрелка"
                onClick={() => pickTool("arrow")}
              >
                <IconConnector />
              </button>
            </BoardToolTip>
          </div>
        </BoardChromeFlyout>
      ) : null}
    </div>
  );
};
