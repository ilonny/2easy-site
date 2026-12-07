"use client";

import { getBoardFlyoutHost } from "@/app/board/utils/boardChromePortal";
import {
  FC,
  ReactNode,
  RefObject,
  useLayoutEffect,
  useState,
} from "react";
import { createPortal } from "react-dom";
import styles from "./boardHolst.module.css";

type TProps = {
  anchorRef: RefObject<HTMLElement | null>;
  children: ReactNode;
  className?: string;
  /** Prefer aligning to the bottom of the anchor (reactions / more). */
  preferBottom?: boolean;
  role?: string;
  "aria-label"?: string;
};

type TPos = {
  top?: number;
  bottom?: number;
  left: number;
  maxHeight: number;
};

/**
 * Holst-like tool flyout portaled into the board chrome host (inside the
 * lesson Modal when present) so a scrollable left rail does not clip panels
 * and React Aria inert does not block search inputs.
 */
export const BoardChromeFlyout: FC<TProps> = ({
  anchorRef,
  children,
  className,
  preferBottom = false,
  role,
  "aria-label": ariaLabel,
}) => {
  const [pos, setPos] = useState<TPos | null>(null);
  const [host, setHost] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    setHost(getBoardFlyoutHost());
  }, []);

  useLayoutEffect(() => {
    const update = () => {
      const anchor = anchorRef.current;
      if (!anchor) {
        return;
      }
      const rect = anchor.getBoundingClientRect();
      const gap = 8;
      const left = Math.min(
        rect.right + gap,
        Math.max(8, window.innerWidth - 120),
      );
      const maxHeight = Math.max(120, window.innerHeight - 16);
      const spaceBelow = window.innerHeight - rect.top - 8;
      const alignBottom =
        preferBottom || spaceBelow < 240 || rect.top > window.innerHeight * 0.55;

      if (alignBottom) {
        setPos({
          bottom: Math.max(8, window.innerHeight - rect.bottom),
          left,
          maxHeight,
        });
      } else {
        setPos({
          top: Math.max(8, Math.min(rect.top, window.innerHeight - 128)),
          left,
          maxHeight,
        });
      }
    };

    update();
    window.addEventListener("resize", update);
    window.addEventListener("scroll", update, true);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("scroll", update, true);
    };
  }, [anchorRef, preferBottom]);

  if (!pos || !host) {
    return null;
  }

  return createPortal(
    <div
      className={className || styles.flyoutPortal}
      data-board-flyout-portal=""
      role={role}
      aria-label={ariaLabel}
      style={{
        position: "fixed",
        left: pos.left,
        top: pos.top,
        bottom: pos.bottom,
        maxHeight: pos.maxHeight,
        // Above Excalidraw UI / place-ghost so search inputs stay clickable.
        zIndex: 320,
      }}
    >
      {children}
    </div>,
    host,
  );
};
