# glitchtip-followup-fixes log — ws2

- workstream: ws2
- plan: `docs/agent/glitchtip-followup-fixes-plan.md`
- status: done

## Done

- Skip client/SDK reports when `stack` or `ErrorEvent.filename` contains `chrome-extension://`, `moz-extension://`, `safari-extension://`, or `safari-web-extension://` (case-insensitive). Message text is not used for the skip (`M_ID`, MetaMask, or the words `chrome-extension` in a first-party message stay reportable).
- Applied the skip in `ClientErrorListener` (window `filename` + error/rejection stack), `reportClientError` (payload `stack`), and Sentry `beforeSend` (exception/thread frame `filename` / `abs_path`, plus original `Error.stack`).
- When a window `ErrorEvent` has no usable `error.stack`, the listener builds `stack` from `filename` / `lineno` / `colno` and still reports first-party events.
- Kept the existing ingest-path self-report guard in the listener and reporter.
- First-party ChunkLoadError, ResizeObserver, SyntaxError, and NotSupportedError stay reportable.
- Extended `tests/reportClientError.test.ts`. Did not add a new test file, so ws7 does not need to register one for this stream.
- `npm test`: exit 0, 122 pass, 0 fail. Owned files lint clean (`npx next lint --file` on the four owned source/test paths).

## Files changed

- `src/components/ClientErrorListener/index.tsx`
- `src/utils/reportClientError.ts`
- `src/lib/sentry.ts`
- `tests/reportClientError.test.ts`
- `docs/agent/glitchtip-followup-fixes-log-ws2.md`

## Not done / blocked

- none
- Did not edit `layout.tsx`, `package.json`, or other streams' files.

## Notes for review / test

- Shared helper `isBrowserExtensionOrigin` lives in `src/utils/reportClientError.ts`. Sentry `beforeSend` imports `isExtensionOriginSentryEvent` from that module and returns `null` for extension-origin events.
- Backend ingest still drops extension **stacks** and has no `filename` field. The site now puts Safari-style `filename:lineno:colno` into `stack` when `error.stack` is missing, so ingest can drop extension filenames that were copied into that synthetic stack.
- Listener tests are source-read plus helper/unit coverage inside `tests/reportClientError.test.ts` (already listed in `package.json`). No `tests/clientErrorListener.test.ts` was added.
- Tests do not print DSNs, public keys, or tokens.
- Guest `/lesson_plans` browse was not changed.
