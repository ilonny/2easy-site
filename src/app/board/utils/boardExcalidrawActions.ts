"use client";

const dispatchHistoryShortcut = (redo: boolean) => {
  const isMac =
    typeof navigator !== "undefined" &&
    /Mac|iPhone|iPad/.test(navigator.platform || "");
  const event = new KeyboardEvent("keydown", {
    key: "z",
    code: "KeyZ",
    keyCode: 90,
    which: 90,
    bubbles: true,
    cancelable: true,
    metaKey: isMac,
    ctrlKey: !isMac,
    shiftKey: redo,
  });
  window.dispatchEvent(event);
};

/** Click Excalidraw's built-in history buttons (kept in DOM, chrome-hidden). */
export const clickExcalidrawTestId = (testId: string) => {
  const button = document.querySelector<HTMLButtonElement>(
    `[data-testid="${testId}"]`,
  );
  if (!button || button.disabled) {
    return false;
  }
  button.click();
  return true;
};

export const runBoardUndo = () => {
  if (clickExcalidrawTestId("button-undo")) {
    return true;
  }
  dispatchHistoryShortcut(false);
  return true;
};

export const runBoardRedo = () => {
  if (clickExcalidrawTestId("button-redo")) {
    return true;
  }
  dispatchHistoryShortcut(true);
  return true;
};

export const readBoardHistoryAvailability = () => {
  const undo = document.querySelector<HTMLButtonElement>(
    '[data-testid="button-undo"]',
  );
  const redo = document.querySelector<HTMLButtonElement>(
    '[data-testid="button-redo"]',
  );
  // Until Excalidraw mounts history buttons, allow clicks (keyboard fallback).
  if (!undo && !redo) {
    return { canUndo: true, canRedo: true };
  }
  return {
    canUndo: !!undo && !undo.disabled,
    canRedo: !!redo && !redo.disabled,
  };
};
