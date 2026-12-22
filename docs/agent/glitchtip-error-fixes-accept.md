# glitchtip-error-fixes accept

Repo: `2easy-site`  
Plan: `docs/agent/glitchtip-error-fixes-plan.md`  
Backend plan: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/glitchtip-error-fixes-plan.md`  
Date: 2026-12-23

## Prerequisites

- [x] Logs for required workstreams (`docs/agent/glitchtip-error-fixes-log-ws4.md` through `ws8.md`)
- [x] Review present (`docs/agent/glitchtip-error-fixes-review.md`, `ready_for_test`, blockers none)
- [x] Automated test notes (`docs/agent/glitchtip-error-fixes-test-automated.md`, `pass`)
- [x] Manual test notes (`docs/agent/glitchtip-error-fixes-test-manual.md`, `pass`)

Backend artifacts present: plan, ws1–ws3 logs, review (`ready_for_test`), automated (`pass`, 341/341), manual (`pass`). Backend `*-accept.md` is not written yet. Site too-large handling consumes the locked backend WS/HTTP contract already in source (`board_too_large`, HTTP 413 message). Persist success remains a backend job.

## Feature acceptance

- [x] pass — Header / Footer / banner / landing measure no longer write layout that retriggers the same ResizeObserver turn. Header observes `measureRef` / bar, not the root that includes the `--site-header-h` spacer. Footer observes inner pin content and `.site-header-bar`, and calls `setCanPin` only when the boolean changes. Banner / MainDelivery / ImageDrawOverlay defer writes with `requestAnimationFrame` and skip unchanged sizes. Live: guest `/lesson_plans` published `--site-header-h` `113px`; logged-in catalog `151px`; landing desktop `--site-header-h` `0px` and guest `--site-header-extra-h` `0px`; marketing footer stayed `sticky bottom-0` with community / store / legal content visible. No ResizeObserver loop window errors during the guest catalog, landing, and student-account walk.
- [x] pass — Site deploy keeps the previous `/_next/static` chunks instead of deleting them. `.github/workflows/deploy.yml` still `rsync --delete`s the app tree and `--exclude '.next/static'`; a second rsync copies `./.next/static/` without `--delete`. No ChunkLoadError reload-only path and no ingest ignore list. Note: retention on a real production deploy was not run (deploy is out of scope).
- [x] pass — Changing lesson status on `/student-account/<id>` does not throw `Cannot read properties of undefined (reading 'id')`. Default `changeLessonStatus` refresh calls `getLessons()`; the `currentCourse ? getCourseLessons(currentCourse.id, …)` branch remains. Live on `/student-account/189`: first lesson `NEVER SILENT: NEIGHBOUR NOISE WARS` went open → closed → open, toast «Статус урока успешно обновлен», no error overlay, no collected window errors.
- [x] pass — Live board too-large WS error toasts the backend message; solo 413 toasts the API message when present. Multiplayer `{ type: "error", code: "board_too_large", message }` calls `onError` with the backend message and does not close the socket. `useBoardRealtime` toasts that message (`autoClose: false`) with `boards.saveError` fallback. Solo HTTP 413 throws the API `message`; `useBoardContent` toasts it. `/api/board-save` still returns upstream `status` and `body`. Backend contract is `{ type: "error", code: "board_too_large", message }` and HTTP 413 `{ success: false, message }`. Note: a live too-large overflow save was not induced.
- [x] pass — Real window errors, including any remaining ResizeObserver loop, are still reported. `ClientErrorListener` stays mounted in `src/app/layout.tsx`. `reportClientError`, `ClientErrorListener`, and Sentry `beforeSend` were not edited and have no ResizeObserver / ChunkLoadError ignore list. Live probe with `fetch` stubbed: window error, `ResizeObserver loop completed with undelivered notifications.`, and `unhandledrejection` each POSTed `https://api.2easyeng.com/api/client-errors` with `keepalive: true`.
- [x] pass — `npm test` passed: exit 0, 107/107, including `tests/resizeObserverLayout.test.ts`, `tests/profileLessonsStatus.test.ts`, and `tests/boardTooLargeToast.test.ts`. `npm run lint` still exits 1 on repo-wide pre-existing issues. Feature-owned files introduced no new lint errors versus HEAD (`ProfileLessons` 1 error / 2 warnings, `LessonsList` 10 errors, `student-account/[id]/page.tsx` 2 errors, same findings as HEAD). Treated as a note, matching review / automated / prior site practice.
- [x] pass — Non-regressions: guest `/lesson_plans` still browses without login; board conflict 409 flow unchanged. After clearing `token`/`profile`, `/lesson_plans` loaded with «Я ученик», «Войти», «Попробовать бесплатно» and public cards (A VERY NYC WINTER, GLOW UP IN 2027, FAMILY DINNER, …). Level filter «B1 - B2+» narrowed the list. Solo 409 still throws `BoardContentConflictError` and toasts `boards.conflictError`. Session was restored afterwards.

## Verdict

- **pass**

## Blockers

- none

## Notes

- Live board too-large toast and “socket stays open” were not observed on a real overflow save. Source and tests match the backend contract. This does not contradict the plan.
- Previous `/_next/static` chunk retention is in the deploy workflow and was not proven on a real deploy. Deploy was out of scope.
- Solo 409 conflict toast was not exercised live; source still uses `BoardContentConflictError` and `boards.conflictError`.
- `AppInstallBanner` stayed `--app-install-banner-h: 0px` (banner not shown). `MainDelivery` / `ImageDrawOverlay` measure were covered in source and tests.
- Repo-wide `npm run lint` remains red on unrelated files.
- Backend feature accept file is not present; backend review and tests passed, and the site consumes the locked too-large contract.

## Recommendation

- ship
