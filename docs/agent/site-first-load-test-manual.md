# site-first-load test notes

- kind: manual
- workstream: (optional)
- plan: `docs/agent/site-first-load-plan.md`

## Commands / checks run

```
Local next dev on http://localhost:3001
curl guest / and /lesson_plans
Browser: guest /lesson_plans, teacher /, Create a lesson, AI modal, support chat
CDP: document preloads, homepage scripts, create-lesson dialog
Chunk scan: .next/static/chunks/app/page.js and layout.js
```

Date: 2026-12-24  
Review: `docs/agent/site-first-load-review.md`  
Automated: `docs/agent/site-first-load-test-automated.md`

## Results

- pass

- Guest `/` HTML 200, `Cache-Control: no-store`, landing copy present, no `I18nLoadingSkeleton`.
- Guest homepage first-load JS (`page.js` / `layout.js`) has no `ExList` / `CreateLessonModalForm` / AI constructor preview. Browser homepage scripts were Next chunks plus lazy Metrika/Mail.ru, not editor chunks.
- Document preloads: logo, webpack, fonts. No Yandex/Mail.ru `rel=preload`. Noscript pixels remain.
- Guest `/lesson_plans` HTML 200, no login wall. Browser guest catalog showed `Войти` / `Попробовать бесплатно`, catalog filters, and lesson cards.
- Teacher session on `/`: landing rendered immediately in EN from bundled dictionaries. Header showed `Create a lesson`.
- `Create a lesson` opened the New lesson modal, including `Create lesson with AI`. AI modal opened.
- Support chat button opened the `2easy Support` panel.
- HTML documents stayed `no-store`. Hashed static cache policy is unchanged in `next.config.mjs` / `tests/htmlDocumentCache.test.ts`.

## Failures / gaps

- Live video-call start + in-app navigation was not completed in this pass. Layout still mounts `VideoCallProvider` and lazy-loads `GlobalVideoCallShell` only while a call is open.
- `/lesson_plans` still first-loads editor chunks via `ProfileLessons` → `CreateLessonModalForm` (review remaining risk, outside ws1 owned paths).
- Guest pages that import `@/components` can still pull `HeaderProfile`; those page chunks do not include `ExList`.
- Local server under test was `next dev`, not production `next start`. Production first-load chunk scan is in automated notes (`/` First Load JS 401 kB, no editor).

## Recommendation

- proceed to `/accept`
