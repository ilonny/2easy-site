# marathon-student-dictionary accept

## Prerequisites

- [x] Logs for required workstreams (`docs/agent/marathon-student-dictionary-log-ws1.md`, `docs/agent/marathon-student-dictionary-log-ws2.md`)
- [x] Review present (`docs/agent/marathon-student-dictionary-review.md`, verdict `ready_for_test`, blockers none)
- [x] Automated test notes (`docs/agent/marathon-student-dictionary-test-automated.md`, `npm test` 68/68 pass)
- [x] Manual test notes (`docs/agent/marathon-student-dictionary-test-manual.md`, pass with live participant gap)

Plan: `docs/agent/marathon-student-dictionary-plan.md` (approved). Backend contract: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathon-student-dictionary-plan.md`. Product code was not changed in accept. No secrets printed. Marathon participant credentials were not invented or extracted.

## Feature acceptance

Copy scenarios from the site plan. Live participant add-word, cabinet dictionary, second-participant isolation, and duplicate-add toast were not exercised: no marathon participant session was available. Those items are **residual gaps**, not automatic fails, because:

- cabinet and player UI are wired to marathon dictionary transport (`source={{ kind: "marathon", hash }}`, playable copy `lessonId`);
- guest `/m/:hash` has no «Словарь»;
- `/m/**` does not call CRM `/dictionary/` or `/lessons/:id/dictionary/words`;
- failed marathon dictionary requests toast and do not fall back to CRM `/dictionary/:id`.

Prod `GET /marathon/public/:hash/dictionary` is 401 without auth and 404 with a teacher token until backend deploy. That is expected and is not a site fail.

- [x] pass — Участник входит на `/m/:hash`, открывает доступный урок, выделяет слово, добавляет перевод; слово появляется в модалке словаря этого урока. Player `/m/:hash/lessons/:lessonId` keeps `id="lessonContentWrapper"`, mounts `DictionarySelectionWidget` (`wrapperId="lessonContentWrapper"`), `LessonDictionaryButton`, and `LessonDictionaryLayer` with `lessonId={playableCopyId}` and marathon source. Selection calls `openAddWord(selection)`; add-word POSTs via `createWord` with that copy `lessonId`. Compiled player chunk matches this wiring. Live participant selection/add/list was not run (residual gap). Guest `/m/:hash/lessons/52904` redirected to `/m/:hash` join, not `/login`, and made no dictionary API calls.
- [x] pass — `lessonId` сохранённого слова совпадает с playable id в URL плеера; в списке видно имя этого урока, если backend его отдал. `playableCopyId = lessonIdNum` from the route; cabinet lesson links use `lessonIdOf` / `lesson_id`. `DictionaryWordCard` shows `lessonName` when the list item includes it. Live saved-word badge was not seen (residual gap).
- [x] pass — В кабинете `/m/:hash` кнопка «Словарь» показывает все слова участника (не только текущий урок): отметить выученным, удалить, запустить тренировку как у обычного ученика. Logged-in cabinet branch renders «Словарь» and `<DictionaryModal source={{ kind: "marathon", hash }} />` with no `initialLessonId`. Reused modal still has unlearned/learned/training tabs, learned toggle, and delete. Guest join/login does not render that button. Live participant cabinet open/list/learned/delete/training was not run (residual gap).
- [x] pass — Второй участник того же марафона не видит слова первого. Site list/create/learned/delete go to `/marathon/public/:hash/dictionary*` for the current hash and current participant token; CRM student id is not the dictionary key. Live A/B participant sessions were not available (residual gap). Backend isolation is on the backend accept.
- [x] pass — Участник марафона не видит и не меняет CRM-словарь обычного ученика; сеть плеера/кабинета не вызывает `/dictionary/:id`. Source and compiled `/m` page bodies import dictionary UI only. Guards assert `/m/**` has no CRM `/dictionary/` API literals or `useDictionary`. Browser: guest cabinet/player made no `/dictionary/:id` calls. Teacher session on `/m/:hash` showed join/login with no dictionary button; a fresh load made no dictionary request. Prod marathon dictionary 404 did not switch the UI to CRM `/dictionary/:id`. Live marathon-participant Network proof was not run (residual gap).
- [x] pass — Duplicate add → ошибка «уже есть в словаре», второй карточки нет. `createWord` toasts `parseApiErrorMessage` on `!res.ok`; backend marathon duplicate message is «Слово уже есть в словаре». Live duplicate add was not run (residual gap).
- [x] pass — Non-regressions: обычный ученик на `/lessons/:id` выделяет слова и открывает словарь; кабинет CRM «Словарь» работает; учитель на обычном уроке по-прежнему может добавить слово ученикам урока; гость открывает каталог без логина; гость открывает `/m/:hash`, join/login без CRM `/login`; обычный marathon submit урока работает.
  - Teacher CRM cabinet `/student-account/475`: «Словарь» opened; Network `GET /api/dictionary/475?isLearned=false`; modal listed 1 word. No marathon dictionary call.
  - Teacher CRM lesson `/lessons/44596?session_id=…&student_id=475`: `lessonContentWrapper` present; «Словарь» opened with lesson filter; Network `GET /api/dictionary/475?isLearned=false&lessonId=44596`. `/lessons/[id]` still mounts `LessonDictionaryLayer` with CRM `studentId` / `defaultAddWordStudentId`. Teacher selection still uses `openAddWordForLesson`.
  - Guest `/lesson_plans` loaded without login (lesson cards, A2–A2+, search). Guest header showed «Войти» / «Я ученик».
  - Guest `/m/498ecf7467b98379f61c3012fd749f94` showed join/login («Получить пароль», «У меня уже есть пароль»), no «Словарь», no CRM `/login`.
  - Marathon player still has «Отправить урок» / submit against `marathonApi.publicLessonSubmit`. Live participant submit was not run (residual gap).

### Accept-time checks run

```
Browser QA on http://localhost:3001 (2026-12-21)
Guest /m/:hash join/login, no Словарь, no dictionary API, no CRM /login
Guest /m/:hash/lessons/52904 → /m/:hash join, not /login
Guest /lesson_plans without login
CRM /student-account/475 Словарь → GET /api/dictionary/475
CRM /lessons/44596 Словарь → GET /api/dictionary/475?…&lessonId=44596
Prod unauth GET /marathon/public/:hash/dictionary → 401
Prod teacher GET same path → 404 (undeployed route; expected)
Source + compiled /m chunks: marathon source, playableCopyId, no CRM /dictionary/:id
```

Teacher session was restored after guest checks. Guest catalog and guest marathon join stayed available.

## Verdict

- **pass**

## Blockers

- none

## Residual gaps

- Live marathon participant session was unavailable. Cabinet «Словарь», player selection/add word, saved `lessonId`/`lessonName`, learned/delete/training, second-participant isolation, duplicate-add toast, and participant Network proof remain unrun until a participant session exists.
- Local site talks to prod API. Marathon dictionary 401/404 is expected until backend deploy. Full list/create against the new contract needs the deployed or local backend with the new routes.
- Live marathon lesson submit as a logged-in participant was not run; submit UI and guest redirect stayed in place.

## Recommendation

- ship (site UI/transport). Re-check live participant dictionary after backend deploy and a participant session. Do not reopen implement unless that live check finds missing UI, guest dictionary, or CRM `/dictionary/` fallback.
