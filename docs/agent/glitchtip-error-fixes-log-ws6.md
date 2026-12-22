# glitchtip-error-fixes log — ws6

- workstream: ws6
- plan: `docs/agent/glitchtip-error-fixes-plan.md`
- status: done

## Done

- Multiplayer WS `{ type: "error", code: "board_too_large", message }` toasts the backend `message`, or `boards.saveError` when the message is empty. The socket stays open; too-large is not treated as a disconnect.
- After the board scene is loaded, that save failure sets `saveStatus` to `error` and keeps a persistent error toast until the next save attempt or a successful save.
- Solo HTTP 413 throws the API `message` when present (same `boards.saveError` fallback). `useBoardContent` toasts that message and keeps `saveStatus` at `error`.
- Realtime HTTP fallback save (`saveBoardDetail` when files are incomplete) also toasts HTTP 413 with the API message.
- Board conflict 409 still throws `BoardContentConflictError` and shows `boards.conflictError`.
- Added `tests/boardTooLargeToast.test.ts`. Direct run: 7/7 pass. Owned files lint clean.
- Did not edit `package.json` (`ws7` registers the new test). Did not deploy or commit.

## Files changed

- `src/app/board/api/loadBoardContent.ts`
- `src/app/board/sync/MultiplayerBoardSyncAdapter.ts`
- `src/app/board/sync/SoloBoardSyncAdapter.ts`
- `src/app/board/hooks/useBoardRealtime.ts`
- `src/app/board/hooks/useBoardContent.ts`
- `tests/boardTooLargeToast.test.ts`
- `docs/agent/glitchtip-error-fixes-log-ws6.md`

## Not done / blocked

- none
- `npm test` does not run `tests/boardTooLargeToast.test.ts` until ws7 adds it to `package.json`.

## Notes for review / test

- Shared helpers live in `loadBoardContent.ts`: `board_too_large` / HTTP 413 detection and toast text with fallback.
- The toast uses `toastId: "board-save-error"` and `autoClose: false` so a still-failing save stays visible. A later successful solo/HTTP save dismisses it. A new realtime scene send dismisses it and the WS error shows it again if persist still fails.
- `onError("WebSocket error")` after the scene is loaded still does not toast or close the board; reconnect stays on `onclose`.
- Guest `/lesson_plans` was not changed.
