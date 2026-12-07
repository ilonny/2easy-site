"use client";

import { getBoardFlyoutHost } from "@/app/board/utils/boardChromePortal";
import { readFromLocalStorage, writeToLocalStorage } from "@/auth/utils";
import {
  FC,
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import styles from "./boardHolst.module.css";

/** One-time coachmark for teachers on first board visit. */
export const BOARD_EXERCISE_INTRO_KEY = "boardExerciseIntroDismissed";

const TIP_TEXT =
  "Теперь на доску можно добавлять интерактивные задания с любого урока, или создать его с нуля на доске";

type TProps = {
  /** Anchor = Interactive exercise rail button. */
  anchorRef: RefObject<HTMLElement | null>;
  /** When false (student / no exercise tool), never show. */
  enabled: boolean;
};

type TPos = { top: number; left: number };

export const BoardExerciseIntroTip: FC<TProps> = ({ anchorRef, enabled }) => {
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState<TPos | null>(null);

  useEffect(() => {
    if (!enabled) {
      setVisible(false);
      return;
    }
    if (readFromLocalStorage(BOARD_EXERCISE_INTRO_KEY) === "1") {
      setVisible(false);
      return;
    }
    // Let the rail finish layout before measuring.
    const timer = window.setTimeout(() => setVisible(true), 600);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  const dismiss = useCallback(() => {
    writeToLocalStorage(BOARD_EXERCISE_INTRO_KEY, "1");
    setVisible(false);
  }, []);

  const updatePos = useCallback(() => {
    const el = anchorRef.current;
    if (!el) {
      setPos(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    setPos({
      top: rect.top + rect.height / 2,
      left: rect.right + 14,
    });
  }, [anchorRef]);

  useLayoutEffect(() => {
    if (!visible) return;
    updatePos();
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    const interval = window.setInterval(updatePos, 500);
    return () => {
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
      window.clearInterval(interval);
    };
  }, [updatePos, visible]);

  useEffect(() => {
    const el = anchorRef.current;
    if (!el) return;
    if (visible) {
      el.classList.add(styles.railBtnIntroHighlight);
    } else {
      el.classList.remove(styles.railBtnIntroHighlight);
    }
    return () => {
      el.classList.remove(styles.railBtnIntroHighlight);
    };
  }, [anchorRef, visible]);

  // Dismiss when teacher opens the exercise picker via the highlighted button.
  useEffect(() => {
    const el = anchorRef.current;
    if (!el || !visible) return;
    const onClick = () => dismiss();
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, [anchorRef, dismiss, visible]);

  if (!visible || !pos || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className={styles.exerciseIntroTip}
      style={{ top: pos.top, left: pos.left }}
      role="status"
    >
      <button
        type="button"
        className={styles.exerciseIntroClose}
        aria-label="Закрыть подсказку"
        onClick={dismiss}
      >
        ×
      </button>
      <p className={styles.exerciseIntroText}>{TIP_TEXT}</p>
      <button
        type="button"
        className={styles.exerciseIntroOk}
        onClick={dismiss}
      >
        Понятно
      </button>
    </div>,
    getBoardFlyoutHost(),
  );
};
