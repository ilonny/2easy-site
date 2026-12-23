# glitchtip-followup-fixes log — ws5

- workstream: ws5
- plan: `docs/agent/glitchtip-followup-fixes-plan.md`
- status: done

## Done

- Root layout exports `dynamic = "force-dynamic"` and `revalidate = 0`.
- `next.config.mjs` sets document `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` for `/` and app routes, excluding `/_next/static`, `/_next/image`, `/api/`, and `/monitoring`.
- Deploy still excludes `.next/static` from `rsync --delete` and syncs hashed static files without `--delete`.
- `ChunkLoadRecovery` reports ChunkLoadError / CSS chunk failures, then reloads once per tab via `sessionStorage`.
- Recovery treats `/_next/static` filenames as chunk failures only for parse/load errors (`SyntaxError`, empty resource error, Unexpected token). First-party runtime errors from hashed bundles stay on the page and remain reportable.
- Guest `/` and `/lesson_plans` stay client routes without a login wall.

## Files changed

- `src/app/layout.tsx`
- `next.config.mjs`
- `src/components/ChunkLoadRecovery/index.tsx`
- `tests/chunkLoadRecovery.test.ts`
- `tests/htmlDocumentCache.test.ts`
- `docs/agent/glitchtip-followup-fixes-log-ws5.md`

## Not done / blocked

- `package.json` registration is ws7.
- Live production HTML cache headers change only after site deploy.
- VPS nginx was not edited.

## Notes for review / test

- Reload happens after `reportClientError` + flush, at most once per tab.
- ChunkLoadError is not ignore-listed in `reportClientError`, `ClientErrorListener`, or Sentry `beforeSend`.
- If production `/` still returns year-long `s-maxage` after deploy, nginx/proxy HTML cache needs an ops follow-up.
