"use client";

import {
  CaptureUpdateAction,
  convertToExcalidrawElements,
} from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { getViewportCenterSceneCoords } from "./boardExcalidrawCoords";

const FRAME_W = 640;
const FRAME_H = 420;
const GAP = 24;

/** Holst dashboard analog — quick frame layouts at viewport center. */
export const insertFrameLayout = (
  api: ExcalidrawImperativeAPI,
  columns: 1 | 2 | 3,
) => {
  const center = getViewportCenterSceneCoords(api);
  const totalW = columns * FRAME_W + (columns - 1) * GAP;
  const startX = center.x - totalW / 2;
  const startY = center.y - FRAME_H / 2;

  // convertToExcalidrawElements requires `children` on frames (even when empty).
  const skeletons = Array.from({ length: columns }, (_, index) => ({
    type: "frame" as const,
    x: startX + index * (FRAME_W + GAP),
    y: startY,
    width: FRAME_W,
    height: FRAME_H,
    name: columns === 1 ? "Фрейм" : `Колонка ${index + 1}`,
    children: [] as string[],
  }));

  const newElements = convertToExcalidrawElements(skeletons, {
    regenerateIds: true,
  });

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
  api.setActiveTool({ type: "selection" });
};
