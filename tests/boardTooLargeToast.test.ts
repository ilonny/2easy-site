import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import test from "node:test";

const TOO_LARGE_MESSAGE =
  "Доска слишком большая. Упростите рисунок или удалите часть объектов и сохраните снова.";
const SAVE_ERROR_FALLBACK = "Не удалось сохранить";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

const loadBoardContentSource = read("../src/app/board/api/loadBoardContent.ts");
const multiplayerSource = read(
  "../src/app/board/sync/MultiplayerBoardSyncAdapter.ts",
);
const soloSource = read("../src/app/board/sync/SoloBoardSyncAdapter.ts");
const realtimeSource = read("../src/app/board/hooks/useBoardRealtime.ts");
const contentSource = read("../src/app/board/hooks/useBoardContent.ts");

const loadHelpers = async () => {
  const start = loadBoardContentSource.indexOf(
    "export const BOARD_TOO_LARGE_CODE",
  );
  assert.ok(start >= 0, "board too-large helpers must be exported");
  const dir = mkdtempSync(join(tmpdir(), "board-too-large-"));
  const file = join(dir, "helpers.ts");
  writeFileSync(file, loadBoardContentSource.slice(start));
  return import(pathToFileURL(file).href) as Promise<{
    BOARD_TOO_LARGE_CODE: string;
    BOARD_TOO_LARGE_HTTP_STATUS: number;
    readBoardApiMessage: (value: unknown) => string;
    boardSaveToastMessage: (apiMessage: unknown, fallback: string) => string;
    isBoardTooLargeWsPayload: (payload: unknown) => boolean;
    isBoardTooLargeHttpStatus: (status: number) => boolean;
  }>;
};

test("WS board_too_large payload keeps the backend message", async () => {
  const helpers = await loadHelpers();
  const payload = {
    type: "error",
    code: "board_too_large",
    message: TOO_LARGE_MESSAGE,
  };

  assert.equal(helpers.BOARD_TOO_LARGE_CODE, "board_too_large");
  assert.equal(helpers.isBoardTooLargeWsPayload(payload), true);
  assert.equal(
    helpers.boardSaveToastMessage(payload, SAVE_ERROR_FALLBACK),
    TOO_LARGE_MESSAGE,
  );
});

test("WS board_too_large without a message falls back to boards.saveError", async () => {
  const helpers = await loadHelpers();
  assert.equal(
    helpers.boardSaveToastMessage(
      { type: "error", code: "board_too_large" },
      SAVE_ERROR_FALLBACK,
    ),
    SAVE_ERROR_FALLBACK,
  );
  assert.equal(
    helpers.boardSaveToastMessage("   ", SAVE_ERROR_FALLBACK),
    SAVE_ERROR_FALLBACK,
  );
});

test("other WS errors are not treated as board_too_large", async () => {
  const helpers = await loadHelpers();
  assert.equal(
    helpers.isBoardTooLargeWsPayload({
      type: "error",
      message: "Unknown error",
    }),
    false,
  );
  assert.equal(
    helpers.isBoardTooLargeWsPayload({ type: "scene", code: "board_too_large" }),
    false,
  );
});

test("HTTP 413 uses the API message when present", async () => {
  const helpers = await loadHelpers();
  assert.equal(helpers.BOARD_TOO_LARGE_HTTP_STATUS, 413);
  assert.equal(helpers.isBoardTooLargeHttpStatus(413), true);
  assert.equal(helpers.isBoardTooLargeHttpStatus(409), false);
  assert.equal(helpers.isBoardTooLargeHttpStatus(500), false);
  assert.equal(
    helpers.boardSaveToastMessage(
      { success: false, message: TOO_LARGE_MESSAGE },
      SAVE_ERROR_FALLBACK,
    ),
    TOO_LARGE_MESSAGE,
  );
  assert.equal(
    helpers.boardSaveToastMessage({ success: false }, SAVE_ERROR_FALLBACK),
    SAVE_ERROR_FALLBACK,
  );
});

test("multiplayer too-large handling toasts and keeps the socket open", () => {
  const errorCaseStart = multiplayerSource.indexOf('case "error":');
  const errorCaseEnd = multiplayerSource.indexOf("default:", errorCaseStart);
  assert.ok(errorCaseStart >= 0 && errorCaseEnd > errorCaseStart);
  const errorCase = multiplayerSource.slice(errorCaseStart, errorCaseEnd);

  assert.match(errorCase, /isBoardTooLargeWsPayload\(message\)/);
  assert.match(errorCase, /boardSaveToastMessage\(message, ""\)/);
  assert.match(errorCase, /this\.callbacks\.onError/);
  assert.doesNotMatch(errorCase, /disconnect/);
  assert.doesNotMatch(errorCase, /\.close\(/);
  assert.match(multiplayerSource, /shouldReconnect = true/);

  const onErrorStart = realtimeSource.indexOf("onError:");
  const onErrorEnd = realtimeSource.indexOf("});", onErrorStart);
  assert.ok(onErrorStart >= 0 && onErrorEnd > onErrorStart);
  const onErrorHandler = realtimeSource.slice(onErrorStart, onErrorEnd);

  assert.match(realtimeSource, /toastBoardSaveError/);
  assert.match(realtimeSource, /boards\.saveError/);
  assert.match(realtimeSource, /autoClose:\s*false/);
  assert.match(onErrorHandler, /setSaveStatus\("error"\)/);
  assert.match(onErrorHandler, /toastBoardSaveError\(errorMessage\)/);
  assert.doesNotMatch(onErrorHandler, /disconnect/);
});

test("solo HTTP 413 toasts the API message and keeps the 409 conflict flow", () => {
  assert.match(soloSource, /isBoardTooLargeHttpStatus\(status\)/);
  assert.match(soloSource, /boardSaveToastMessage\(json, i18n\.t\("boards\.saveError"\)\)/);
  assert.match(
    soloSource,
    /status === 409 && json\?\.content\?\.data[\s\S]*BoardContentConflictError/,
  );

  assert.match(contentSource, /err instanceof BoardContentConflictError/);
  assert.match(contentSource, /boards\.conflictError/);
  assert.match(contentSource, /boardSaveToastMessage/);
  assert.match(contentSource, /boards\.saveError/);
  assert.match(contentSource, /autoClose:\s*false/);
});

test("realtime HTTP 413 toasts the API message", () => {
  assert.match(realtimeSource, /isBoardTooLargeHttpStatus\(saved\.status\)/);
  assert.match(realtimeSource, /toastBoardSaveError\(saved\.json\)/);
});
