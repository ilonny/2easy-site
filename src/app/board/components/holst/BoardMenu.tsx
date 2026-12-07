"use client";

import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  BOARD_BG_COLOR,
  BOARD_CANVAS_BG_COLOR,
} from "@/app/board/utils/boardEditorDefaults";
import { FC, useEffect, useRef, useState } from "react";
import { IconMenu } from "./BoardToolIcons";
import { BoardToolTip } from "./BoardToolTip";
import styles from "./boardHolst.module.css";

const BG_SWATCHES = [
  "#f2f2f4",
  "#ffffff",
  "#f8f1e7",
  "#e8f5e9",
  "#e3f2fd",
  "#f3e5f5",
  "#1f1f29",
] as const;

const setBoardWrapBg = (color: string) => {
  const wrap = document.querySelector(
    "[data-board-editor-wrap]",
  ) as HTMLElement | null;
  if (wrap) {
    wrap.style.backgroundColor = color;
  }
};

const normalizeCssColor = (value: string) =>
  value.replace(/\s+/g, "").toLowerCase();

type TProps = {
  api: ExcalidrawImperativeAPI | null;
  onLeaveBoard: () => void;
};

export const BoardMenu: FC<TProps> = ({ api, onLeaveBoard }) => {
  const [open, setOpen] = useState(false);
  const [submenu, setSubmenu] = useState<"grid" | "bg" | null>(null);
  const [gridOn, setGridOn] = useState(true);
  const [boardBg, setBoardBg] = useState(BOARD_BG_COLOR);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wrap = document.querySelector(
      "[data-board-editor-wrap]",
    ) as HTMLElement | null;
    if (!wrap) return;
    if (wrap.dataset.boardGrid == null) {
      wrap.dataset.boardGrid = "1";
    }
    setGridOn(wrap.dataset.boardGrid !== "0");
  }, [api]);

  useEffect(() => {
    if (!open) {
      setSubmenu(null);
      return;
    }
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const toggleGrid = () => {
    const wrap = document.querySelector(
      "[data-board-editor-wrap]",
    ) as HTMLElement | null;
    if (!wrap) return;
    const next = wrap.dataset.boardGrid === "0";
    wrap.dataset.boardGrid = next ? "1" : "0";
    setGridOn(next);
    // Keep Excalidraw's native grid off — BoardGridLayer owns the visuals.
    if (api) {
      api.updateScene({
        appState: { gridModeEnabled: false },
        captureUpdate: CaptureUpdateAction.NEVER,
      });
    }
  };

  const setBackground = (color: string) => {
    if (!api) {
      return;
    }
    // Visible color on the wrap; Excalidraw canvas stays transparent so ink
    // can paint above HTML exercise widgets.
    setBoardWrapBg(color);
    setBoardBg(color);
    api.updateScene({
      appState: { viewBackgroundColor: BOARD_CANVAS_BG_COLOR },
      captureUpdate: CaptureUpdateAction.NEVER,
    });
    setOpen(false);
  };

  return (
    <div className={styles.menuWrap} ref={rootRef}>
      <BoardToolTip
        content="Меню доски"
        placement="bottom"
        isDisabled={open}
      >
        <button
          type="button"
          className={`${styles.iconBtn} ${open ? styles.iconBtnActive : ""}`}
          aria-label="Меню доски"
          aria-expanded={open}
          aria-haspopup="menu"
          onClick={() => setOpen((value) => !value)}
        >
          <IconMenu />
        </button>
      </BoardToolTip>

      {open ? (
        <div className={styles.menuPanel} role="menu">
          <button
            type="button"
            className={styles.menuItem}
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onLeaveBoard();
            }}
          >
            <span className={styles.menuItemIcon} aria-hidden>
              ←
            </span>
            Назад к доскам
          </button>

          <div className={styles.menuDivider} />

          <button
            type="button"
            className={styles.menuItem}
            role="menuitem"
            disabled={!api}
            onClick={() => setSubmenu((value) => (value === "grid" ? null : "grid"))}
          >
            <span className={styles.menuItemIcon} aria-hidden>
              #
            </span>
            Сетка
            <span className={styles.menuItemMeta}>
              {gridOn ? "Вкл" : "Выкл"}
            </span>
          </button>
          {submenu === "grid" ? (
            <div className={styles.menuSubpanel}>
              <button
                type="button"
                className={styles.menuItem}
                onClick={() => {
                  if (!gridOn) {
                    toggleGrid();
                  }
                  setOpen(false);
                }}
              >
                Показать сетку
              </button>
              <button
                type="button"
                className={styles.menuItem}
                onClick={() => {
                  if (gridOn) {
                    toggleGrid();
                  }
                  setOpen(false);
                }}
              >
                Скрыть сетку
              </button>
            </div>
          ) : null}

          <button
            type="button"
            className={styles.menuItem}
            role="menuitem"
            disabled={!api}
            onClick={() => setSubmenu((value) => (value === "bg" ? null : "bg"))}
          >
            <span className={styles.menuItemIcon} aria-hidden>
              ◐
            </span>
            Цвет фона
          </button>
          {submenu === "bg" ? (
            <div className={styles.menuSubpanel}>
              <div className={styles.colorGrid}>
                {BG_SWATCHES.map((color) => {
                  const selected =
                    normalizeCssColor(boardBg) === normalizeCssColor(color);
                  return (
                    <button
                      key={color}
                      type="button"
                      className={styles.colorSwatch}
                      style={{
                        backgroundColor: color,
                        outline: selected ? "2px solid #3f28c6" : undefined,
                        outlineOffset: selected ? 1 : undefined,
                        borderColor:
                          color === "#ffffff" || color === BOARD_BG_COLOR
                            ? "#d0d0d8"
                            : color,
                      }}
                      aria-label={color}
                      aria-pressed={selected}
                      onClick={() => setBackground(color)}
                    />
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
