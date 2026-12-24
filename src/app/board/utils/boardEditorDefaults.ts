/** Holst-like light grey canvas (dot/line grid sits on top). */
export const BOARD_BG_COLOR = "#f2f2f4";

/**
 * Excalidraw fills its canvas with viewBackgroundColor. Keep it transparent so
 * HTML exercise widgets can sit under the canvas and still be visible — ink then
 * paints on top of exercises. The visible board color lives on the editor wrap.
 */
export const BOARD_CANVAS_BG_COLOR = "transparent";

export const BOARD_DEFAULT_GRID_SIZE = 20;
export const BOARD_DEFAULT_GRID_STEP = 5;

/** Excalidraw STROKE_WIDTH.thin — default pen should feel like a marker, not a brush. */
export const BOARD_DEFAULT_STROKE_WIDTH = 1;
export const BOARD_DEFAULT_STROKE_COLOR = "#1e1e1e";

export const BOARD_GRID_APP_STATE: Record<string, unknown> = {
  // Native Excalidraw grid stays off — BoardGridLayer paints under exercise cards
  // so pen ink can sit above them without grid lines showing through.
  gridModeEnabled: false,
  viewBackgroundColor: BOARD_CANVAS_BG_COLOR,
  gridSize: BOARD_DEFAULT_GRID_SIZE,
  gridStep: BOARD_DEFAULT_GRID_STEP,
  currentItemStrokeWidth: BOARD_DEFAULT_STROKE_WIDTH,
  currentItemStrokeColor: BOARD_DEFAULT_STROKE_COLOR,
  currentItemBackgroundColor: "transparent",
  currentItemFillStyle: "solid",
  // Reloaded scenes start opaque so a saved Marker stroke cannot leave later ink translucent.
  currentItemOpacity: 100,
};

export const mergeBoardEditorAppState = (
  saved?: Record<string, unknown>,
): Record<string, unknown> => {
  const {
    scrollX: _scrollX,
    scrollY: _scrollY,
    zoom: _zoom,
    gridModeEnabled: _gridModeEnabled,
    viewBackgroundColor: _viewBackgroundColor,
    ...savedState
  } = { ...(saved || {}) };

  return {
    ...savedState,
    ...BOARD_GRID_APP_STATE,
    gridSize: savedState.gridSize ?? BOARD_DEFAULT_GRID_SIZE,
    gridStep: savedState.gridStep ?? BOARD_DEFAULT_GRID_STEP,
  };
};
