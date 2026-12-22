# glitchtip-error-fixes review

Product code was not changed in this review. Inspected site ws4–ws8 diffs against `docs/agent/glitchtip-error-fixes-plan.md`, the backend WS/HTTP too-large contract, workstream logs, and the locked “real fix, not masking” checks.

## Prerequisites

- [x] All required workstream logs present (`glitchtip-error-fixes-log-ws4.md` through `ws8.md`)
- Plan: `docs/agent/glitchtip-error-fixes-plan.md`
- Backend contract: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/glitchtip-error-fixes-plan.md`

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws4 | Header observes a wrapper around the bar/menu, not the header root that includes the `--site-header-h` spacer. Footer observes inner pin content and `.site-header-bar`, and calls `setCanPin` only when the boolean changes. Banner / MainDelivery / ImageDraw defer writes with `requestAnimationFrame` and skip unchanged sizes. `--site-header-h`, `--site-header-extra-h`, `--app-install-banner-h`, and marketing-footer pin classes are still published. `reportClientError`, `ClientErrorListener`, and Sentry `beforeSend` were not edited; no ResizeObserver ingest ignore list. | none | `tests/resizeObserverLayout.test.ts` is mostly source checks plus a synthetic rAF helper. It does not mount Header/Footer or prove the browser loop is gone. |
| ws5 | Student-account default `changeLessonStatus` refresh calls `getLessons()`. The `currentCourse ? getCourseLessons(currentCourse.id, studentId)` branch is unchanged. Null rows and rows without `id` are skipped in `ProfileLessons` and `LessonsList`. Guest `/lesson_plans` still mounts `<ProfileLessons />` with no login wall. `src/app/student-account/[id]/page.tsx` is unchanged and still omits `currentCourse`. | none | Status-refresh test greps the default branch and reimplements the `currentCourse` guard; it does not render the student-account page. |
| ws6 | Multiplayer WS `{ type: "error", code: "board_too_large", message }` toasts the backend message (fallback `boards.saveError`) and returns without closing the socket. Solo HTTP 413 throws the API `message`; `useBoardContent` toasts it. Realtime HTTP fallback also toasts 413. Solo 409 still throws `BoardContentConflictError` and shows `boards.conflictError`. | none | Adapter/hook coverage is source-level. Helper tests cover payload/message parsing, not a live socket. |
| ws7 | `package.json` `scripts.test` now includes `tests/resizeObserverLayout.test.ts`, `tests/profileLessonsStatus.test.ts`, and `tests/boardTooLargeToast.test.ts`, and keeps the previous files. | none | Plan acceptance asked for `npm run lint` to pass. ws7 recorded repo-wide lint still failing on pre-existing issues; owned feature files were reported clean. Automated test should re-run `npm test` and record lint. |
| ws8 | Deploy still `rsync --delete`s the app tree, with `--exclude '.next/static'`. A second rsync copies `./.next/static/` without `--delete`, so previous hashed `/_next/static` chunks stay and new hashes still upload. No ChunkLoadError reload path and no ingest ignore list. | none | Retention can only be proven after a real deploy. This review inspected the workflow only. |

## Locked checks

- **ResizeObserver loops:** measure callbacks no longer write the observed node’s size in the same turn. Header spacer sits outside `measureRef`. Footer pin no longer observes the sticky/relative footer. Remaining loop errors would still hit `ClientErrorListener` → `reportClientError`.
- **Student-account `id`:** default status refresh is `getLessons()`, which `useLessons` loads with `student_id` when that prop is set.
- **Guest `/lesson_plans`:** page file unchanged; catalog still renders `ProfileLessons` without login. Valid rows with ids still pass `hasRenderableLessonId`.
- **Board too large:** site matches backend `{ type: "error", code: "board_too_large", message }` and HTTP 413 `{ success: false, message }`. `/api/board-save` still returns upstream `status` and `body`. Socket `error` handling does not call `disconnect`/`close`. 409 conflict path is intact.
- **Deploy static chunks:** first rsync excludes `.next/static`; second rsync has no `--delete`.
- **New tests in `npm test`:** all three files are on the `scripts.test` line.
- **No reload-only ChunkLoadError masking:** this feature did not add a ChunkLoadError reload handler. Pre-existing `ErrorBoundary` reload button is unchanged and still reports the error first.
- **No ingest ignore list:** `src/utils/reportClientError.ts`, `src/components/ClientErrorListener/index.tsx`, and `src/lib/sentry.ts` are not in the feature diff.

## Cross-stream / integration

- Site too-large handling consumes the backend contract already present in `boardWsProtocol.boardTooLargeErrorPayload` and HTTP 413 `BOARD_CONTENT_TOO_LARGE_MESSAGE`. Persist success remains a backend job.
- `useBoardRealtime` now toasts other post-load WS `error` messages as well as `board_too_large`. `"WebSocket error"` still does not toast or close the board; reconnect stays on `onclose`.
- After a multiplayer scene send, `saveStatus` still becomes `connected` before persist finishes. A later too-large WS error sets `error` and shows a persistent toast. Same-scene retry is still gated by the existing fingerprint, which is pre-existing fire-and-forget behavior.
- Realtime HTTP fallback still returns quietly on non-413 failures other than success. Solo 409 is unchanged.
- Header teacher menu moved inside the measure wrapper, before the mobile spacer. Spacer is `lg:hidden` and the menu is `hidden lg:block`, so testers should still confirm header height and landing extra-height visually.
- Footer pin still measures the footer box after observing inner content. Manual check: marketing footer on `/` still pins when it fits.
- Keeping `.next/static` across deploys will grow disk until a later prune that keeps at least the previous hashes. This task correctly does not add that prune.
- Owned paths did not overlap. Untracked files are the plan, logs, and the three new tests.

## Verdict

- ready_for_test

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- Automated: `npm test` (must run the three new files); record `npm run lint` and whether remaining failures are pre-existing.
- Manual: Header/Footer/banner/landing measure on `/` and the previously logged pages; student-account status change; guest `/lesson_plans` without login; board too-large toast with socket still open; solo 409 conflict toast unchanged. Confirm a remaining ResizeObserver/ChunkLoadError would still POST `/api/client-errors`. Do not treat a production deploy as required for this review.
- Blockers: none. Pipeline may continue to tests.
