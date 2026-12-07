"use client";

import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { BOARD_BG_COLOR } from "@/app/board/utils/boardEditorDefaults";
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

type TProps = {
  api: ExcalidrawImperativeAPI | null;
  onLeaveBoard: () => void;
};

export const BoardMenu: FC<TProps> = ({ api, onLeaveBoard }) => {
  const [open, setOpen] = useState(false);
  const [submenu, setSubmenu] = useState<"grid" | "bg" | null>(null);
  const [gridOn, setGridOn] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!api) {
      return;
    }
    setGridOn(!!api.getAppState().gridModeEnabled);
    return api.onChange((_elements, appState) => {
      setGridOn(!!appState.gridModeEnabled);
    });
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
    if (!api) {
      return;
    }
    const next = !api.getAppState().gridModeEnabled;
    api.updateScene({ appState: { gridModeEnabled: next } });
    setGridOn(next);
  };

  const setBackground = (color: string) => {
    if (!api) {
      return;
    }
    api.updateScene({ appState: { viewBackgroundColor: color } });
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
                {BG_SWATCHES.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={styles.colorSwatch}
                    style={{
                      backgroundColor: color,
                      borderColor:
                        color === "#ffffff" || color === BOARD_BG_COLOR
                          ? "#d0d0d8"
                          : color,
                    }}
                    aria-label={color}
                    onClick={() => setBackground(color)}
                  />
                ))}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
};
