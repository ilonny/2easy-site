# frontend-error-log log — ws1

- workstream: ws1
- plan: `docs/agent/frontend-error-log-plan.md`
- status: done

## Done

- Added `src/utils/reportClientError.ts`: client-only, fire-and-forget `reportClientError(input)` that never throws.
- POSTs locked JSON to `{getApiUrl()}/client-errors` with `Content-Type: application/json` and `keepalive: true`. Production resolves the base URL through a runtime `import("@/api")` so the unit-tested module does not statically load `src/api/index.tsx`.
- Optional `Authorization: Bearer <token>` when a non-empty token exists (`getTokenFromLocalStorage` via runtime `import("@/auth/utils")`, with a `localStorage` fallback). Guests omit the header.
- If `fetch` is missing or throws synchronously, falls back to `navigator.sendBeacon` with a JSON `Blob`. Fetch rejection and non-OK status are ignored.
- Empty `message` falls back to `name`, then `"Client error"`. Optional empty fields are omitted. `url` is `window.location.href`.
- 5s dedupe on `message + stack + url`. In-flight guard plus skip when message/stack/name/url contains `/api/client-errors` or `/client-errors`.
- Truncates `message`/`stack`/`componentStack`/`url`/`digest`/`name` to the plan caps and keeps serialized JSON ≤ 64 KiB. Stringify failure skips the send.
- Added `tests/reportClientError.test.ts` in the existing `node:test` + `assert` style and appended it to `package.json` `scripts.test`.
- `npm test`: 86/86 pass.

## Files changed

- `src/utils/reportClientError.ts`
- `tests/reportClientError.test.ts`
- `package.json`
- `docs/agent/frontend-error-log-log-ws1.md`

## Not done / blocked

- none
- ws2 / ws3 wiring (`error.tsx`, `global-error.tsx`, `ErrorBoundary`, window listener, `layout.tsx`) is out of this stream.

## Notes for review / test

- Tests inject `fetch`, clock, `getApiUrl`, token reader, and page URL. They do not load `src/api/index.tsx` and do not hit a live ingest.
- Call sites should import `reportClientError` from `@/utils/reportClientError` and must not `await` it. Optional second `deps` argument is for unit tests only.
- `flushReportClientError` / `resetReportClientErrorState` are test helpers.
- Did not edit error UI files, `layout.tsx`, `src/api/index.tsx`, `next.config`, or backend.
