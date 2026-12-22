# frontend-error-log review

Product code was not changed in this review. Inspected site ws1–ws3 files, unit tests, layout wiring, and the locked backend contract.

## Prerequisites

- [x] All required workstream logs present (`frontend-error-log-log-ws1.md`, `frontend-error-log-log-ws2.md`, `frontend-error-log-log-ws3.md`)
- Plan: `docs/agent/frontend-error-log-plan.md`
- Backend contract: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/frontend-error-log-plan.md`

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws1 | `src/utils/reportClientError.ts` POSTs locked JSON to `{getApiUrl()}/client-errors` via runtime `import("@/api")` (no static JSX import). Guest headers omit `Authorization`; non-empty token sends `Bearer`. Primary transport is `fetch` + `keepalive: true`; missing/sync-throw `fetch` falls back to `navigator.sendBeacon` with a JSON `Blob`. Client-only (`window` guard). 5s dedupe on `message+stack+url`. In-flight + ingest-URL skip. Truncation keeps body ≤ 64 KiB. Whole reporter is try/catch and never throws. Does not call `fetchPostJson`, `checkResponse`, or toasts. `tests/reportClientError.test.ts` appended to `package.json` `scripts.test`. Review re-run: `npm test` 86/86 pass. | none | Tests inject `fetch` / `getApiUrl` / token; they do not load the live `@/api` helper. Sync `fetch` throw provides a beacon stub but does not assert the beacon was called. |
| ws2 | `error.tsx` reports `source: "app-error"` (+ `digest`) from `useEffect`. `global-error.tsx` reports itself with `source: "global-error"` from `useEffect` (layout listeners unmount when this UI replaces the document). `ErrorBoundary.componentDidCatch` reports `source: "error-boundary"` and `componentStack`. Reporter is not awaited. Visible copy, retry, and reload buttons match HEAD. `console.error` kept; on the two Next error pages it moved from render into the same client `useEffect` as the report. | none | No component tests for the three UIs. Digest / `componentStack` wiring is source-level only. |
| ws3 | `"use client"` `ClientErrorListener` returns `null`, registers `error` → `window-error` and `unhandledrejection` → `unhandledrejection`, cleans up on unmount, skips events whose filename/message/reason contain `/client-errors`. Mounted in `layout.tsx` as the first `<body>` child, outside `<ErrorBoundary>`. Layout otherwise unchanged (import + mount only). Guest `/lesson_plans` files untouched. | none | No unit tests for the listener. ws3 local check stubbed `fetch`; this review repeated a stubbed localhost probe (see below). |

## Locked contract / wiring (code check)

- **POST target:** `{getApiUrl()}/client-errors` → `{API}/api/client-errors`. Localhost live probe posted to `https://api.2easyeng.com/api/client-errors`. No second host-selection algorithm.
- **Body:** `message` required (fallback `name`, then `"Client error"`). Optional `stack`, `name`, `digest`, `source`, `url`, `componentStack`. Empty optionals omitted. Unknown extra keys not sent. Live window/rejection bodies contained only those locked fields; `url` was `window.location.href`.
- **Guests omit Authorization:** empty/missing token sends only `Content-Type: application/json`. Live probe with `localStorage.token` removed confirmed no `Authorization` header. Token present sends `Authorization: Bearer …`.
- **keepalive / beacon:** live and unit paths use `keepalive: true`. Beacon is fallback when `fetch` is missing or throws synchronously; beacon cannot set Bearer (accepted by the plan). Fetch rejection / non-OK is swallowed and does not retry via beacon.
- **5s dedupe:** key is `message + stack + url`, not `source`. Live probe: identical `Error` dispatched twice as `window-error`, then as `unhandledrejection`, produced one POST.
- **Never throws / no UI side effects:** reporter and listener wrap work in try/catch. Live stubbed ingest `TypeError: Failed to fetch` did not toast, redirect to `/login`, or replace guest-capable catalog UI. `/lesson_plans` stayed on screen.
- **No `fetchPostJson` / `checkResponse` / toasts** in the reporter, listener, or error-UI wiring.
- **Reporter not during SSR:** `reportClientError` returns when `window` is undefined (unit test). `error.tsx` / `global-error.tsx` report from `useEffect`. Listener registers in `useEffect`. `ErrorBoundary.componentDidCatch` is client-only.
- **Listener outside ErrorBoundary:** `<ClientErrorListener />` is a sibling before `<ApiProvider>` / `<ErrorBoundary>`, still under `<body>`. Fallback inside the boundary does not unmount it.
- **`global-error` reports itself:** required because that file replaces `<html>` / `<body>` and drops the layout listener.
- **Guest catalog untouched:** `src/app/lesson_plans/**` not in the feature diff. Catalog browse on `http://localhost:3001/lesson_plans` still rendered during the probe.
- **Error UI copy unchanged** vs HEAD: «Что-то пошло не так» and the existing retry/reload actions on all three surfaces.

## Cross-stream / integration

- ws2/ws3 import `reportClientError` from `@/utils/reportClientError` and do not await it. Sources match the backend enum: `app-error` \| `global-error` \| `error-boundary` \| `window-error` \| `unhandledrejection`.
- Site `getApiUrl()` on localhost still targets the prod API (`NEXT_PUBLIC_BASE_URL`). Live browser E2E that expects a real `error_logs` row needs `POST /api/client-errors` deployed on that host. Backend tree currently has `src/controllers/clientErrors/` and `app.use("/api", clientErrorsRoutes)`; this site review did not POST a real ingest row.
- Working tree also has uncommitted GlitchTip/Sentry work in the same error UI files, `package.json` (`@sentry/nextjs`, `tests/sentryTunnel.test.ts`), `src/api/index.tsx`, and `next.config.mjs`. ws2 left existing `captureClientError` calls in place and sequenced `reportClientError` after them. This review judged the error-log contract only. Testers should confirm a `/api/client-errors` POST, not treat a Sentry envelope as a substitute. If `captureClientError` threw, the following report would be skipped; current `src/lib/sentry.ts` does not wrap that call.
- Plan forbade editing `src/api/index.tsx` / `next.config.mjs` for this feature. Those files are dirty from the parallel Sentry work, not from the error-log owned paths. `getApiUrl()` itself is unchanged.
- In-flight guard drops a second report while the first POST is open, including a different message. That matches the plan’s recurse guard; 5s dedupe still covers repeats after the request finishes.
- Window `error` also fires for some resource load failures. Those can POST `window-error`. Backend IP limit is the flood control.
- Dedupe timestamp is stored before `getApiUrl()` resolves. A failed URL resolve would suppress an identical retry for 5s. Live localhost resolve succeeded.

## Verdict

- ready_for_test

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- Manual: temporary client throw; DevTools `POST /api/client-errors` with `message`, `stack`, `source`, `url`; guest omits `Authorization`; logged-in sends Bearer; ingest down/400/429/500 does not toast, redirect, or blank the catalog; `error.tsx` / `global-error.tsx` / `ErrorBoundary` copy unchanged; window `error` and unhandled rejection POST; identical crash within 5s does not flood; guest `/lesson_plans` without login. Do not treat a missing `error_logs` row as a site bug until ingest is confirmed on the API host `getApiUrl()` uses.
- Blockers: none. Pipeline may continue to tests.
