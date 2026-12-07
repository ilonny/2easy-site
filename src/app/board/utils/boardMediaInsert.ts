"use client";

import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
} from "@excalidraw/excalidraw";
import type {
  BinaryFileData,
  ExcalidrawImperativeAPI,
  FileId,
} from "@excalidraw/excalidraw/types";
import { getViewportCenterSceneCoords } from "./boardExcalidrawCoords";

const blobToDataURL = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("read failed"));
    reader.readAsDataURL(blob);
  });

const measureDataUrl = (dataURL: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image();
    image.onload = () =>
      resolve({
        width: image.naturalWidth || 200,
        height: image.naturalHeight || 200,
      });
    image.onerror = () => reject(new Error("image load failed"));
    image.src = dataURL;
  });

const fitSize = (
  width: number,
  height: number,
  maxSize: number,
): { width: number; height: number } => {
  const longest = Math.max(width, height, 1);
  const scale = Math.min(1, maxSize / longest);
  return {
    width: Math.max(24, Math.round(width * scale)),
    height: Math.max(24, Math.round(height * scale)),
  };
};

/** Holst-like reaction stamps — unicode emoji as large text. */
export const insertBoardEmojiStamp = (
  api: ExcalidrawImperativeAPI,
  emoji: string,
  fontSize = 72,
  at?: { x: number; y: number },
) => {
  const point = at || getViewportCenterSceneCoords(api);
  const approx = fontSize * Math.max(1, [...emoji].length) * 0.7;
  const newElements = convertToExcalidrawElements(
    [
      {
        type: "text",
        x: point.x - approx / 2,
        y: point.y - fontSize / 2,
        text: emoji,
        fontSize,
        strokeColor: "#000000",
        textAlign: "center",
        verticalAlign: "middle",
      },
    ],
    { regenerateIds: true },
  );

  api.updateScene({
    elements: [...api.getSceneElementsIncludingDeleted(), ...newElements],
    appState: {
      selectedElementIds: Object.fromEntries(
        newElements.map((element) => [element.id, true]),
      ),
      editingTextElement: null,
      newElement: null,
    },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
};

/**
 * Canvas still is hidden (opacity 0); BoardAnimatedMediaOverlay paints the
 * real animated GIF/WebP on top so only one playing image is visible.
 */
export const BOARD_ANIMATED_CUSTOM_DATA = {
  boardAnimated: true,
} as const;

const sniffMimeFromBytes = (bytes: Uint8Array): string | null => {
  if (bytes.length >= 6 && String.fromCharCode(bytes[0], bytes[1], bytes[2]) === "GIF") {
    return "image/gif";
  }
  if (
    bytes.length >= 12 &&
    String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) === "RIFF" &&
    String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]) === "WEBP"
  ) {
    return "image/webp";
  }
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50) {
    return "image/png";
  }
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8) {
    return "image/jpeg";
  }
  return null;
};

const guessMime = async (
  blob: Blob,
  url: string,
  mimeHint?: string,
) => {
  const sniffed = sniffMimeFromBytes(new Uint8Array(await blob.slice(0, 16).arrayBuffer()));
  if (sniffed) return sniffed;
  if (blob.type && blob.type !== "application/octet-stream") {
    return blob.type;
  }
  if (mimeHint && mimeHint !== "application/octet-stream") {
    return mimeHint;
  }
  const lower = url.toLowerCase();
  if (lower.includes(".gif")) return "image/gif";
  if (lower.includes(".webp")) return "image/webp";
  if (lower.includes(".png")) return "image/png";
  if (lower.includes(".jpg") || lower.includes(".jpeg")) return "image/jpeg";
  return "image/gif";
};

const fetchMediaBlob = async (url: string) => {
  const response = await fetch(url, { cache: "no-store" });
  if (!response.ok) {
    throw new Error(`media fetch failed: ${response.status}`);
  }
  const blob = await response.blob();
  if (!blob.size) {
    throw new Error("empty media");
  }
  return { blob, contentType: response.headers.get("content-type") || undefined };
};

/** Insert a remote image/GIF/sticker as an Excalidraw image element. */
export const insertBoardImageFromUrl = async (
  api: ExcalidrawImperativeAPI,
  url: string,
  options?: {
    maxSize?: number;
    mimeHint?: string;
    animated?: boolean;
    at?: { x: number; y: number };
    naturalWidth?: number;
    naturalHeight?: number;
  },
) => {
  const { blob, contentType } = await fetchMediaBlob(url);
  const dataURL = await blobToDataURL(blob);
  if (!dataURL) {
    throw new Error("empty media");
  }

  let naturalWidth = options?.naturalWidth || 0;
  let naturalHeight = options?.naturalHeight || 0;
  if (!naturalWidth || !naturalHeight) {
    try {
      const measured = await measureDataUrl(dataURL);
      naturalWidth = measured.width;
      naturalHeight = measured.height;
    } catch {
      naturalWidth = naturalWidth || 200;
      naturalHeight = naturalHeight || 200;
    }
  }

  const size = fitSize(
    naturalWidth,
    naturalHeight,
    options?.maxSize ?? 240,
  );
  const fileId = crypto.randomUUID() as FileId;
  const mimeType = await guessMime(blob, url, options?.mimeHint || contentType);
  const animated =
    options?.animated === true ||
    mimeType === "image/gif" ||
    mimeType === "image/webp";

  const file: BinaryFileData = {
    id: fileId,
    dataURL: dataURL as BinaryFileData["dataURL"],
    mimeType: mimeType as BinaryFileData["mimeType"],
    created: Date.now(),
    lastRetrieved: Date.now(),
  };

  const existing = api.getFiles() as Record<string, { dataURL?: string } | undefined>;
  if (existing[fileId] && !existing[fileId]?.dataURL) {
    delete existing[fileId];
  }
  api.addFiles([file]);

  const point = options?.at || getViewportCenterSceneCoords(api);
  const newElements = convertToExcalidrawElements(
    [
      {
        type: "image",
        id: crypto.randomUUID(),
        fileId,
        x: point.x - size.width / 2,
        y: point.y - size.height / 2,
        width: size.width,
        height: size.height,
        status: "saved",
        scale: [1, 1],
        // Hide Excalidraw's still first-frame paint; overlay shows the animation.
        ...(animated ? { opacity: 0 } : {}),
        ...(animated
          ? {
              customData: {
                ...BOARD_ANIMATED_CUSTOM_DATA,
                boardMediaUrl: url,
              },
            }
          : {}),
      },
    ],
    { regenerateIds: false },
  );

  const elementsWithMeta = newElements.map((element) => {
    if (element.type !== "image") {
      return element;
    }
    return {
      ...element,
      fileId,
      status: "saved" as const,
      scale: (element.scale as [number, number] | undefined) || [1, 1],
      opacity: animated ? 0 : element.opacity,
      customData: animated
        ? {
            ...(element.customData || {}),
            ...BOARD_ANIMATED_CUSTOM_DATA,
            boardMediaUrl: url,
          }
        : element.customData,
    };
  });

  api.updateScene({
    elements: [...api.getSceneElementsIncludingDeleted(), ...elementsWithMeta],
    appState: {
      selectedElementIds: Object.fromEntries(
        elementsWithMeta.map((element) => [element.id, true]),
      ),
      editingTextElement: null,
      newElement: null,
    },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  if (!api.getFiles()[fileId]?.dataURL) {
    api.addFiles([file]);
  }
};
