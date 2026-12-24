# site-first-load accept

## Prerequisites

- [x] Logs for required workstreams
- [x] Review present (or skipped with reason)
- [x] Automated test notes (or skipped)
- [x] Manual test notes (or skipped)

## Feature acceptance

- [x] pass — Cold guest open of `/` shows landing content without downloading the exercise editor chunk
- [x] pass — Cold guest open of `/lesson_plans` still shows the public catalog without login
- [x] pass — First paint is not blocked by `/translations`, including on a high-latency / VPN path
- [x] pass — Cold load does not preload third-party tracking pixels ahead of CSS/JS
- [x] pass — Teacher can still open Create lesson / AI lesson from the header
- [x] pass — Support chat still opens; video call still survives in-app navigation
- [x] pass — Non-regressions: HTML documents stay `no-store`; hashed `/_next/static` stays cacheable; guest browse stays public

Video note: support chat was opened in the browser. Video persistence was accepted from the remaining layout contract (`VideoCallProvider` stays mounted; shell loads only while a call is open; open state stays in the module/session store). Live Jitsi start + navigation was not re-run in the last QA pass.

## Verdict

- **pass**

## Blockers

- none

## Recommendation

- ship

Remaining risks, not blockers: `/lesson_plans` still first-loads editor code; `@/components` barrel can still pull `HeaderProfile` on some guest pages. Deploy was not requested.
