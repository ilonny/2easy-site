# frontend-error-log log — ws2

- workstream: ws2
- plan: `docs/agent/frontend-error-log-plan.md`
- status: done

## Done

- `src/app/error.tsx`: `useEffect` keyed on `error` calls `reportClientError` with `source: "app-error"`, plus `message`, `stack`, `name`, and `digest` (reporter omits empty digest). Existing `console.error` and Russian copy / retry button unchanged. Report runs on the client only, not as an SSR side effect.
- `src/app/global-error.tsx`: same wiring with `source: "global-error"`. This page reports itself because root layout listeners unmount when the global fallback replaces the document.
- `src/components/ErrorBoundary/index.tsx`: `componentDidCatch` calls `reportClientError` with `source: "error-boundary"` and `componentStack` from `errorInfo`. Fallback copy and both buttons unchanged.
- Reporter is fire-and-forget (`reportClientError` returns `void`; not awaited). No new visible text.
- Existing GlitchTip `captureClientError` calls in these three files were left in place.

## Files changed

- `src/app/error.tsx`
- `src/app/global-error.tsx`
- `src/components/ErrorBoundary/index.tsx`
- `docs/agent/frontend-error-log-log-ws2.md`

## Not done / blocked

- none
- Window listeners and `layout.tsx` mount are ws3. Reporter module, tests, and `package.json` stay with ws1.

## Notes for review / test

- Import is `reportClientError` from `@/utils/reportClientError`.
- `error.tsx` / `global-error.tsx` already used `useEffect` for console + GlitchTip; reporting was added to that same effect.
- Digest is passed through; the reporter drops it when missing or blank.
- Did not edit `layout.tsx`, `src/utils/reportClientError.ts`, `package.json`, tests, backend, or other files.
- Visible copy in all three error UIs is unchanged from the pre-ws2 working tree.
