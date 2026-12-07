"use client";

import {
  CaptureUpdateAction,
  sceneCoordsToViewportCoords,
} from "@excalidraw/excalidraw";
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
 * Animated elements are stored with opacity 0; this layer renders the real
 * <img> (dataURL or boardMediaUrl from shared cache) so only the playing
 * animation is visible.
 */
export const BoardAnimatedMediaOverlay: FC<TProps> = ({
  api,
  containerRef,
}) => {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [items, setItems] = useState<TAnimatedItem[]>([]);
  const rafRef = useRef(0);
  const hidingRef = useRef(false);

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

    const hideCanvasStills = () => {
      if (hidingRef.current) return;
      const files = api.getFiles() as Record<
        string,
        { mimeType?: string } | undefined
      >;
      const elements = api.getSceneElementsIncludingDeleted();
      let changed = false;
      const next = elements.map((element) => {
        if (element.type !== "image" || element.isDeleted || !element.fileId) {
          return element;
        }
        const file = files[String(element.fileId)];
        if (!isAnimatedElement(element, file?.mimeType)) {
          return element;
        }
        if (element.opacity === 0 && element.customData?.boardAnimated === true) {
          return element;
        }
        changed = true;
        return {
          ...element,
          opacity: 0,
          customData: {
            ...(element.customData || {}),
            boardAnimated: true,
          },
        };
      });
      if (!changed) return;
      hidingRef.current = true;
      try {
        api.updateScene({
          elements: next,
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      } finally {
        // Allow a later pass if new animated elements arrive.
        window.setTimeout(() => {
          hidingRef.current = false;
        }, 0);
      }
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

      hideCanvasStills();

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
        const mediaUrl =
          typeof element.customData?.boardMediaUrl === "string"
            ? element.customData.boardMediaUrl
            : "";
        const dataURL = file?.dataURL || "";
        const src = dataURL || mediaUrl;
        if (!src) {
          continue;
        }

        const { x, y } = sceneCoordsToViewportCoords(
          { sceneX: element.x, sceneY: element.y },
          appState,
        );

        nextItems.push({
          id: element.id,
          src,
          left: x - hostRect.left,
          top: y - hostRect.top,
          width: element.width * zoom,
          height: element.height * zoom,
          angle: Number(element.angle) || 0,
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
              item.angle === next.angle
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
            transform: item.angle ? `rotate(${item.angle}rad)` : undefined,
          }}
        />
      ))}
    </>,
    host,
  );
};
