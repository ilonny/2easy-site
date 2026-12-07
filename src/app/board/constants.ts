/** Solo editor: save to REST API */
export const BOARD_SAVE_DEBOUNCE_MS = 2500;

/** Realtime: send scene snapshot over WebSocket (DB persist stays debounced on server) */
export const BOARD_REALTIME_SAVE_DEBOUNCE_MS = 400;

export const BOARD_CURSOR_THROTTLE_MS = 40;

export const BOARD_WS_PATH = "/api/board/ws";

export const BOARD_REALTIME_PING_MS = 25000;

export const BOARD_CARD_IMAGE_HEIGHT = 317;
export const BOARD_CARD_FOOTER_MIN_HEIGHT = 100;

/** Realtime lesson page — fullscreen board without site chrome */
export const BOARD_LESSON_PAGE_PATH_PREFIX = "/board/";
export const BOARD_LESSON_PAGE_LEGACY_PATH_PREFIX = "/boards/";

export const BOARD_FORM_MODAL_CLASS_NAMES = {
  closeButton: "z-20",
};

/** Below site overlays (70+) so nested pickers/editors stay clickable. */
export const BOARD_EDITOR_MODAL_CLASS_NAMES = {
  base: "m-0 max-w-full h-[100dvh] min-h-[100dvh] rounded-none z-[65]",
  wrapper: "items-center p-0 z-[65]",
  backdrop: "z-[65]",
  header: "shrink-0 border-b border-default-200 relative pr-12",
  body: "flex flex-1 min-h-0 flex-col overflow-hidden p-0",
  closeButton: "z-[70] top-3 right-3",
};
