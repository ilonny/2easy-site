# site-first-load log — ws1

- workstream: ws1
- plan: `docs/agent/site-first-load-plan.md`
- status: done

## Done

- Guest header no longer statically imports `HeaderProfile`. `HeaderProfile` loads with `next/dynamic` only after a signed-in profile is present. Guest Login / Try free stay on the first-load header.
- Extracted `useOpenCreateLesson` to `src/components/HeaderProfile/useOpenCreateLesson.ts`. `SIdeBar` imports that light module instead of the HeaderProfile/editor graph.
- `HeaderProfile` lazy-loads `CreateLessonModalForm` when create-lesson is opened, so teacher chrome does not pull `ExList` / AI constructor preview until needed. Create lesson still opens from the header and sidebar.
- Root layout lazy-loads support chat for eligible teachers and the global video-call shell only while a call is open. `VideoCallProvider` stays mounted so an open call still survives in-app navigation via the persistent Jitsi host.
- Layout imports `Header` from `@/components/Header` instead of the `@/components` barrel, which also re-exports `HeaderProfile`.
- Noscript Yandex / Mail.ru pixels are emitted as inner HTML so React Float no longer adds `<link rel="preload" as="image">` for those counters. Pixel scripts themselves are unchanged (`lazyOnload`).
- Added `tests/siteFirstLoad.test.ts` with source/import assertions in the existing node test style.
- Production build of `/` first-load JS is 401 kB. Local homepage HTML no longer preloads Yandex/Mail.ru pixels. Homepage first-load chunks do not contain `ExList` / AI constructor preview. HTML documents remain `no-store`.

## Files changed

- `src/components/Header/index.tsx`
- `src/components/HeaderProfile/index.tsx`
- `src/components/HeaderProfile/useOpenCreateLesson.ts`
- `src/components/SIdeBar/index.tsx`
- `src/app/layout.tsx`
- `src/components/SupportChat/index.tsx`
- `src/components/SupportChat/LazySupportChatWidget.tsx`
- `src/components/VideoCall/index.tsx`
- `src/components/VideoCall/LazyGlobalVideoCallShell.tsx`
- `tests/siteFirstLoad.test.ts`
- `docs/agent/site-first-load-log-ws1.md`

## Not done / blocked

- Integration: `package.json` `scripts.test` lists test files explicitly and does not include `tests/siteFirstLoad.test.ts`. Orchestrator should add that path so `npm test` runs the new file. This workstream did not edit `package.json`.
- Integration: guest `/lesson_plans` still first-loads editor chunks (`9925-*.js`, `3060-*.js` contain `ExList`). `src/app/lesson_plans/page.tsx` statically imports `ProfileLessons`, which statically imports `CreateLessonModalForm`. Those paths are outside ws1. Homepage acceptance is met; catalog first-load editor split needs a later owned-path change if required.
- Integration: `src/components/index.ts` still re-exports `HeaderProfile`. Layout no longer imports that barrel. Other pages, including `/lesson_plans`, still import `CatalogPageShell` from `@/components`. That barrel is outside ws1 owned paths.

## Notes for review / test

- Source tests: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test tests/siteFirstLoad.test.ts` — 7 passed.
- `npm run build` succeeded. `/` First Load JS 401 kB. `/lesson_plans` First Load JS 916 kB.
- Local `next start` homepage HTML: no `rel="preload"` for `mc.yandex.ru` or `top-fwz1.mail.ru`; noscript pixels remain; `Cache-Control` is still `private, no-cache, no-store, max-age=0, must-revalidate`.
- Manual: guest `/` shows Login / Try free; teacher Create lesson from header/sidebar; open support chat; start a video call and navigate between pages.
- Did not change poll intervals, auth, locale files, `I18nProvider`, deploy, or commit.
