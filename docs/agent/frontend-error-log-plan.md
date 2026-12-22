# frontend-error-log plan

**Slug:** `frontend-error-log`

**Repo:** `2easy-site`

**Backend contract (locked, do not invent a different API):**  
`/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/frontend-error-log-plan.md`

Cross-repo order: **backend ingest first**, then this site wiring. The backend plan is the source of truth for method, path, auth, body, and status codes. This site plan only consumes that contract.

Localhost (`next dev -p 3001`) already sends API traffic to **prod** via `getApiUrl()` → `NEXT_PUBLIC_BASE_URL`. The reporter must use that same helper. Live browser E2E against a real row in `error_logs` needs the backend `POST /api/client-errors` route deployed on the API host the site is talking to. Site unit tests mock `fetch` and do not require a live ingest.

## Goal

When the website hits a frontend error, POST a log to the backend so production crashes stay visible after Next.js `compiler.removeConsole: true` strips `console.error`. Guest catalog pages must keep working if the ingest endpoint is down, slow, or returns 400/429.

## Verified current behavior

Checked in this repo (do not treat prior notes as source of truth):

- `src/app/error.tsx` — Next.js route error UI. `"use client"`. Logs with `console.error("[app/error]", error)` during render. Copy: «Что-то пошло не так». Receives `error.digest`.
- `src/app/global-error.tsx` — root fallback. `"use client"`. Logs with `console.error("[app/global-error]", error)`. Replaces `<html>` / `<body>`, so root `layout.tsx` (and any listener mounted there) is unmounted.
- `src/components/ErrorBoundary/index.tsx` — class boundary. `componentDidCatch` only `console.error("[ErrorBoundary]", error, errorInfo)`. Fallback copy stays as today.
- `src/app/layout.tsx` — server component. Wraps app chrome and `{children}` in `ErrorBoundary`. Header / footer / providers sit **inside** that boundary. There is no `window` `error` / `unhandledrejection` listener.
- Nesting that matters for `source`:
  - Page / nested route throw → Next.js `error.tsx` (`app-error`) is the nearest boundary.
  - Throw in root layout chrome (`Header`, `Footer`, providers) → custom `ErrorBoundary` (`error-boundary` + `componentStack`).
  - Throw that breaks the root layout / `error.tsx` itself → `global-error.tsx` (`global-error`). When this UI is showing, layout listeners are gone, so `global-error.tsx` must report itself.
  - Event handlers, `setTimeout`, rejected promises → React boundaries do not catch these; only `window` listeners will.
- `next.config.mjs`: `compiler.removeConsole: true` (always on in this file, including production builds). `reactStrictMode: false`.
- API helper: `src/api/index.tsx`. `getApiUrl()` → `{getBaseUrl()}/api`. Paths passed to helpers are like `/client-errors`. Localhost / `127.0.0.1` uses `NEXT_PUBLIC_BASE_URL` (prod API), not a local backend. `.ru` / `.com` / IP hosts follow the existing `getBaseUrl()` rules.
- `fetchPostJson` is the wrong transport for this feature: no `keepalive`, no `sendBeacon`, and `isSecure` would send `Authorization: Bearer ${token || ""}` even for guests. `checkResponse` redirects on 401 and toasts. The reporter must **not** call `fetchPostJson`, `checkResponse`, or toast.
- Token: `getTokenFromLocalStorage()` reads `localStorage.token`. SSR-safe (`window` guard).
- No existing client-error reporter, `keepalive`, or `sendBeacon` usage.
- Tests: `npm test` runs `node --experimental-strip-types --test` on an explicit file list in `package.json`. Tests import relative `.ts` paths. They cannot load `src/api/index.tsx` (JSX + `"use client"`).
- Guest catalog: `/lesson_plans` and public browse must stay available without login. This task does not change catalog pages or guest fetch helpers.
- Backend `src/` does **not** yet contain `client-errors` (plan locked, implementation not in tree at planning time). Site code still targets the locked contract.

## Scope

Site only:

- Small reporter module that POSTs the locked JSON body
- Base URL via existing `getApiUrl()` (path `/client-errors` → `{API}/api/client-errors`)
- `fetch` with `keepalive: true`; `navigator.sendBeacon` fallback
- Optional `Authorization: Bearer <token>` when `localStorage` token exists; omit the header for guests
- Fire-and-forget: never block UI, never throw from the reporter, never recurse if the report request itself fails
- Dedupe identical `message` + `stack` + `url` for a few seconds (lock **5 seconds**)
- Wire `error.tsx` (`app-error`), `global-error.tsx` (`global-error`), `ErrorBoundary` (`error-boundary` + `componentStack`)
- Window `error` (`window-error`) and `unhandledrejection` (`unhandledrejection`)
- Capture `window.location.href` as `url`
- Keep visible error UI copy unchanged
- Unit tests for payload / dedupe / swallow-failure; extend the existing `npm test` file list
- Workstream logs under `docs/agent/`

## Out of scope

- GlitchTip / Sentry
- Mobile app
- Backend implementation, schema, rate limit, or contract changes
- Fixing the matching-exercise crash (or any other product crash)
- Changing error page design or visible copy unless a wiring change forces a no-op move of `console.error`
- Guest catalog endpoint or page changes
- Permanent “throw test” route
- `.env*`, secrets, `node_modules`

## Locked API contract (consume as-is)

Read the backend plan. Summary the site must follow:

- `POST {getApiUrl()}/client-errors` i.e. `{API}/api/client-errors`
- `Content-Type: application/json`
- Public. Optional `Authorization: Bearer <token>` from `localStorage`. Invalid token is a backend concern; the client still sends the token if present and **ignores** 400 / 401 / 404 / 429 / 5xx / network errors.
- Body (all optional except `message`):

| field | site value |
|-------|------------|
| `message` | required, non-empty string after trim |
| `stack` | error stack if present |
| `name` | error name if present |
| `digest` | Next.js `error.digest` when the handler has it |
| `source` | `app-error` \| `global-error` \| `error-boundary` \| `window-error` \| `unhandledrejection` |
| `url` | `window.location.href` |
| `componentStack` | React `errorInfo.componentStack` from `ErrorBoundary` only |

- Unknown extra keys: do not send.
- Client must ignore failures and never throw from the reporter.
- Keep serialized JSON under the backend **64 KiB** cap by truncating long `stack` / `componentStack` / `message` on the client if needed. Truncation must not throw.

Do **not** POST a different path, wrap the body, or require auth.

## Reporter behavior (locked for implementers)

Module: `src/utils/reportClientError.ts` (plain `.ts`, no JSX).

Public surface (names may vary slightly; behavior may not):

- `reportClientError(input)` — fire-and-forget. Returns `void`. Never throws. Never returns a rejected promise to callers. Callers must not `await` it in a way that blocks render.
- Pure helpers exported for tests: payload build + dedupe key / window check.

Rules:

1. **Client only.** If `typeof window === "undefined"`, return immediately.
2. **URL.** Always set `url` to `window.location.href` when building the payload (caller may omit it).
3. **Message.** If `message` is missing or empty after trim, use `name`, then `"Client error"`, so the backend does not 400.
4. **Transport.** Prefer `fetch(url, { method: "POST", headers, body, keepalive: true })`. Do not use `fetchPostJson`. If `fetch` is missing or throws synchronously, fall back to `navigator.sendBeacon` with a JSON `Blob`. `sendBeacon` cannot set `Authorization`; a beacon without the header is acceptable rather than dropping the log. Ignore beacon `false` / exceptions.
5. **Auth header.** If `getTokenFromLocalStorage()` returns a non-empty token, set `Authorization: Bearer <token>`. Guests: omit `Authorization` entirely (do not send `Bearer `).
6. **Base URL.** Resolve with the existing `getApiUrl()` helper so localhost still hits `NEXT_PUBLIC_BASE_URL`. Do **not** copy a second host-selection algorithm. Do **not** statically import `src/api/index.tsx` from a module that `npm test` loads (JSX). Allowed: runtime `import("@/api")` inside the send path, or injected `getApiUrl` in tests. Tests inject URL / token / `fetch`.
7. **Non-blocking.** Do not `await` the POST in React render, `componentDidCatch`, or window handlers. Kick off the request and return.
8. **Swallow failures.** Wrap the whole reporter in `try/catch`. `fetch` rejection, non-OK status, JSON errors, `localStorage` throws (private mode): ignore. Do not `console.error` from the reporter in a way that could recurse; production strips console anyway. Optional dev-only logging is fine if it cannot call the reporter.
9. **No recurse.** A module-level `reporting` (or equivalent) guard: if a report is already in flight **or** the current error is from the ingest request, skip. Also skip if `message` / `stack` / failed request URL contains `/api/client-errors` or `/client-errors`. The reporter must not call itself from its own `catch`.
10. **Dedupe.** Key = `message + "\\n" + (stack || "") + "\\n" + url`. If the same key was sent in the last **5 seconds**, skip. Different `source` for the same crash still counts as duplicate (ErrorBoundary + window, or double invoke). Different page URL is a new event.
11. **Payload size.** Truncate `message`, `stack`, `componentStack` so `JSON.stringify(body)` stays ≤ 64 KiB. Suggested caps: message 4_000, stack 32_000, componentStack 8_000, url 1_024, digest 255, name 255. Never throw if stringify fails; skip the send.

Call sites:

- Keep existing `console.error` lines (dev still useful).
- `error.tsx` / `global-error.tsx`: report from `useEffect` keyed on `error` (these components can SSR; `window` / `localStorage` are client-only). Pass `source`, `digest`, `message`, `stack`, `name`.
- `ErrorBoundary.componentDidCatch`: report with `source: "error-boundary"` and `componentStack: errorInfo.componentStack`.
- Window listener client component: `window.addEventListener("error", …)` → `window-error`; `unhandledrejection` → `unhandledrejection`. Coerce non-Error `reason` / `event.error` to a message (`event.message`, `String(reason)`, `"Unhandled rejection"`). Mount the listener **outside** `ErrorBoundary` in `src/app/layout.tsx` so it stays alive when the boundary shows fallback. Cleanup listeners on unmount.
- Do not change visible fallback copy, buttons, or layout of the three error UIs.

## Risks

- Using `fetchPostJson` / `checkResponse` → 401 redirect, toasts, or empty `Bearer` for guests. Mitigation: dedicated reporter + raw `fetch`.
- Static import of `@/api` (`src/api/index.tsx`) in the unit-tested module → `npm test` fails on JSX. Mitigation: runtime import or injected helper; tests never load `index.tsx`.
- Hardcoding prod host instead of `getApiUrl()` → localhost / `.ru` / IP site report to the wrong API. Mitigation: same helper as the rest of the site.
- Reporting during render in `error.tsx` → SSR / double fire. Mitigation: `useEffect` + 5s dedupe.
- Listener mounted inside `ErrorBoundary` → unmounts on fallback, later window errors lost. Mitigation: mount outside the boundary.
- `global-error.tsx` replaces the document → layout listener gone. Mitigation: `global-error.tsx` reports itself.
- Report request failure surfaces as `unhandledrejection` → second crash / loop. Mitigation: swallow + ingest-URL skip + in-flight guard.
- `sendBeacon` + `application/json` cross-origin may fail CORS; beacon cannot send Bearer. Mitigation: `fetch` + `keepalive` is primary; beacon is fallback only; failures ignored.
- Oversized stack → backend 400, log lost. Mitigation: client truncation under 64 KiB.
- Ingest 404 while backend is not deployed, or prod API down → reporter must no-op; guest `/lesson_plans` still opens.
- Duplicate posts from overlapping handlers. Mitigation: dedupe on message+stack+url, not on `source`.
- Accidental UI copy edits while wiring `useEffect`. Mitigation: owned-path review; copy strings stay byte-identical.

## Workstreams

Owned paths do not overlap. Implement **ws1 first**. After ws1, **ws2 and ws3 may run in parallel**. Do not edit backend, mobile, catalog pages, `src/api/index.tsx`, or `next.config.mjs`.

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws1 | Reporter module, payload/dedupe, unit tests | `src/utils/reportClientError.ts`, `tests/reportClientError.test.ts`, `package.json`, `docs/agent/frontend-error-log-log-ws1.md` | — | POSTs locked JSON to `{getApiUrl()}/client-errors`; optional Bearer; `fetch` keepalive + beacon fallback; 5s dedupe; never throws; `npm test` includes the new file and passes |
| ws2 | Wire React / Next error UIs | `src/app/error.tsx`, `src/app/global-error.tsx`, `src/components/ErrorBoundary/index.tsx`, `docs/agent/frontend-error-log-log-ws2.md` | ws1 | `app-error` / `global-error` / `error-boundary` (+ `componentStack`, `digest` when present); visible copy unchanged; report does not run as an SSR side effect |
| ws3 | Window listeners + root mount | `src/components/ClientErrorListener/index.tsx`, `src/app/layout.tsx`, `docs/agent/frontend-error-log-log-ws3.md` | ws1 | `window-error` and `unhandledrejection` POST with page `url`; listener stays mounted when `ErrorBoundary` shows fallback; layout otherwise unchanged |

### ws1 notes

- Add `src/utils/reportClientError.ts` with the locked reporter behavior above.
- Export pure helpers used by tests (payload builder, dedupe). Inject `fetch`, clock, `getApiUrl`, and token reader in tests.
- Resolve production URL through existing `getApiUrl()` without a static import of `src/api/index.tsx` in the test graph.
- Read token with `getTokenFromLocalStorage` from `@/auth/utils` (plain TS) or an injected getter.
- Add `tests/reportClientError.test.ts` in the existing `node:test` + `assert` style:
  - payload requires non-empty `message`; fills fallback message
  - includes `stack`, `name`, `digest`, `source`, `url`, `componentStack` when provided
  - omits empty optional fields
  - guest payload / headers: no `Authorization`
  - token present: `Authorization: Bearer …`
  - URL is `{api}/client-errors` (mocked `getApiUrl`)
  - identical message+stack+url within 5s is skipped; after the window, or with a different url, it sends again
  - `fetch` reject / throw / non-OK: `reportClientError` does not throw
  - ingest URL / in-flight guard does not recurse
  - oversized strings are truncated; stringify failure skips send
- Append `tests/reportClientError.test.ts` to `package.json` `scripts.test`. Do not change other scripts.
- Do not edit error UI files, `layout.tsx`, or add the window listener in this stream.
- Run `npm test`.

### ws2 notes

- Import `reportClientError` from `@/utils/reportClientError`.
- `src/app/error.tsx`: `useEffect` → `source: "app-error"`, include `digest` when `error.digest` is set. Keep the existing `console.error` and the current Russian copy / retry button.
- `src/app/global-error.tsx`: same with `source: "global-error"`. This file must report on its own because layout listeners unmount.
- `src/components/ErrorBoundary/index.tsx`: in `componentDidCatch`, call reporter with `source: "error-boundary"` and `componentStack`. Keep fallback copy and both buttons.
- Do not `await` the reporter. Do not add new visible text.
- Do not edit `layout.tsx`, the reporter module, `package.json`, or tests.

### ws3 notes

- Add `"use client"` component `src/components/ClientErrorListener/index.tsx` that returns `null`, registers `error` and `unhandledrejection` in `useEffect`, and calls `reportClientError`.
- Ignore events that are clearly the ingest request failing (URL / message contains `/client-errors`). Rely on the reporter guard as well.
- In `src/app/layout.tsx`, mount `<ClientErrorListener />` **outside** `<ErrorBoundary>` (still under `<body>`). A one-line import + mount is the only layout change. Do not reorder providers or scripts.
- Do not edit error UI files, the reporter module, `package.json`, or tests.

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`). Use a temporary local throw in a client component; do not commit a crash route. Confirm the POST in DevTools Network (and a backend `error_logs` row when ingest is available on the API host `getApiUrl()` points at).

- [ ] Throwing in a client component produces a `POST` to `/api/client-errors` whose JSON includes `message`, `stack`, `source`, and `url` = the page `window.location.href`.
- [ ] Guest crash (no `localStorage` token) still POSTs; request has no `Authorization` header (or the header is omitted). Catalog/login is not required for the POST.
- [ ] Logged-in crash includes `Authorization: Bearer <token>` when the token exists.
- [ ] Failed ingest (endpoint down, 400, 429, 500, or network error) does **not** create a second crash, redirect, toast, or blank screen beyond the original error UI.
- [ ] Guest catalog still opens (`/lesson_plans` browse/search) when the log endpoint is down.
- [ ] `error.tsx`, `global-error.tsx`, and `ErrorBoundary` still show the same visible copy and retry actions as before.
- [ ] A window `error` or unhandled promise rejection that does not hit a React boundary still POSTs with `source` `window-error` or `unhandledrejection`.
- [ ] Identical crash repeated within a few seconds does not flood duplicate POSTs (dedupe).
- [ ] Non-regressions: guest catalog/search without login; `getApiUrl()` host selection unchanged; `npm run lint` and `npm test` pass; no GlitchTip/Sentry SDK added.

## Next

- Wait for user approval of this plan
- Then continue in the same Agent chat: `/implement ws1`, then `/implement ws2` and `/implement ws3` (ws2 and ws3 paths do not overlap)
- `/feature-review`
- `/test-automated` + `/test-manual`
- Stop on blockers
- `/accept`
