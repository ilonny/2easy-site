# glitchtip-error-fixes test notes

- kind: automated
- workstream: (optional)
- plan: `docs/agent/glitchtip-error-fixes-plan.md`

## Commands / checks run

```
npm test
npm run lint
npx next lint --file src/components/Header/index.tsx --file src/components/Footer/index.tsx --file src/components/AppInstallBanner/index.tsx --file src/components/MainDelivery/index.tsx --file src/app/editor/components/view/ImageDraw/ImageDrawOverlay.tsx --file src/app/lessons/components/ProfileLessons/index.tsx --file src/app/lessons/components/LessonsList/index.tsx --file src/app/student-account/[id]/page.tsx --file src/app/board/sync/MultiplayerBoardSyncAdapter.ts --file src/app/board/sync/SoloBoardSyncAdapter.ts --file src/app/board/hooks/useBoardRealtime.ts --file src/app/board/hooks/useBoardContent.ts --file src/app/board/api/loadBoardContent.ts
npx eslint tests/resizeObserverLayout.test.ts tests/profileLessonsStatus.test.ts tests/boardTooLargeToast.test.ts --ext .ts
npx eslint <owned source files>
npx eslint --stdin --stdin-filename <owned path>   # HEAD copies of owned sources
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-23  
Review: `docs/agent/glitchtip-error-fixes-review.md` (`ready_for_test`, blockers none)  
Logs: `docs/agent/glitchtip-error-fixes-log-ws4.md` through `ws8.md`

Review test gaps were coverage notes (source-level tests, no live ResizeObserver / student-account render / live socket / real deploy). They were not blockers. No tests were added or tightened. No product code was changed. No deploy.

## Results

- pass

### `npm test`

- exit 0
- 107/107 pass, 0 fail, 0 cancelled, 0 skipped
- `package.json` `scripts.test` includes the three required files:
  - `tests/resizeObserverLayout.test.ts`
  - `tests/profileLessonsStatus.test.ts`
  - `tests/boardTooLargeToast.test.ts`
- Those files ran in this suite:
  - ResizeObserver layout (7): rAF writes, header measures content and still publishes `--site-header-h`, header writes CSS vars only on change, footer pins only when the boolean changes, banner / landing / image draw skip unchanged sizes, ResizeObserver loop messages stay reportable, deferred writes skip the observer turn
  - Student-account status (5): default refresh calls `getLessons()` when `currentCourse` is undefined; course branch still uses `getCourseLessons(currentCourse.id, …)`; student-account page still mounts `ProfileLessons` without `currentCourse`; null / id-less rows skipped; guest `/lesson_plans` still renders `ProfileLessons` without a login wall
  - Board too-large toast (7): WS payload keeps the backend message; empty message falls back to `boards.saveError`; other WS errors are not treated as too-large; HTTP 413 uses the API message; multiplayer toasts and keeps the socket open; solo 413 toasts and keeps the 409 conflict flow; realtime HTTP 413 toasts the API message
- Non-feature suite still included: tables, catalog, marathons, tariffs, create-student, sentry tunnel, `reportClientError`, otel

### `npm run lint`

- exit 1 (repo-wide)
- 525 errors, 70 warnings, 149 files with issues
- Remaining repo-wide failures are pre-existing. Feature-owned files did not introduce new lint errors.

Feature-owned lint:

| path | current | HEAD | notes |
|------|---------|------|-------|
| `src/components/Header/index.tsx` | clean | clean | ws4 |
| `src/components/Footer/index.tsx` | clean | clean | ws4 |
| `src/components/AppInstallBanner/index.tsx` | clean | clean | ws4 |
| `src/components/MainDelivery/index.tsx` | clean | clean | ws4 |
| `src/app/editor/components/view/ImageDraw/ImageDrawOverlay.tsx` | clean | clean | ws4 |
| `src/app/board/api/loadBoardContent.ts` | clean | clean | ws6 |
| `src/app/board/sync/MultiplayerBoardSyncAdapter.ts` | clean | clean | ws6 |
| `src/app/board/sync/SoloBoardSyncAdapter.ts` | clean | clean | ws6 |
| `src/app/board/hooks/useBoardRealtime.ts` | clean | clean | ws6 |
| `src/app/board/hooks/useBoardContent.ts` | clean | clean | ws6 |
| `tests/resizeObserverLayout.test.ts` | clean (`eslint`) | n/a (new) | `next lint` does not report `tests/*.test.ts` |
| `tests/profileLessonsStatus.test.ts` | clean (`eslint`) | n/a (new) | same |
| `tests/boardTooLargeToast.test.ts` | clean (`eslint`) | n/a (new) | same |
| `src/app/lessons/components/ProfileLessons/index.tsx` | 1 error, 2 warnings | same 3 findings | line numbers shifted after ws5 filters |
| `src/app/lessons/components/LessonsList/index.tsx` | 10 errors | same 10 findings | line numbers shifted after ws5 filters |
| `src/app/student-account/[id]/page.tsx` | 2 errors | same 2 findings, same lines | file unchanged |

Pre-existing owned-file findings (same source as HEAD):

- `ProfileLessons`: missing `setCreateLessonModalIsVisible` dep; unnecessary `isTeacher` dep; `(lesson: any)`
- `LessonsList`: `itemTypeOf(lesson as any)`, unused `_event`, `(chosenLesson as any).type`
- `student-account/[id]/page.tsx`: `studentInfo as any`, `@ts-ignore`

`.github/workflows/deploy.yml` (ws8) and `package.json` (ws7) are outside `next lint`. Workflow inspection: first rsync still `--delete`s the app tree and `--exclude '.next/static'`; second rsync copies `./.next/static/` without `--delete`.

Unrelated pre-existing lint (editor, board overlays, lessons hooks, speaking games, catalog pages, `withLogin`, and similar) is outside this feature. Per prior site automated notes, lint fails this feature only if owned feature files have new errors. Changed owned files introduced none, so repo-wide lint is a note, not a feature fail.

## Failures / gaps

- No `npm test` failures.
- Feature-owned lint: no new errors.
- Review nits still open for manual QA, not automated blockers:
  - ResizeObserver tests are source checks plus a synthetic rAF helper; they do not mount Header/Footer or prove the browser loop is gone
  - student-account status test greps the default branch; it does not render `/student-account/<id>`
  - board too-large adapter/hook coverage is source-level; helper tests parse payloads, not a live socket
  - `.next/static` retention can only be proven after a real deploy
  - live header/footer/banner/landing measure, student-account status change, guest `/lesson_plans`, board too-large toast with socket still open, solo 409, and remaining ResizeObserver/ChunkLoadError still POSTing `/api/client-errors` belong to `/test-manual`

## Recommendation

- proceed to `/accept` (after `/test-manual`)
