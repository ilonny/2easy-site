# site-first-load review

## Prerequisites

- [x] All required workstream logs present
- Plan: `docs/agent/site-first-load-plan.md`

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws1 | Guest header lazy-loads `HeaderProfile`; sidebar uses extracted `useOpenCreateLesson`; create-lesson UI is dynamic; layout lazy-loads chat and video shell; pixel `<img>` tags no longer hoist as preloads. Homepage graph no longer includes `ExList` / AI constructor preview. | none | Source tests do not inspect built chunks. Manual: teacher Create lesson from header/sidebar, support chat open, video call survives in-app navigation, cold guest `/` Network tab has no editor chunk. |
| ws2 | `I18nProvider` renders children immediately from bundled dictionaries and loads `/translations` in the background. Skeleton gate and 3.5 s wait are gone. Remote merge path in `remote.ts` is unchanged. | none | Manual: cold `/` with slow `/translations`; EN stored language; backend string overrides after the API returns. |

## Cross-stream / integration

- `package.json` `scripts.test` now includes `tests/siteFirstLoad.test.ts` and `tests/siteFirstLoadI18n.test.ts`. Direct run of those files: 13/13 pass. Treat as integration, not a remaining gap.
- Locale JSON sync is outside ws1/ws2. Bundled `ru`/`en` still load from `src/i18n/config.ts`. No i18n break found in this review.
- Guest `/` HTML (local `next dev`) shows landing copy immediately, with no i18n skeleton. Document head preloads logo/webpack, not Yandex/Mail.ru pixels. Noscript pixels remain.
- Guest `/lesson_plans` returns 200 with no login redirect. Catalog page still mounts `ProfileLessons` for guests (`savedLessons` when `profile.name` is empty).
- **`/lesson_plans` editor payload is a remaining risk, not a plan blocker.** Feature acceptance asks cold guest `/` to skip the exercise editor chunk, and cold guest `/lesson_plans` to keep the public catalog without login. ws1 acceptance is the homepage graph. `src/app/lesson_plans/page.tsx` and `ProfileLessons` were outside ws1. Dev `lesson_plans/page.js` still contains `CreateLessonModalForm`, `AiLessonConstructorPreview`, and `ExList` because `ProfileLessons` statically imports `CreateLessonModalForm`. Catalog first-load editor split needs a later owned-path change if required.
- **`CatalogPageShell` from `@/components` does reintroduce `HeaderProfile` on guest pages, and does not reintroduce the editor.** `src/components/index.ts` still re-exports `HeaderProfile`. Dev `grammar/page.js` and `cards/page.js` include the barrel and `HeaderProfile/index.tsx`. Those page chunks do not include `ExList`. After ws1, `HeaderProfile` dynamic-imports `CreateLessonModalForm`, so the barrel leak adds teacher header chrome, not the exercise editor. Homepage avoids the barrel (`layout` imports `@/components/Header`). This is a remaining first-load risk for barrel guest pages, not a ws1 owned-path miss.
- Layout still mounts `VideoCallProvider` and imports `jitsiSession` helpers. The draggable Jitsi shell loads only while a call is open. Eligible teachers still download the support-chat chunk when the lazy widget mounts, which matches “open chat still works.”
- Working tree also has unrelated board/unscramble/jitsi diffs. This review covers site-first-load only.

## Verdict

- ready_for_test

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- Manual checks should include: guest `/` without editor chunk; guest `/lesson_plans` public catalog; first paint with slow `/translations`; no pixel preloads; teacher Create lesson; support chat; video call across navigation; HTML `no-store`; guest browse stays public.
- Remaining risks to record in test notes: `/lesson_plans` still first-loads editor via `ProfileLessons`; `@/components` barrel still pulls `HeaderProfile` on guest catalog pages.
