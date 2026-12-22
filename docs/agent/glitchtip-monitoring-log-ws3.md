# glitchtip-monitoring log — ws3

- workstream: ws3
- plan: `docs/agent/glitchtip-monitoring-plan.md`
- status: done

## Done

- Added `@sentry/nextjs@10.78.2`.
- Added App Router instrumentation, client/server/edge init, error boundary capture.
- Auth context sets Sentry user id/role only.
- API client reports status `>= 500` and network failures.
- Privacy policy mentions internal error monitoring.
- `npm test`: 68 passed.
- `npm run build`: succeeded.

## Files changed

- `package.json`, `package-lock.json`, `next.config.mjs`
- `src/instrumentation.ts`, `src/instrumentation-client.ts`
- `src/sentry.server.config.ts`, `src/sentry.edge.config.ts`, `src/lib/sentry.ts`
- `src/app/error.tsx`, `src/app/global-error.tsx`
- `src/components/ErrorBoundary/index.tsx`
- `src/auth/context/index.tsx`, `src/api/index.tsx`
- `src/app/privacy_policy/page.tsx`

## Not done / blocked

- `npm run lint` still fails on pre-existing errors; new Sentry files did not add lint errors.
- Production site picks up the SDK after the next deploy.

## Notes for review / test

- Guest `/lesson_plans` and `/m/*` were not gated.
