# frontend-error-log test notes

- kind: automated
- workstream: (optional)
- plan: `docs/agent/frontend-error-log-plan.md`

## Commands / checks run

```
npm run lint
npm test
npx next lint --file src/utils/reportClientError.ts --file src/app/error.tsx --file src/app/global-error.tsx --file src/app/layout.tsx --file src/components/ErrorBoundary/index.tsx --file src/components/ClientErrorListener/index.tsx
npx eslint src/utils/reportClientError.ts src/app/error.tsx src/app/global-error.tsx src/app/layout.tsx src/components/ErrorBoundary/index.tsx src/components/ClientErrorListener/index.tsx tests/reportClientError.test.ts
npm test   # re-run after tightening the sync-fetch beacon assertion
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-22  
Review: `docs/agent/frontend-error-log-review.md` (`ready_for_test`, blockers none)  
Logs: `docs/agent/frontend-error-log-log-ws1.md`, `docs/agent/frontend-error-log-log-ws2.md`, `docs/agent/frontend-error-log-log-ws3.md`

Review called out one ws1 unit-test gap: the sync `fetch` throw case stubbed `sendBeacon` but did not assert the beacon ran. Tightened `tests/reportClientError.test.ts` so that case now asserts one beacon POST to `{api}/client-errors`. No product code was changed. Remaining review gaps (no component tests for the three error UIs; no unit tests for `ClientErrorListener`; tests inject `getApiUrl` and do not load live `@/api`) stay notes for `/test-manual`. The plan already requires tests not to load `src/api/index.tsx`.

## Results

- pass

### `npm test`

- exit 0
- 86/86 pass, 0 fail (first run and re-run after the beacon assertion)
- Feature coverage in `tests/reportClientError.test.ts` (16 tests):
  - payload requires a non-empty `message` and fills the fallback
  - includes `stack`, `name`, `digest`, `source`, `url`, `componentStack` when provided
  - omits empty optional fields
  - guest POST omits `Authorization` and uses `keepalive`
  - token present sends `Authorization: Bearer …`; empty token is treated as a guest
  - URL is `{api}/client-errors`
  - identical message+stack+url within 5s is skipped; after the window, or with a different url, it sends again
  - `fetch` reject / throw / non-OK: `reportClientError` does not throw
  - sync `fetch` throw now asserts `sendBeacon` was called
  - missing `fetch` falls back to `sendBeacon`
  - ingest URL / in-flight guard does not recurse
  - oversized strings are truncated under 64 KiB; stringify failure skips send
  - SSR / missing `window` does not send
  - reporter source does not statically import the JSX api module
- `package.json` `scripts.test` includes `tests/reportClientError.test.ts`
- Non-feature suite still included: tables, catalog, marathons, tariffs, create-student, sentry tunnel

### `npm run lint`

- exit 1 (repo-wide, pre-existing)
- 487 errors, 68 warnings, 135 files with issues
- Feature-owned files have no ESLint errors or warnings:
  - `src/utils/reportClientError.ts`
  - `src/app/error.tsx`
  - `src/app/global-error.tsx`
  - `src/app/layout.tsx`
  - `src/components/ErrorBoundary/index.tsx`
  - `src/components/ClientErrorListener/index.tsx`
  - `tests/reportClientError.test.ts`
- Targeted `npx next lint --file …` and `npx eslint` on those paths: clean
- `src/api/index.tsx` still reports 5× `@typescript-eslint/no-explicit-any`. That file is outside this feature’s owned paths; the review attributed the dirty tree to parallel Sentry work. `getApiUrl()` itself is unchanged.

Unrelated pre-existing lint (editor, board, lessons, speaking games, catalog pages, `withLogin`, and similar) is outside this feature. Per prior site automated notes, lint fails this feature only if owned feature files have new errors. Changed owned files are clean, so repo-wide lint is a note, not a feature fail.

## Failures / gaps

- No `npm test` failures.
- Feature-owned lint: clean.
- Review nits still open for manual QA, not automated blockers:
  - no component tests for `error.tsx`, `global-error.tsx`, or `ErrorBoundary` (digest / `componentStack` wiring is source-level)
  - no unit tests for `ClientErrorListener` (`window-error` / `unhandledrejection`)
  - unit tests inject `fetch` / `getApiUrl` / token and do not load live `@/api` (plan requirement)
  - live browser POST, guest omit-Authorization, ingest-down catalog, and unchanged error copy belong to `/test-manual`
  - localhost `getApiUrl()` talks to the prod API; a missing `error_logs` row is not a site unit-test fail until ingest is confirmed on that host

## Recommendation

- proceed to `/accept` (after `/test-manual`)
