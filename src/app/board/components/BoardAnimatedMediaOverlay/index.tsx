"use client";

import { sceneCoordsToViewportCoords } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  FC,
  RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import styles from "./styles.module.css";

type TAnimatedItem = {
  id: string;
  src: string;
  left: number;
  top: number;
  width: number;
  height: number;
  angle: number;
  opacity: number;
};

type TProps = {
  api: ExcalidrawImperativeAPI | null;
  containerRef: RefObject<HTMLDivElement | null>;
};

const isAnimatedMime = (mime?: string) =>
  mime === "image/gif" || mime === "image/webp";

const isAnimatedElement = (
  element: {
    type: string;
    isDeleted?: boolean;
    fileId?: string | null;
    customData?: Record<string, unknown>;
  },
  mime?: string,
) => {
  if (element.type !== "image" || element.isDeleted || !element.fileId) {
    return false;
  }
  if (element.customData?.boardAnimated === true) {
    return true;
  }
  return isAnimatedMime(mime);
};

/**
 * Excalidraw paints GIFs/animated WebP as a still first frame on the canvas.
 * This layer mirrors those image elements with real <img> tags so the browser
 * can animate them (Holst-like). pointer-events:none keeps selection/drag on
 * the Excalidraw image underneath.
 */
export const BoardAnimatedMediaOverlay: FC<TProps> = ({
  api,
  containerRef,
}) => {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [items, setItems] = useState<TAnimatedItem[]>([]);
  const rafRef = useRef(0);

  useEffect(() => {
    if (!api || !containerRef.current) {
      setHost(null);
      return;
    }

    let cancelled = false;
    let layer: HTMLElement | null = null;

    const ensureHost = () => {
      const root = containerRef.current?.querySelector(".excalidraw");
      if (!root) {
        return null;
      }
      let next = root.querySelector(
        "[data-board-gif-layer]",
      ) as HTMLElement | null;
      if (!next) {
        next = document.createElement("div");
        next.dataset.boardGifLayer = "1";
        next.className = styles.layer;
        root.appendChild(next);
      }
      layer = next;
      return next;
    };

    const sync = () => {
      if (cancelled) {
        return;
      }
      const nextHost = ensureHost();
      if (!nextHost) {
        return;
      }
      setHost((current) => (current === nextHost ? current : nextHost));

      const hostRect = nextHost.getBoundingClientRect();
      const appState = api.getAppState();
      const files = api.getFiles() as Record<
        string,
        { dataURL?: string; mimeType?: string } | undefined
      >;
      const zoom = appState.zoom?.value || 1;
      const nextItems: TAnimatedItem[] = [];

      for (const element of api.getSceneElements()) {
        if (element.type !== "image" || element.isDeleted || !element.fileId) {
          continue;
        }
        const file = files[String(element.fileId)];
        if (!isAnimatedElement(element, file?.mimeType)) {
          continue;
        }
        const dataURL = file?.dataURL;
        if (!dataURL) {
          continue;
        }

        const { x, y } = sceneCoordsToViewportCoords(
          { sceneX: element.x, sceneY: element.y },
          appState,
        );

        nextItems.push({
          id: element.id,
          src: dataURL,
          left: x - hostRect.left,
          top: y - hostRect.top,
          width: element.width * zoom,
          height: element.height * zoom,
          angle: Number(element.angle) || 0,
          opacity: (element.opacity ?? 100) / 100,
        });
      }

      setItems((current) => {
        if (
          current.length === nextItems.length &&
          current.every((item, index) => {
            const next = nextItems[index];
            return (
              item.id === next.id &&
              item.src === next.src &&
              item.left === next.left &&
              item.top === next.top &&
              item.width === next.width &&
              item.height === next.height &&
              item.angle === next.angle &&
              item.opacity === next.opacity
            );
          })
        ) {
          return current;
        }
        return nextItems;
      });
    };

    const schedule = () => {
      if (rafRef.current) {
        return;
      }
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = 0;
        sync();
      });
    };

    sync();
    const unsubscribe = api.onChange(schedule);
    window.addEventListener("resize", schedule);

    return () => {
      cancelled = true;
      unsubscribe();
      window.removeEventListener("resize", schedule);
      if (rafRef.current) {
        window.cancelAnimationFrame(rafRef.current);
      }
      layer?.remove();
    };
  }, [api, containerRef]);

  if (!host || items.length === 0) {
    return null;
  }

  return createPortal(
    <>
      {items.map((item) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={item.id}
          className={styles.gif}
          src={item.src}
          alt=""
          draggable={false}
          style={{
            left: item.left,
            top: item.top,
            width: item.width,
            height: item.height,
            opacity: item.opacity,
            transform: item.angle ? `rotate(${item.angle}rad)` : undefined,
          }}
        />
      ))}
    </>,
    host,
  );
};
