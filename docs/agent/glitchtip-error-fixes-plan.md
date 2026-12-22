# glitchtip-error-fixes plan

**Slug:** `glitchtip-error-fixes`

**Repo:** `2easy-site`

**Backend plan (source of truth for API / WS contracts):**  
`/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/glitchtip-error-fixes-plan.md`

Cross-repo order: **backend first**, then this site work. Site ingest still POSTs real errors to `{API}/api/client-errors`.

## Goal

Fix the site bugs that produced the logged errors. Keep reporting real failures. Do not hide ResizeObserver, ChunkLoadError, or other messages as the fix.

1. Stop the layout ResizeObserver loops in Header / Footer / banner / landing measure.
2. Stop deleting previous hashed `/_next/static` chunks on deploy, so open tabs can still load the old files.
3. Fix the student-account `reading 'id'` crash.
4. Show the backend board-too-large message if a save still fails after the backend persist fix.

Guest catalog browse stays available without login.

## Verified current behavior

- `ClientErrorListener` reports `window` `error` and `unhandledrejection`. That path stays. `error_logs` stored `ResizeObserver loop completed with undelivered notifications.` on `/`, `/marathons/11?tab=participants`, `/course/833?student_id=6642`, and localhost.
- ResizeObserver callbacks currently write layout during observe:
  - `Header` observes `root` and `bar`, then sets `--site-header-h`. The header contains a mobile spacer `h-[var(--site-header-h)]`, so the observe target can change size because of the callback.
  - `Footer` on `/` observes the footer, calls `setCanPin`, and toggles `sticky` vs `relative`, which changes footer layout and can retrigger the observer. It also observes `header` and `documentElement` style.
  - `AppInstallBanner` sets `--app-install-banner-h` from observed height.
  - `MainDelivery` writes sticky `top` and outer `height` while observing the sticky block.
- `Loading chunk 328 failed.` / `ChunkLoadError` happened on `/grammar/modal_verbs/would_you_rather`. Site deploy runs `rsync --delete`, which removes previous hashed chunks while old tabs still request them. After a later deploy that chunk URL returned 200. A reload can recover one tab; the root fix is to keep previous static chunks available.
- Student-account crash: `ProfileLessons` default `changeLessonStatus` branch calls `getCourseLessons(currentCourse.id, studentId)` when `currentCourse` is undefined:

```1227:1230:src/app/lessons/components/ProfileLessons/index.tsx
                  : (relation_id, status, lesson_id, s_id) => {
                      changeLessonStatus(relation_id, status, lesson_id, s_id).then(() => {
                        getCourseLessons(currentCourse.id, studentId);
                      });
```

  That matches the `unhandledrejection` on `/student-account/6549`.
- Live boards persist over WS. Backend plan locks `{ type: "error", code: "board_too_large", message }`. The site should show that message. The persist success itself is the backend job.
- Guest `/lesson_plans` must stay reachable without login.

## Scope

Site only:

- Break ResizeObserver layout loops by measuring without writing size back into the observed node in the same callback
- Keep previous `.next/static` assets across deploy
- Fix `currentCourse.id` on student-account status refresh
- Toast backend board-too-large WS/HTTP messages
- Tests listed in `package.json`; `npm run lint` and `npm test`

## Out of scope

- Filtering ResizeObserver / ChunkLoadError / other messages out of `reportClientError` or GlitchTip
- Treating a one-time reload as the ChunkLoadError fix
- Deploying to production unless the user later asks
- Changing GlitchTip project routing
- Mobile store rebuild
- Guest catalog redesign or login wall
- Rewriting Excalidraw drawings on the client
- `.env*`, secrets, DSNs, `node_modules`

## Risks

- Header / footer measurement must still publish `--site-header-h` and pin the marketing footer when it fits. The visual layout stays; only the loop goes away.
- Keeping old static chunks grows disk until a later prune. Prune must keep at least the previous deploy's hashes. This task does not add an immediate `--delete` of `.next/static`.
- `ProfileLessons` is shared with guest `/lesson_plans`. The status-refresh fix must keep guest lists rendering.
- Board toasts must not treat a too-large save as a socket disconnect.

## Locked behavior

### ResizeObserver loops

Do **not** add an ingest ignore list.

Fix the callbacks:

- Apply layout writes in `requestAnimationFrame`.
- Write a CSS variable or React state only when the value actually changed.
- `Header`: observe the measured bar/root part that does **not** include the `--site-header-h` spacer; do not observe a node whose height is the variable being written.
- `Footer`: `setCanPin` only when the boolean changes; pinning must not feed a new size back into the same observer turn.
- `AppInstallBanner` / `MainDelivery` / `ImageDrawOverlay`: skip writes when the measured size is unchanged.

After the fix, those pages should stop throwing the ResizeObserver loop. If a loop remains, it stays reported.

### ChunkLoadError

Root fix in `.github/workflows/deploy.yml`:

- Keep rsync `--delete` for the app tree **except** `.next/static`.
- Sync new hashed static files without deleting the previous deploy's `/_next/static` chunks.
- Old tabs can still fetch the chunk URLs from the previous HTML/JS.

Optional one-time reload is allowed only as extra recovery after the retention fix, and the error must still be reportable if reload does not recover. Do not ship reload-only.

### Student-account `id`

- Default `changeLessonStatus` refresh on student-account calls `getLessons()`, not `getCourseLessons(currentCourse.id, …)`.
- Keep the `currentCourse ? getCourseLessons(currentCourse.id, …)` branch as today.
- Skip null/undefined lesson rows and rows without `id` in list maps that currently read `l.id`. Valid rows still render for guests on `/lesson_plans`.

### Board too large (consumes backend WS contract)

- Multiplayer: toast backend `message` (fallback: existing `boards.saveError`). Keep the socket open.
- Solo HTTP 413: toast the API `message` when present.
- If the board still cannot save, the error stays visible to the user and in backend logs.

## Workstreams

Owned paths do not overlap. Site implement starts after the backend plan is approved. `ws4` / `ws5` / `ws6` may run in parallel. `ws7` adds new test files to the `npm test` script after those streams land. `ws8` owns the deploy workflow.

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws4 | Stop ResizeObserver layout loops | `src/components/Header/index.tsx`, `src/components/Footer/index.tsx`, `src/components/AppInstallBanner/index.tsx`, `src/components/MainDelivery/index.tsx`, `src/app/editor/components/view/ImageDraw/ImageDrawOverlay.tsx`, `tests/resizeObserverLayout.test.ts` | backend plan approved | Measure callbacks do not write observed size in the same turn; header/footer still set the same CSS vars / pin behavior |
| ws5 | Student-account `id` crash | `src/app/lessons/components/ProfileLessons/index.tsx`, `src/app/lessons/components/LessonsList/index.tsx`, `src/app/student-account/[id]/page.tsx`, `tests/profileLessonsStatus.test.ts` | backend plan approved | Status change on student-account does not read `currentCourse.id`; guest catalog list still renders |
| ws6 | Show board too-large save failure | `src/app/board/sync/MultiplayerBoardSyncAdapter.ts`, `src/app/board/sync/SoloBoardSyncAdapter.ts`, `src/app/board/hooks/useBoardRealtime.ts`, `src/app/board/hooks/useBoardContent.ts`, `src/app/board/api/loadBoardContent.ts`, `tests/boardTooLargeToast.test.ts` | backend ws3 WS/HTTP contract | Failed too-large save toasts the backend message; socket stays up |
| ws7 | Register new site tests | `package.json` | ws4, ws5, ws6 | `npm test` runs the new files; `npm run lint` passes |
| ws8 | Keep previous hashed static chunks on deploy | `.github/workflows/deploy.yml` | backend plan approved | Deploy no longer `--delete`s `.next/static`; new chunks are still uploaded |

`src/app/student-account/[id]/page.tsx` is owned by ws5 even if the page file needs no edit.

## Feature acceptance

- [ ] Header / Footer / banner / landing measure no longer write layout that retriggers the same ResizeObserver turn
- [ ] Site deploy keeps the previous `/_next/static` chunks instead of deleting them
- [ ] Changing lesson status on `/student-account/<id>` does not throw `Cannot read properties of undefined (reading 'id')`
- [ ] Live board too-large WS error toasts the backend message; solo 413 toasts the API message when present
- [ ] Real window errors, including any remaining ResizeObserver loop, are still reported
- [ ] `npm run lint` and `npm test` pass
- [ ] Non-regressions: guest `/lesson_plans` still browses without login; board conflict 409 flow unchanged

Backend acceptance (mysql2, real GlitchTip titles, board persist) is in the backend plan.

## Next

- Wait for user approval of this plan **and** the backend plan
- Implement backend workstreams first
- Then `/implement <wsid>` on this repo (parallel if paths do not overlap)
- `/feature-review`
- `/test-automated` + `/test-manual`
- Stop on blockers
- `/accept`
