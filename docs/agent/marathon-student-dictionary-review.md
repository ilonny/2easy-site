# marathon-student-dictionary review

## Prerequisites

- [x] All required workstream logs present (`log-ws1`, `log-ws2`)
- Plan: `docs/agent/marathon-student-dictionary-plan.md` (approved)
- Backend contract: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathon-student-dictionary-plan.md`

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws1 | Optional dictionary source: bare `studentId` / `{ kind: "crm", studentId }` keeps `/dictionary/:id` and `/lessons/:id/dictionary/words`. `{ kind: "marathon", hash }` uses only `GET/POST/DELETE /marathon/public/:hash/dictionary` and `PATCH …/dictionary/learned` (`encodeURIComponent`). `LessonDictionaryLayer`, `DictionaryModal`, `AddWordModal`, `useDictionaryModal` accept `source`. Marathon add-word uses `createWord` with layer `lessonId`; `createWordsForLesson` stays CRM teacher-bulk and is skipped for marathon even if `bulkLessonId` is set. `POST /translate`, `GET /languages`, `/speech/synthesize` unchanged. Errors toast via `parseApiErrorMessage`. No `/login` redirect added. | none | No unit tests for `dictionaryTransport` path switching. CRM callers still pass `studentId` only; default path not asserted at runtime. |
| ws2 | After login, `/m/:hash` shows «Словарь» and opens `DictionaryModal` with marathon source and no lesson filter. Guest join/login has no dictionary button and no CRM `/login`. Player: `lessonContentWrapper`, `DictionarySelectionWidget`, `LessonDictionaryButton` in `LessonFloatingTools`, `LessonDictionaryLayer` with playable copy `lessonId` and marathon source. Selection calls `openAddWord(selection)`; dictionary button calls `openDictionary()` without `profile.studentId`. `marathonApi.dictionary` / `dictionaryLearned` added. Guards cover no CRM `/dictionary/` on `/m/**`, login-only cabinet dictionary, player copy id. `package.json` already listed marathon test files. | none | Guards are source-match, not runtime Network. ws2 log: `npm test` 68 pass; `npm run lint` has repo-wide pre-existing failures. |

## Locked UX

- **Player selection + add word with copy `lessonId`:** `/m/:hash/lessons/:lessonId` keeps `id="lessonContentWrapper"` (already on HEAD). Widget uses `wrapperId="lessonContentWrapper"`. `LessonDictionaryLayer` gets `lessonId={playableCopyId}` where `playableCopyId = lessonIdNum` from the route (playable copy, not `marathon_lesson.id`). `AddWordModal` POSTs that `lessonId`. Cabinet lesson list still opens `marathonLessonPath(hash, lessonIdOf(lesson))` with `lesson_id`.
- **Cabinet dictionary after login:** `if (loggedIntoThis)` renders «Словарь» (`dictionary.tab` / defaultText «Словарь») and `<DictionaryModal source={{ kind: "marathon", hash }} />` with no `initialLessonId`.
- **Guest no dictionary:** Guest return after the logged-in branch has no `DictionaryModal` and no dictionary button. Join/login stays; cabinet has no `withLogin` / `/login`.
- **`/m` does not call CRM `/dictionary/`:** `/m/**` imports dictionary **components** only. Transport for marathon source never builds `/dictionary/:studentId` or `/lessons/:id/dictionary/words`. Cabinet/player do not pass `profile.studentId` into dictionary. Player still passes `profile.studentId` into `getLesson` / `ExList` `activeStudentId` for lesson answers, same as before.
- **`lessonContentWrapper`:** Present on the player content wrapper that contains `ExList` and the selection widget.
- **401 stays on `/m`:** Dictionary hooks toast on `!res.ok` and do not call `checkResponse`. They do not send `/m` traffic to `/login`. Existing `unauthorizedRedirectPath` still maps `/m/:hash/lessons/:id` 401 (when callers use `checkResponse`) to `/m/:hash`. Manual QA should confirm a dictionary 401 does not land on `/login`.
- **CRM dictionary non-regression:** `src/app/lessons/[id]/page.tsx` and `ProfileLessons` are unmodified. `/lessons/[id]` still mounts `LessonDictionaryLayer` with `defaultAddWordStudentId` and calls `openDictionary(studentId)` / `openAddWord` / `openAddWordForLesson`. ProfileLessons still opens `<DictionaryModal studentId={Number(studentId)} />`. Default `useDictionary(studentId)` still hits `/dictionary/:id`. Teacher bulk remains CRM `createWordsForLesson`.
- **No silent CRM fallback:** Failed marathon list/create toasts and leaves items empty. Dictionary UI does not switch to `/dictionary/${profile.studentId}`.

## Cross-stream / integration

- Order ws1 → ws2 is consistent: `/m/**` imports the ws1 adapter (`source={{ kind: "marathon", hash }}`).
- Transport hardcodes marathon dictionary paths rather than calling `marathonApi.dictionary`; current strings match `apiPaths.ts` (`encodeURIComponent(hash)`). Drift risk is low; paths test covers `marathonApi`.
- Working tree also has unrelated uncommitted changes (teacher review route, player `EditorLessonIdProvider`, tariffs, locales). This review used current files. Player currently still satisfies dictionary locked UX and keeps `ExList` + submit, no `withLogin`.
- Local site on localhost talks to **prod** API (`src/api/index.tsx`). Until backend deploy, marathon dictionary GET/POST may 404 or return empty. That is a **test note** if Network shows `/marathon/public/:hash/dictionary*` and the UI does **not** fall back to CRM `/dictionary/:id`. Full add/list/learned/delete/training needs a local backend with the new contract.
- Dictionary 401: hooks toast and stay on the current `/m` URL rather than cabinet-redirecting. Matches “401 stays on `/m`” and CRM dictionary toast behavior; not a `/login` leak.

## Verdict

- **ready_for_test**
- Blockers: none

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- Manual: do not treat prod 404/empty marathon dictionary as a site CRM-fallback bug if Network shows marathon dictionary paths only. Full marathon dictionary UX needs local backend with the contract. Confirm CRM `/lessons/:id` selection + dictionary, CRM cabinet «Словарь», guest catalog, guest `/m/:hash` join/login, and marathon lesson submit.
- If blockers appear in test: stop the pipeline and wait for the user
