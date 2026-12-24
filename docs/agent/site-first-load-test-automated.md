# site-first-load test notes

- kind: automated
- workstream: (optional)
- plan: `docs/agent/site-first-load-plan.md`

## Commands / checks run

```
npm run lint
npm test
npx next lint --file src/components/Header/index.tsx --file src/components/HeaderProfile/index.tsx --file src/components/HeaderProfile/useOpenCreateLesson.ts --file src/components/SIdeBar/index.tsx --file src/app/layout.tsx --file src/components/SupportChat/index.tsx --file src/components/SupportChat/LazySupportChatWidget.tsx --file src/components/VideoCall/index.tsx --file src/components/VideoCall/LazyGlobalVideoCallShell.tsx --file src/components/VideoCall/GlobalVideoCallShell.tsx --file src/components/VideoCall/jitsiSession.ts --file src/i18n/I18nProvider.tsx
npx eslint <owned source files>
git show HEAD:<owned file> | npx eslint --stdin --stdin-filename <owned file>
npx eslint tests/siteFirstLoad.test.ts tests/siteFirstLoadI18n.test.ts
npm run build
node inspect of .next/app-build-manifest.json first-load JS for /, /lesson_plans, /grammar, /cards
curl -sSI http://127.0.0.1:3001/ and /lesson_plans (existing local next-server)
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-24  
Review: `docs/agent/site-first-load-review.md` (`ready_for_test`, blockers none)  
Logs: `docs/agent/site-first-load-log-ws1.md`, `docs/agent/site-first-load-log-ws2.md`

Review test gap: source tests do not inspect built chunks. Closed for this run with a production `next build` and first-load chunk scan. No tests were added: `npm test` stays a source-level node suite and does not run `next build`. No product code was changed.

Did not deploy or commit. Did not touch locale JSON or `docs/agent/support-highlight-unscramble-plan.md`.

## Results

- pass

### `npm test`

- exit 0
- 158/158 pass, 0 fail, 0 cancelled, 0 skipped
- `package.json` `scripts.test` includes `tests/siteFirstLoad.test.ts` and `tests/siteFirstLoadI18n.test.ts`
- Those 13 tests ran in this suite:
  - guest header keeps Login / Try free and does not statically import HeaderProfile
  - sidebar create-lesson hook is extracted from the HeaderProfile editor graph
  - HeaderProfile lazy-loads create-lesson UI instead of the editor graph
  - root layout lazy-loads chat and video shell and skips the components barrel
  - chat and video loaders defer the heavy widgets until they are needed
  - document head does not preload Yandex or Mail.ru pixels
  - root layout still forces dynamic HTML documents
  - I18nProvider renders page children immediately from bundled dictionaries
  - first paint does not wait for /translations or a 3.5s skeleton gate
  - remote translations still load in the background after first paint
  - bundled ru and en dictionaries ship in the i18n config
  - remote translations merge over bundled dictionaries with backend winning
  - language switching still uses stored i18nextLng and changeLanguage

### `npm run lint`

- exit 1 (repo-wide, pre-existing)
- 487 errors, 68 warnings, 135 files with issues
- Remaining repo-wide failures are pre-existing. Feature-owned files did not introduce new lint errors.

Feature-owned lint:

| path | current | HEAD | notes |
|------|---------|------|-------|
| `src/components/Header/index.tsx` | clean | clean | ws1 owned |
| `src/components/HeaderProfile/index.tsx` | 1 error, unused `SubscribeCounter` | same unused import | pre-existing; this slug did not add it |
| `src/components/HeaderProfile/useOpenCreateLesson.ts` | clean | n/a (new) | ws1 owned |
| `src/components/SIdeBar/index.tsx` | clean | clean | ws1 owned |
| `src/app/layout.tsx` | clean | clean | ws1 owned |
| `src/components/SupportChat/index.tsx` | clean | clean | ws1 owned |
| `src/components/SupportChat/LazySupportChatWidget.tsx` | clean | n/a (new) | ws1 owned |
| `src/components/VideoCall/index.tsx` | clean | clean | ws1 owned |
| `src/components/VideoCall/LazyGlobalVideoCallShell.tsx` | clean | n/a (new) | ws1 owned |
| `src/components/VideoCall/GlobalVideoCallShell.tsx` | clean | — | ws1 owned glob |
| `src/components/VideoCall/jitsiSession.ts` | clean | clean | working-tree jitsi diff is unrelated; lint stays clean |
| `src/i18n/I18nProvider.tsx` | clean | clean | ws2 owned |
| `tests/siteFirstLoad.test.ts` | clean (`eslint`) | n/a (new) | `next lint` does not report `tests/*.test.ts` |
| `tests/siteFirstLoadI18n.test.ts` | clean (`eslint`) | n/a (new) | `next lint` does not report `tests/*.test.ts` |
| `package.json` | n/a | n/a | outside `next lint`; `scripts.test` lists both new files |

Unrelated pre-existing lint (editor, board overlays, lessons hooks, speaking games, catalog pages, `withLogin`, and similar) is outside this feature. Per prior site automated notes, lint fails this feature only if owned feature files have new errors. Changed owned files introduced none, so repo-wide lint is a note, not a feature fail.

### Production build and first-load chunks

- `npm run build` exit 0
- `/` First Load JS **401 kB**; `/lesson_plans` First Load JS **916 kB** (matches ws1 log)
- Homepage `/layout` + `/page` first-load JS does **not** contain `ExList`, `AiLessonConstructorPreview`, `CreateLessonModalForm`, `CreateLessonWithAiModal`, `flash-cards`, or `editor.taskTitle`
- Homepage `HeaderProfile` hit is only the `next/dynamic` import string in the Header chunk; the HeaderProfile module (`4125-*.js`) is not on the homepage first-load list
- Layout chunk contains lazy `SupportChatWidget` / `GlobalVideoCallShell` import names only; those widgets stay behind `next/dynamic`
- Built JS does not contain `I18nLoadingSkeleton` or `REMOTE_TRANSLATIONS_WAIT_MS`
- `/lesson_plans` first-load JS still contains `ExList` (`3060-*.js`, `9925-*.js`) and `CreateLessonModalForm`. Review already recorded this as a remaining risk outside ws1 owned paths, not a plan blocker
- `/grammar` and `/cards` first-load JS include HeaderProfile / `CreateLessonModalForm` dynamic-import strings via the `@/components` barrel. Those page chunks do not include `ExList`

### Local HTML (existing `next-server` on `:3001`)

- Guest `/` and `/lesson_plans` return 200
- Document `Cache-Control` is `no-store, must-revalidate` (dev server; production `next start` header check belongs with `/test-manual` if needed)
- Homepage HTML preloads `/logo-animated.svg` and webpack, not Yandex/Mail.ru pixels. Noscript pixel `<img>` tags remain
- Homepage HTML has no `I18nLoadingSkeleton`

## Failures / gaps

- No `npm test` failures.
- Feature-owned lint: no new errors.
- `npm test` still does not inspect built chunks. This run inspected a production build instead.
- Review remaining risks, not automated blockers:
  - `/lesson_plans` still first-loads editor chunks via `ProfileLessons` → `CreateLessonModalForm`
  - `@/components` barrel still pulls `HeaderProfile` on guest catalog pages such as `/grammar` and `/cards`
- Manual QA still needed:
  - cold guest `/` Network tab has no editor chunk
  - guest `/lesson_plans` public catalog without login
  - first paint with slow `/translations`; EN stored language; backend string overrides after the API returns
  - teacher Create lesson from header/sidebar
  - support chat open; video call survives in-app navigation
  - HTML documents stay `no-store`; hashed `/_next/static` stays cacheable; guest browse stays public

## Recommendation

- proceed to `/accept` (after `/test-manual`)
