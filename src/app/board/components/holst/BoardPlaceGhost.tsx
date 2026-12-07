"use client";

import { getBoardFlyoutHost } from "@/app/board/utils/boardChromePortal";
import type { TStickyNoteColor } from "@/app/board/utils/boardStickyNote";
import { FC, useEffect, useState } from "react";
import { createPortal } from "react-dom";

export type TBoardPlaceGhostPayload =
  | { kind: "comment" }
  | { kind: "sticky"; color: TStickyNoteColor }
  | { kind: "emoji"; emoji: string; fontSize?: number }
  | {
      kind: "image";
      url: string;
      previewUrl?: string;
      maxSize: number;
      animated?: boolean;
      naturalWidth?: number;
      naturalHeight?: number;
    }
  | { kind: "exercise"; title?: string };

type TPos = { x: number; y: number };

type TProps = {
  payload: TBoardPlaceGhostPayload;
  initialPos?: TPos | null;
};

/** Holst-like drag preview that follows the pointer until canvas click. */
export const BoardPlaceGhost: FC<TProps> = ({ payload, initialPos = null }) => {
  const [pos, setPos] = useState<TPos | null>(initialPos);

  useEffect(() => {
    setPos(initialPos);
  }, [initialPos, payload]);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      setPos({ x: event.clientX, y: event.clientY });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.style.cursor = "none";
    return () => {
      window.removeEventListener("pointermove", onMove);
      document.documentElement.style.cursor = "";
    };
  }, []);

  if (!pos || typeof document === "undefined") {
    return null;
  }

  const host = getBoardFlyoutHost();

  const size =
    payload.kind === "sticky"
      ? 96
      : payload.kind === "comment"
        ? 120
        : payload.kind === "emoji"
          ? Math.min(120, payload.fontSize || 96)
          : payload.kind === "exercise"
            ? 180
            : Math.min(140, payload.maxSize || 200);

  return createPortal(
    <div
      aria-hidden
      style={{
        position: "fixed",
        left: pos.x,
        top: pos.y,
        width: size,
        height: size,
        transform: "translate(-50%, -50%)",
        zIndex: 240,
        pointerEvents: "none",
        opacity: 0.88,
        filter: "drop-shadow(0 8px 18px rgba(16, 24, 40, 0.22))",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        userSelect: "none",
      }}
    >
      {payload.kind === "sticky" ? (
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 4,
            background: payload.color.background,
            border: `1px solid ${payload.color.stroke}`,
          }}
        />
      ) : payload.kind === "comment" ? (
        <div
          style={{
            width: "100%",
            height: Math.round(size * 0.7),
            borderRadius: 10,
            background: "#fff9db",
            border: "1px solid #fcc419",
            color: "#212529",
            fontSize: 13,
            fontWeight: 600,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          Комментарий
        </div>
      ) : payload.kind === "emoji" ? (
        <span style={{ fontSize: size * 0.85, lineHeight: 1 }}>
          {payload.emoji}
        </span>
      ) : payload.kind === "exercise" ? (
        <div
          style={{
            width: 200,
            height: 150,
            borderRadius: 12,
            background: "#f4f1ff",
            border: "2px solid #7c6cf0",
            color: "#4f3cc9",
            fontSize: 13,
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 12,
            textAlign: "center",
          }}
        >
          {payload.title || "Интерактивное задание"}
        </div>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={payload.previewUrl || payload.url}
          alt=""
          draggable={false}
          style={{
            maxWidth: "100%",
            maxHeight: "100%",
            objectFit: "contain",
            borderRadius: 8,
          }}
        />
      )}
    </div>,
    host,
  );
};
