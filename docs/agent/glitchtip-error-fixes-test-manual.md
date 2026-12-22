# glitchtip-error-fixes test notes

- kind: manual
- workstream: (optional)
- plan: `docs/agent/glitchtip-error-fixes-plan.md`

## Commands / checks run

```
browser: http://localhost:3001 (local Next, talks to prod API)
GET /lesson_plans as guest (token cleared) and logged-in
GET / as guest and logged-in; measure --site-header-h / --site-header-extra-h; scroll to marketing footer
GET /course/833?student_id=6642, GET /course/108
GET /marathons, GET /marathons/10?tab=participants
GET /student-account/189; change first lesson status open → closed → open
DevTools: window error, ResizeObserver loop message, unhandledrejection; fetch spy on POST /api/client-errors
GET /board/127
phone viewport 390×844: /lesson_plans header spacer, / header + footer pin
source/contract: ClientErrorListener, reportClientError, sentry beforeSend, ProfileLessons default refresh, board too-large adapters, deploy.yml static retention
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-23  
Review: `docs/agent/glitchtip-error-fixes-review.md` (`ready_for_test`, blockers none)  
Automated: `docs/agent/glitchtip-error-fixes-test-automated.md` (`pass`)  
Production `https://2easyeng.com` was not used as the implementation under test. No product code changed. No deploy.

Existing local Next processes on 3001/3002/3003 were returning 500 (`webpack` `reading 'call'` / missing `@opentelemetry/api/build`). QA restarted a clean `npm run dev` on `http://localhost:3001` after clearing `.next`. Teacher session already in the browser was used; token was not printed.

## Results

- pass

### Guest `/lesson_plans`

- After clearing `token`/`profile`, `http://localhost:3001/lesson_plans` loaded without login.
- Header showed «Я ученик», «Войти», «Попробовать бесплатно». Catalog listed public cards (A VERY NYC WINTER, GLOW UP IN 2027, FAMILY DINNER, …).
- Level filter «B1 - B2+» narrowed the list (GLOW UP IN 2027, GAP YEAR, …). `--site-header-h` was `113px` on desktop guest catalog.

### Header, `--site-header-h`, landing footer

- Header rendered on `/`, `/lesson_plans`, `/course/108`, `/marathons`, `/marathons/10?tab=participants`, `/student-account/189`.
- Desktop `/lesson_plans` logged-in: `--site-header-h` `151px`, matching header offset.
- Desktop landing `/`: `--site-header-h` `0px` (landing sticky sections sit at the viewport top). Guest `--site-header-extra-h` `0px`. Logged-in teacher menu published `--site-header-extra-h` `38px`; header offset `123` = bar `85` + extra `38`.
- Marketing footer on `/` used `sticky bottom-0` when it fitted. At desktop landing zoom `1.3333`, footer bottom × zoom equalled `innerHeight` `1080`. Footer content (community, store badges, legal links) was fully visible.
- Phone 390×844: `/lesson_plans` `--site-header-h` `96px` matched the bar and the mobile spacer. Landing `--site-header-h` `80px`; footer height ~762 fitted `844 - 80` and stayed `sticky bottom-0`.
- No `ResizeObserver loop` window errors were collected during the guest catalog, landing, course, marathon, or student-account walk.

### Previously logged pages

- `/` loaded guest and logged-in (see above).
- `/course/833?student_id=6642` rendered header + breadcrumbs only. This teacher’s `/api/course/list` does not include course 833, so `ProfileLessons` did not mount. Reachable substitute `/course/108` loaded the A1 course with lesson cards and `--site-header-h` `151px`.
- Guest `/marathons` redirected to `/login` (header hidden there, `--site-header-h` `0px`). Logged-in `/marathons` listed this teacher’s marathons. `/marathons/11` is not in that list. `/marathons/10?tab=participants` loaded («Участники», invite field, «Пока нет участников») with header visible.

### Student-account status change

- Login was not blocked. `/student-account/189` listed lessons with «Урок открыт».
- First lesson «NEVER SILENT: NEIGHBOUR NOISE WARS»: status → «Закрыт». Toast «Статус урока успешно обновлен». Card showed «Урок закрыт». Page stayed on `/student-account/189`. No `Cannot read properties of undefined (reading 'id')`, no error overlay, no collected window errors.
- Status restored to «Открыт»; toast again; card returned to «Урок открыт».
- Source: default `changeLessonStatus` refresh calls `getLessons()`; `currentCourse ? getCourseLessons(currentCourse.id, …)` remains for course pages. Student-account page still mounts `ProfileLessons` with `studentId` and without `currentCourse`.

### ClientErrorListener still reports window errors

- `ClientErrorListener` is mounted in `src/app/layout.tsx`. Listener skips only ingest-path failures (`/client-errors`). No ResizeObserver / ChunkLoadError ignore list in `ClientErrorListener`, `reportClientError`, or Sentry `beforeSend` (scrub only).
- Live probe on `/student-account/189` with `fetch` stubbed:
  - `setTimeout` throw `qa-manual-glitchtip-window` → POST `https://api.2easyeng.com/api/client-errors`, `source: "window-error"`, `keepalive: true`
  - `ResizeObserver loop completed with undelivered notifications.` → same POST, `source: "window-error"` (not ignored)
  - `qa-manual-glitchtip-rejection` → POST `source: "unhandledrejection"`
- Page stayed usable after the probe. Fetch stub restored afterwards. Prod ingest was not required for this check.

### Board too-large toast

- Board opened locally: `http://localhost:3001/board/127` compiled, `GET /api/board-lite?id=127` 200, Excalidraw canvas and tools rendered. Header is hidden on board routes by design.
- A live too-large save was not induced (would require overflowing a real board on the prod API). Source/contract check:
  - Multiplayer WS `{ type: "error", code: "board_too_large", message }` calls `onError` with the backend message and does not `disconnect`/`close` in that branch.
  - `useBoardRealtime` toasts that message (`autoClose: false`); `"WebSocket error"` still returns without toast/close.
  - Solo HTTP 413 throws `boardSaveToastMessage(json, boards.saveError)`; `useBoardContent` toasts it.
  - Solo 409 still throws `BoardContentConflictError` and toasts `boards.conflictError`.
  - Backend contract: WS `boardTooLargeErrorPayload` `{ type: "error", code: "board_too_large", message }`; HTTP 413 `{ success: false, message: BOARD_CONTENT_TOO_LARGE_MESSAGE }`.

### Deploy static chunks (source only)

- `.github/workflows/deploy.yml`: first rsync still `--delete`s the app tree and `--exclude '.next/static'`; second rsync copies `./.next/static/` without `--delete`. Not proven on a real deploy.

## Failures / gaps

- None that fail this manual pass.
- Live board too-large toast and “socket stays open” were not observed on a real overflow save. Board 127 opened; toast path checked in source against the backend contract.
- Solo 409 conflict toast was not exercised live.
- `/course/833?student_id=6642` and `/marathons/11?tab=participants` were not loadable for this teacher; `/course/108` and `/marathons/10?tab=participants` were used instead.
- `AppInstallBanner` stayed `--app-install-banner-h: 0px` (banner not shown). `MainDelivery` / `ImageDrawOverlay` measure were not opened in the editor.
- Previous `/_next/static` chunk retention needs a real deploy.
- No remaining ResizeObserver loop appeared during this walk; a synthetic ResizeObserver message was still reported by `ClientErrorListener`.

## Recommendation

- proceed to `/accept`
