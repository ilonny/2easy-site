# frontend-error-log log — ws3

- workstream: ws3
- plan: `docs/agent/frontend-error-log-plan.md`
- status: done

## Done

- Added `"use client"` component `src/components/ClientErrorListener/index.tsx`. It returns `null`, registers `window` `error` and `unhandledrejection` in `useEffect`, and removes both listeners on unmount.
- `error` reports `source: "window-error"`. `unhandledrejection` reports `source: "unhandledrejection"`. Calls `reportClientError` from `@/utils/reportClientError` and does not await it.
- Non-Error `event.error` uses `event.message`, then `String(event.error)`, then `"Client error"`. Non-Error rejection `reason` uses `String(reason)`, then `"Unhandled rejection"`. Error values pass `message`, `stack`, and `name`.
- Page `url` is left to the reporter (`window.location.href`).
- Events whose filename, message, error, or rejection reason contain `/client-errors` are ignored. The reporter ingest guard still applies.
- Mounted `<ClientErrorListener />` in `src/app/layout.tsx` as the first child of `<body>`, outside `<ErrorBoundary>`. Layout change is a one-line import plus that mount. Providers and scripts were not reordered.
- Local check on `http://localhost:3001/lesson_plans`: catalog still renders. With `fetch` stubbed, a window error POSTed `source: "window-error"` and an unhandled string rejection POSTed `source: "unhandledrejection"`, both with `url` = the page href. Events mentioning `/client-errors` did not POST.

## Files changed

- `src/components/ClientErrorListener/index.tsx`
- `src/app/layout.tsx`
- `docs/agent/frontend-error-log-log-ws3.md`

## Not done / blocked

- none
- Error UI wiring (`error.tsx`, `global-error.tsx`, `ErrorBoundary`) is ws2 and was not edited here.

## Notes for review / test

- Listener stays mounted when `ErrorBoundary` shows fallback because it sits outside that boundary, still under `<body>`.
- `global-error.tsx` replaces the document, so this layout listener unmounts; that path is covered by ws2 self-reporting.
- Did not edit the reporter, error UI files, `package.json`, tests, backend, or other files.
- `npx eslint src/components/ClientErrorListener/index.tsx src/app/layout.tsx` passed. Full-repo `npm run lint` still reports pre-existing issues in unrelated files.
