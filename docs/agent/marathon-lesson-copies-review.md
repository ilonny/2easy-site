# marathon-lesson-copies review

Product code was not changed in this review. Inspected site ws1 files, i18n, tests, and backend contract logs.

## Prerequisites

- [x] All required workstream logs present (`marathon-lesson-copies-log-ws1.md`)
- Plan: `docs/agent/marathon-lesson-copies-plan.md`
- Backend contract: `2easy-backend/docs/agent/marathon-lesson-copies-log-ws1.md` + `marathon-lesson-copies-log-ws2.md`

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws1 | Lessons tab: copy hint, «Добавить урок» / «Создать урок», covers 48px, chip Копия/Исходник, source when known, constructor on copy `lesson_id` with `returnTo=/marathons/{id}`. Picker `3xl`: tabs Мои уроки / 2easy, search, covers, source label, repeat add allowed, «уже есть копия» + «Добавить ещё копию», footer copy warning, Копируем…, empty states. Data: `/v2/catalog` then `/lessons` fallback `user_id !== 1`; 2easy `/main-page-lessons?disable_limit=1`. Replace-all `saveLessons` gone. Add POSTs `{ source_lesson_ids, lesson_ids }`, remove/reorder by `marathon_lesson_id`. Prod fallbacks: original-attach warning, 2easy 403/404 message, originals banner, no `copy-originals`. Create from scratch → add → editor of attached id. Guest `/lesson_plans` and catalog routes untouched. i18n keys in `ru.json`/`en.json`; `marathons.join` stays a string. `npm test` 61/61 pass. Owned marathon files eslint clean. | none | Logged-in teacher picker/copy/constructor/remove was not clicked in a browser (local session is guest). Local site still talks to prod API until backend deploy. Full `npm run lint` still fails on pre-existing repo errors; unrelated lint was not expanded. Guard tests are mostly source-string checks. Toasts and picker search placeholder stay hardcoded Russian even though locale keys exist — UI still works. |

## Locked UX / client API (code check)

- Picker tabs Мои/2easy, covers, copy explanation: present on the lessons tab and in the modal.
- `saveLessons` / wanted-set delete after add: absent from `useMarathonApi.ts`, picker, and `/marathons/[id]`.
- Add sends only the new source id. Copy detect: `copied === true` OR `added[0].lesson_id !== source` OR new row `is_marathon_copy`. Original-attach (`lesson_id === source`) is not treated as copy-success.
- Remove: `DELETE /marathon/:id/lessons/:marathonLessonId` with row id. Reorder: `marathon_lesson_ids` (and `lesson_ids` with the same row ids for old prod). Matches backend `reorderMarathonLessons` (`marathon_lesson_ids`, else `lesson_ids`).
- Constructor: `constructorLessonIdOf` uses `lesson_id` only; `withReturnTo(/editor/{lesson_id}, /marathons/{id})`. Player `/m/...` still keys off `lessonIdOf` = `lesson_id`.
- Create from scratch: `CreateLessonModalForm` → marathon add of created id → editor of attached id. Failed add does not write a fake marathon row.
- Prod fallbacks: 2easy 403/404 map to «Этот урок 2easy сейчас нельзя добавить…»; originals banner if any row is not `is_marathon_copy`; no auto migrate; skip toast «уже в марафоне» on original-attach repeat. Repeat add in copy mode is not blocked.
- Out of scope files (`CreateLessonModalForm`, `useLessons`, `/lesson_plans`, `/m`, `/editor` product) were not edited by this stream.
- `/v2/catalog` without folder lists root `folder_id=null` lessons (`type=lesson` after client filter). Course-only lessons stay out of scope, as planned.

## Cross-stream / integration

- Site POST body matches backend: prefer `source_lesson_ids`, duplicate `lesson_ids` for old prod. Repeat add of the same source is allowed on the new API; new backend skip is only when that id is already `marathon_lesson.lesson_id`.
- After copy-on-add, constructor and player must use copy `lesson_id`; remove/order must use `marathon_lesson.id`. Site helpers follow that split.
- Until backend deploy, local site → prod: expect original-attach warning, chip Исходник, originals banner, and 2easy 403/404 or original-attach depending on current prod. Do not treat missing copy ids on prod as a site code failure.
- Backend ws2 hide of `is_marathon_copy=1` keeps copies out of `/v2/catalog` and `/lessons`. Site mine picker also drops `is_marathon_copy`. Guest `/main-page-lessons` stays `user_id=1`.
- Catalog hide and copy isolation need a logged-in teacher against the copy API. Site UI is implemented for that contract.

## Verdict

- ready_for_test

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- Manual: teacher login; add own + 2easy with covers; repeat add; create → copy → constructor + `returnTo`; remove toast; constructor on copy id after backend copy API; old-prod original-attach warning; 2easy 403/404 message; QA 45408 playable with banner/chip Исходник; guest `/lesson_plans` without login.
- Blockers: none. Pipeline may continue to tests.
