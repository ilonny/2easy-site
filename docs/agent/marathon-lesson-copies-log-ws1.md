# marathon-lesson-copies log — ws1

- workstream: ws1
- plan: `docs/agent/marathon-lesson-copies-plan.md`
- status: done

## Done

- Lessons tab: helper that a copy is added; primary «Добавить урок» and bordered «Создать урок». «Добавить свой урок» is gone from the picker.
- Added list: 48px cover, title, chip Копия / Исходник, source Мои/2easy when known, current access mode, Открыть конструктор, reorder ↑↓, Убрать.
- Constructor opens `/editor/{lesson_id}?returnTo=/marathons/{marathonId}` via `withReturnTo` on the copy `lesson_id`.
- Picker modal `size="3xl"`: tabs Мои уроки | 2easy; search; cover+title+source; row stays clickable if the source already has a copy; badge «уже есть копия» + «Добавить ещё копию»; footer copy warning; click shows Копируем… and blocks repeat click.
- Picker data: mine from `GET /v2/catalog` without folder (`type=lesson`), fallback `GET /lessons` filtered `user_id !== 1`; 2easy from `GET /main-page-lessons?disable_limit=1`. Mixed `useLessons(..., include_course_lessons)` is no longer the picker source.
- Replaced replace-all `saveLessons` with add / remove / reorder. Add POSTs `{ source_lesson_ids: [sourceId], lesson_ids: [sourceId] }` and refreshes the list. No wanted-set delete after add.
- Copy-API detect: `copied === true` OR `added[0].lesson_id !== source` OR new row `is_marathon_copy`. Original-attach (`lesson_id === source`) warns and is not treated as copy-success.
- Remove deletes by `marathon_lesson_id` row id. Reorder sends current row ids as `marathon_lesson_ids`.
- Create from scratch: existing `CreateLessonModalForm`, then marathon add of the created id, then editor of the copy. If add fails, the lesson stays in Мои уроки and no fake marathon id is written.
- Prod fallbacks: 2easy 403/404 shows «Этот урок 2easy сейчас нельзя добавить. Нужен сервер с копированием в марафон.»; original-attach skip can show «уже в марафоне»; originals banner if any row is not a copy; `copy-originals` is not called; no migrate button.
- i18n keys added under `marathons` in `ru.json` and `en.json`. `marathons.join` stays a string.
- Tests: `tests/marathonLessonCopies.test.ts`; guards still cover live lesson open/close and guest catalog routes. `package.json` test script includes the new file.
- Guest catalog `/lesson_plans` still lists 2easy lessons without login.

## Files changed

- `src/app/marathons/components/MarathonLessonPicker.tsx`
- `src/app/marathons/hooks/useMarathonApi.ts`
- `src/app/marathons/[id]/page.tsx`
- `src/app/marathons/lib/lessonCopies.ts` (new)
- `src/app/marathons/lib/types.ts`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`
- `tests/marathonsGuards.test.ts`
- `tests/marathonLessonCopies.test.ts` (new)
- `package.json`
- `docs/agent/marathon-lesson-copies-log-ws1.md`

## Not done / blocked

- Teacher picker/copy/constructor flow was not clicked in a logged-in browser: the local browser session is a guest (`/marathons` shows «Раздел марафонов доступен учителю»).
- Local site still talks to prod API until backend deploy. Copy-id add against the local backend contract needs a logged-in teacher and that API.
- Not deployed. Payments were not touched.

## Notes for review / test

- `npm test` 61/61 pass.
- Owned marathon files: `npx eslint` clean. Full `npm run lint` still fails on pre-existing repo errors; unrelated lint was not expanded.
- `/marathons/[id]` compiled on the local Next server (GET 200). Guest `/lesson_plans` still shows the 2easy catalog.
- Manual after teacher login: add own + 2easy with covers; repeat add; create → copy → constructor; remove toast; old-prod original-attach warning; 2easy 403/404 message.
- QA original 45408 should stay playable and show the originals banner / chip Исходник until migrated.
