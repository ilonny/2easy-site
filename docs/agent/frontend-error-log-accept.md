# frontend-error-log accept

## Prerequisites

- [x] Logs for required workstreams (`docs/agent/frontend-error-log-log-ws1.md`, `docs/agent/frontend-error-log-log-ws2.md`, `docs/agent/frontend-error-log-log-ws3.md`)
- [x] Review present (`docs/agent/frontend-error-log-review.md`, verdict `ready_for_test`, blockers none)
- [x] Automated test notes (`docs/agent/frontend-error-log-test-automated.md`, `npm test` 86/86)
- [x] Manual test notes (`docs/agent/frontend-error-log-test-manual.md`, pass)

Plan: `docs/agent/frontend-error-log-plan.md`. Backend contract: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/frontend-error-log-plan.md`. Backend accept: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/frontend-error-log-accept.md` (`pass` on the local rebuilt API; live `error_logs` row not observed because local MySQL was down). Product code was not changed in this accept. No crash route was added. No secrets printed. Teacher session used for the logged-in check was restored afterwards.

## Feature acceptance

Copy scenarios from the site plan. Local site `http://localhost:3001` talks to the prod API via `getApiUrl()`. Accept confirmed `POST https://api.2easyeng.com/api/client-errors`. Guest prod response was **401**; a dummy Bearer probe was also **401**. Logged-in browser POST was **404**. Those statuses mean ingest is not publicly available on the API host yet. The reporter swallowed them. A backend `error_logs` row was not expected until ingest is deployed on that host.

Accept re-ran `npm test` (**86/86** pass, including 16 `reportClientError` cases) and targeted ESLint on feature-owned files (clean). Repo-wide `npm run lint` still exits 1 on pre-existing issues outside owned paths.

Live browser throws used DevTools / in-page fiber patches only. No source edit and no committed crash route.

- [x] pass — Throwing in a client component produces a `POST` to `/api/client-errors` whose JSON includes `message`, `stack`, `source`, and `url` = the page `window.location.href`.
  - Temporary in-page throw in guest `LessonPlansPage` showed `error.tsx` and POSTed `https://api.2easyeng.com/api/client-errors` with `message`, `stack`, `name`, `source`, `url=http://localhost:3001/lesson_plans`, `keepalive: true`, no `Authorization`. Prod status **401**, swallowed.
  - Observed live `source` was `window-error`, because the still-mounted window listener also saw the React error and 5s dedupe keeps the first `message+stack+url`. `error.tsx` is wired to `source: "app-error"` and `digest` in `useEffect`; compiled `error.js` contains that wiring. Live `app-error` as the surviving POST source was not observed (residual gap).
- [x] pass — Guest crash (no `localStorage` token) still POSTs; request has no `Authorization` header (or the header is omitted). Catalog/login is not required for the POST.
  - Guest `Promise.reject` and `setTimeout` throw on `/lesson_plans` POSTed with `Authorization` omitted. Catalog stayed usable. `/login` was not required.
- [x] pass — Logged-in crash includes `Authorization: Bearer <token>` when the token exists.
  - Existing teacher session on `/lesson_plans`: unhandled rejection POSTed with `Authorization: Bearer …` present (token value not recorded). Prod status **404**, swallowed. Page stayed on the catalog; no `/login` redirect and no toast.
- [x] pass — Failed ingest (endpoint down, 400, 429, 500, or network error) does **not** create a second crash, redirect, toast, or blank screen beyond the original error UI.
  - After guest **401** and logged-in **404**, `/lesson_plans` stayed on screen, no auth toast, no `/login` redirect. Next.js **dev** overlay appeared for the intentional throw; that is local `next dev`, not a reporter failure. Events whose message contains `/api/client-errors` did not POST.
- [x] pass — Guest catalog still opens (`/lesson_plans` browse/search) when the log endpoint is down.
  - Guest `/lesson_plans` showed «Войти» / «Попробовать бесплатно», public «Уроки 2EASY» cards, and search (`FAMILY DINNER`, then `GLOW UP`) both before and after ingest 401s. Guest `/login` loaded («Вход», «Я учитель» / «Я ученик») and the teacher form opened.
- [x] pass — `error.tsx`, `global-error.tsx`, and `ErrorBoundary` still show the same visible copy and retry actions as before.
  - Live `error.tsx`: «Что-то пошло не так», «Не удалось загрузить эту страницу…», «Попробовать снова». Retry restored the catalog.
  - Live `ErrorBoundary` (temporary Header throw): «Что-то пошло не так», «Страница временно недоступна…», «Попробовать снова», «Обновить страницу».
  - `global-error.tsx` copy matches the previous tree: «Что-то пошло не так», «Приложение столкнулось с ошибкой…», «Попробовать снова». Live global-error UI was not mounted (residual gap). Source/`HEAD` wiring only adds the client report call.
- [x] pass — A window `error` or unhandled promise rejection that does not hit a React boundary still POSTs with `source` `window-error` or `unhandledrejection`.
  - Guest `setTimeout` throw → `source: "window-error"`. Guest and logged-in `Promise.reject` → `source: "unhandledrejection"`. Both included page `url`. After `ErrorBoundary` fallback, a later rejection still POSTed `unhandledrejection`, so the layout listener stayed mounted outside the boundary.
- [x] pass — Identical crash repeated within a few seconds does not flood duplicate POSTs (dedupe).
  - Same `Error` instance rejected twice within 5s: **one** POST. Two `Promise.reject(new Error(...))` from the same loop line: **one** POST. Clean Header throw: **one** POST. Different stacks from different call sites are different keys, which matches the locked `message+stack+url` rule.
- [x] pass — Non-regressions: guest catalog/search without login; `getApiUrl()` host selection unchanged; `npm run lint` and `npm test` pass; no GlitchTip/Sentry SDK added.
  - Guest catalog/search without login: pass, as above.
  - Live POSTs used `{getApiUrl()}/client-errors` → `https://api.2easyeng.com/api/client-errors`. `getBaseUrl()` localhost rule is unchanged. Reporter does not call `fetchPostJson` / `checkResponse`.
  - Accept `npm test`: **86/86** pass. Feature-owned ESLint: clean. Repo-wide `npm run lint` remains a pre-existing fail outside owned files, same as automated notes.
  - This feature did not add a GlitchTip/Sentry SDK. The same tree also contains parallel GlitchTip/Sentry work (`@sentry/nextjs`, `captureClientError` beside the reporter). Error UIs still POST `/api/client-errors`; a Sentry envelope is not a substitute.

### Accept-time checks run

```
npm test                                          # 86/86 pass
npx eslint <owned feature files>                  # clean
npm run lint                                      # repo-wide pre-existing fail
curl POST https://api.2easyeng.com/api/client-errors
  guest → 401; dummy Bearer → 401
Browser QA on http://localhost:3001 (2026-12-22)
  logged-in unhandledrejection → POST + Bearer, prod 404, catalog stays
  guest catalog browse/search, guest POST without Authorization, prod 401
  window-error + unhandledrejection + 5s dedupe
  temporary LessonPlansPage throw → error.tsx copy + POST
  temporary Header throw → ErrorBoundary copy + one POST
  rejection after ErrorBoundary fallback still POSTs
  guest /login after ingest failures
  session restored; no crash route committed
```

## Verdict

- **pass**

## Blockers

- none

## Residual gaps

- Prod `POST /api/client-errors` is not live on the API host `getApiUrl()` uses (guest/dummy Bearer **401**, logged-in browser **404**). Swallowed as planned. Re-check a real `error_logs` row after backend deploy.
- Live POST `source` for React/Next UI crashes was `window-error` because the window listener and 5s dedupe won the race. `app-error` / `error-boundary` / `global-error` sources are wired in source and compiled chunks; `global-error.tsx` UI was not shown live.
- Client throws did not include Next.js `digest` (field omitted when absent).
- Repo-wide lint still fails on unrelated pre-existing files.

## Recommendation

- ship (site reporter and wiring). Re-check a live `error_logs` row after `POST /api/client-errors` is deployed on the prod API. Do not reopen implement unless that live check finds a missing POST, guest catalog break, or reporter-driven redirect/toast.
