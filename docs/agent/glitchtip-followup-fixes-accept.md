# glitchtip-followup-fixes accept

## Prerequisites

- [x] Logs for required workstreams
- [x] Review present
- [x] Automated test notes
- [x] Manual test notes

## Feature acceptance

- [x] pass — extension stack/filename is not sent; first-party errors still are
- [x] pass — local POST `/monitoring` with a site envelope reaches GlitchTip (200); foreign project is 400
- [x] pass — `VideoPlayer` and `MainPageInfoBlock` catch `play()` rejection
- [x] pass — local `/` and `/lesson_plans` are `no-store`; deploy still keeps hashed static; ChunkLoadError recovery reports then reloads once
- [x] pass — unpinned lesson Header no longer observes while writing `--site-header-h: 0px`; `scrollbar-gutter: stable` is on; loop messages stay reportable
- [x] pass — window errors without stack send filename/lineno
- [x] pass — `npm test` 138/138
- [x] pass — guest `/lesson_plans` still browses without login

Production cache headers, GlitchTip site project, and live error volume change only after deploy.

## Verdict

- **pass**

## Blockers

- none

## Recommendation

- ship after backend deploy, then site deploy
