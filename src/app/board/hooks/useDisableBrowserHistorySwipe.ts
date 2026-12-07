"use client";

import { useEffect } from "react";

const BOARD_VIEWPORT =
  "width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover";

/**
 * Holst-like touch + trackpad hygiene while the board editor is mounted:
 * - block browser back/forward swipe (overscroll)
 * - lock pinch-zoom so it doesn't fight the board zoom (like Holst viewport)
 * - mark the document for CSS touch-action: none on the canvas chrome
 */
export const useDisableBrowserHistorySwipe = () => {
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.boardEditorOpen = "1";

    let meta = document.querySelector('meta[name="viewport"]');
    const created = !meta;
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "viewport");
      document.head.appendChild(meta);
    }
    const previousViewport = meta.getAttribute("content") || "";
    meta.setAttribute("content", BOARD_VIEWPORT);

    return () => {
      delete root.dataset.boardEditorOpen;
      if (created) {
        meta?.remove();
      } else if (meta) {
        meta.setAttribute("content", previousViewport);
      }
    };
  }, []);
};
