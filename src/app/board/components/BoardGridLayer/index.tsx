"use client";

import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  BOARD_DEFAULT_GRID_SIZE,
  BOARD_DEFAULT_GRID_STEP,
} from "@/app/board/utils/boardEditorDefaults";
import { FC, RefObject, useEffect, useRef } from "react";
import styles from "./styles.module.css";

type TProps = {
  api: ExcalidrawImperativeAPI | null;
  containerRef: RefObject<HTMLDivElement | null>;
};

const GRID_BOLD = "#dddddd";
const GRID_REGULAR = "#e5e5e5";

/**
 * Grid lives on the editor wrap, behind the whole Excalidraw tree.
 * Exercise cards (under the canvases, opaque white) cover it; pen ink on the
 * canvases still paints above the cards.
 */
export const BoardGridLayer: FC<TProps> = ({ api, containerRef }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!api || !containerRef.current) {
      return;
    }

    let cancelled = false;
    const wrap = containerRef.current;

    const paint = () => {
      if (cancelled) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const visible = wrap.dataset.boardGrid !== "0";
      canvas.style.visibility = visible ? "visible" : "hidden";
      if (!visible) return;

      const appState = api.getAppState();
      const zoom = appState.zoom?.value || 1;
      const gridSize = Number(appState.gridSize) || BOARD_DEFAULT_GRID_SIZE;
      const gridStep = Number(appState.gridStep) || BOARD_DEFAULT_GRID_STEP;
      const scrollX = appState.scrollX || 0;
      const scrollY = appState.scrollY || 0;
      const cssWidth = Math.max(1, Math.floor(appState.width || wrap.clientWidth));
      const cssHeight = Math.max(
        1,
        Math.floor(appState.height || wrap.clientHeight),
      );
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (
        canvas.width !== Math.floor(cssWidth * dpr) ||
        canvas.height !== Math.floor(cssHeight * dpr)
      ) {
        canvas.width = Math.floor(cssWidth * dpr);
        canvas.height = Math.floor(cssHeight * dpr);
        canvas.style.width = `${cssWidth}px`;
        canvas.style.height = `${cssHeight}px`;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);
      ctx.save();
      ctx.scale(zoom, zoom);

      const width = cssWidth / zoom;
      const height = cssHeight / zoom;
      const offsetX = (scrollX % gridSize) - gridSize;
      const offsetY = (scrollY % gridSize) - gridSize;
      const actualGridSize = gridSize * zoom;
      const spaceWidth = 1 / zoom;

      if (zoom === 1) {
        ctx.translate(offsetX % 1 ? 0 : 0.5, offsetY % 1 ? 0 : 0.5);
      }

      for (let x = offsetX; x < offsetX + width + gridSize * 2; x += gridSize) {
        const isBold =
          gridStep > 1 &&
          Math.round(x - scrollX) % (gridStep * gridSize) === 0;
        if (!isBold && actualGridSize < 10) continue;
        const lineWidth = Math.min(1 / zoom, isBold ? 4 : 1);
        ctx.lineWidth = lineWidth;
        ctx.setLineDash(
          isBold ? [] : [lineWidth * 3, spaceWidth + (lineWidth + spaceWidth)],
        );
        ctx.strokeStyle = isBold ? GRID_BOLD : GRID_REGULAR;
        ctx.beginPath();
        ctx.moveTo(x, offsetY - gridSize);
        ctx.lineTo(x, Math.ceil(offsetY + height + gridSize * 2));
        ctx.stroke();
      }

      for (let y = offsetY; y < offsetY + height + gridSize * 2; y += gridSize) {
        const isBold =
          gridStep > 1 &&
          Math.round(y - scrollY) % (gridStep * gridSize) === 0;
        if (!isBold && actualGridSize < 10) continue;
        const lineWidth = Math.min(1 / zoom, isBold ? 4 : 1);
        ctx.lineWidth = lineWidth;
        ctx.setLineDash(
          isBold ? [] : [lineWidth * 3, spaceWidth + (lineWidth + spaceWidth)],
        );
        ctx.strokeStyle = isBold ? GRID_BOLD : GRID_REGULAR;
        ctx.beginPath();
        ctx.moveTo(offsetX - gridSize, y);
        ctx.lineTo(Math.ceil(offsetX + width + gridSize * 2), y);
        ctx.stroke();
      }

      ctx.restore();
    };

    const schedule = () => {
      if (rafRef.current) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        paint();
      });
    };

    if (wrap.dataset.boardGrid == null) {
      wrap.dataset.boardGrid = "1";
    }

    api.updateScene({
      appState: { gridModeEnabled: false },
      captureUpdate: CaptureUpdateAction.NEVER,
    });

    paint();
    const unsubscribe = api.onChange((_elements, appState) => {
      if (appState.gridModeEnabled) {
        api.updateScene({
          appState: { gridModeEnabled: false },
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      }
      schedule();
    });
    window.addEventListener("resize", schedule);

    const observer = new MutationObserver(schedule);
    observer.observe(wrap, {
      attributes: true,
      attributeFilter: ["data-board-grid"],
    });

    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener("resize", schedule);
      observer.disconnect();
      if (rafRef.current) window.cancelAnimationFrame(rafRef.current);
    };
  }, [api, containerRef]);

  return (
    <canvas
      ref={canvasRef}
      className={styles.layer}
      aria-hidden
      data-board-grid-layer="1"
    />
  );
};
