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

export const BOARD_ANIMATED_CUSTOM_DATA = { boardAnimated: true } as const;

const guessMime = (blob: Blob, url: string, mimeHint?: string) => {
  if (blob.type) {
    return blob.type;
  }
  if (mimeHint) {
    return mimeHint;
  }
  const lower = url.toLowerCase();
  if (lower.includes(".webp") || lower.includes("image/webp")) {
    return "image/webp";
  }
  if (lower.includes(".png")) {
    return "image/png";
  }
  return "image/gif";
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
  },
) => {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`media fetch failed: ${response.status}`);
  }
  const blob = await response.blob();
  const dataURL = await blobToDataURL(blob);
  if (!dataURL) {
    throw new Error("empty media");
  }
  const natural = await measureDataUrl(dataURL);
  const size = fitSize(
    natural.width,
    natural.height,
    options?.maxSize ?? 240,
  );
  const fileId = crypto.randomUUID() as FileId;
  const mimeType = guessMime(blob, url, options?.mimeHint);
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
  api.addFiles([file]);

  const point = options?.at || getViewportCenterSceneCoords(api);
  // Keep fileId stable — regenerateIds would orphan the binary we just addFiles'd.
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
        ...(animated ? { customData: { ...BOARD_ANIMATED_CUSTOM_DATA } } : {}),
      },
    ],
    { regenerateIds: false },
  );

  const elementsWithMeta = animated
    ? newElements.map((element) =>
        element.type === "image"
          ? {
              ...element,
              customData: {
                ...(element.customData || {}),
                ...BOARD_ANIMATED_CUSTOM_DATA,
              },
            }
          : element,
      )
    : newElements;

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
};
