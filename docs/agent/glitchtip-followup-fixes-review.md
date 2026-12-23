# glitchtip-followup-fixes review

## Prerequisites

- [x] All required workstream logs present
- Plan: `docs/agent/glitchtip-followup-fixes-plan.md`
- Logs: `docs/agent/glitchtip-followup-fixes-log-ws2.md` … `ws7.md`
- Backend plan/log: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/glitchtip-followup-fixes-plan.md`

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws2 | Client listener, reporter, and Sentry `beforeSend` skip extension stack/filename URLs only. Window errors without `error.stack` send filename/lineno/colno. First-party errors stay reported. | none | Listener coverage is source + helper tests, not a live browser throw. |
| ws3 | `VideoPlayer` and `MainPageInfoBlock` catch `play()` rejection and keep paused UI. | none | Source-read tests; no iPad playback. |
| ws4 | `/monitoring` forwards the validated envelope key as `sentry_key` and `X-Sentry-Auth`. Other projects/keys stay 400. | none | Helper tests; live GlitchTip 200 needs deploy. |
| ws5 | Document routes are force-dynamic / no-store. Hashed static retention stays. Chunk recovery reports then reloads once. `/_next/static` filename alone does not reload on ordinary runtime errors. | none | Production HTML `s-maxage` can be confirmed only after deploy. |
| ws6 | Unpinned lesson/editor Header publishes `0px` without observing. `scrollbar-gutter: stable` and rounded banner/header heights reduce subscription measure loops. Loop messages stay reportable. | none | Local `:3001` hung, so live lesson/subscription repro was not done in implement. |
| ws7 | `npm test` registers the three new test files. | none | none |

## Cross-stream / integration

- Extension skip is on both site and backend. First-party messages that merely mention `M_ID` or an extension stay reported.
- Chunk recovery and ClientErrorListener both report; ingest dedupe covers the duplicate window. Recovery does not ignore ChunkLoadError.
- Guest `/lesson_plans` was not gated.
- `next.config.mjs` document matcher excludes `/_next/static`. Confirm live hashed assets stay cacheable after deploy.

## Verdict

- ready_for_test

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- If live `/` still returns year-long `s-maxage` after deploy, that is an ops Cache-Control follow-up, not an ingest ignore.
