import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

export type TBoardInkMode = "pen" | "marker";

/** Opaque Excalidraw ink — Pen and every non-Marker tool. */
export const BOARD_OPAQUE_OPACITY = 100;

/** Translucent highlighter ink so HTML lesson text under the canvas stays readable. */
export const BOARD_MARKER_OPACITY = 40;
export const BOARD_MARKER_STROKE_WIDTH = 4;
export const BOARD_MARKER_STROKE_COLOR = "#ffe066";

export const applyBoardMarkerInk = (
  api: ExcalidrawImperativeAPI,
  opts?: { width?: number; color?: string },
) => {
  const width = Math.max(
    BOARD_MARKER_STROKE_WIDTH,
    Number(opts?.width) || BOARD_MARKER_STROKE_WIDTH,
  );
  api.updateScene({
    appState: {
      currentItemOpacity: BOARD_MARKER_OPACITY,
      currentItemStrokeWidth: width,
      currentItemStrokeColor: opts?.color || BOARD_MARKER_STROKE_COLOR,
    },
    captureUpdate: CaptureUpdateAction.NEVER,
  });
};

export const applyBoardOpaqueInk = (
  api: ExcalidrawImperativeAPI,
  opts?: { width?: number; color?: string },
) => {
  const current = api.getAppState();
  api.updateScene({
    appState: {
      currentItemOpacity: BOARD_OPAQUE_OPACITY,
      currentItemStrokeWidth:
        opts?.width ?? current.currentItemStrokeWidth,
      currentItemStrokeColor:
        opts?.color ?? current.currentItemStrokeColor,
    },
    captureUpdate: CaptureUpdateAction.NEVER,
  });
};

export const resetBoardInkOpacity = (api: ExcalidrawImperativeAPI) => {
  if (Number(api.getAppState().currentItemOpacity) === BOARD_OPAQUE_OPACITY) {
    return;
  }
  api.updateScene({
    appState: {
      currentItemOpacity: BOARD_OPAQUE_OPACITY,
    },
    captureUpdate: CaptureUpdateAction.NEVER,
  });
};
