# marathon-lesson-review review

## Prerequisites

- [x] All required workstream logs present (`log-ws1`, `log-ws2`, `log-ws3`)
- Plan: `docs/agent/marathon-lesson-review-plan.md` (approved)
- Backend contract: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathon-lesson-review-plan.md`

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws2 | New teacher route `/marathons/[id]/review/[participantId]/[marathonLessonId]`: `withLogin` + teacher gate; loads marathon/progress/lessons; missing `student_id` or unknown ids show an error. Lesson copy via `getLesson(copyId)` / `getExList` without `student_id` on lesson GET. `ExList` `isView` + `activeStudentId={studentId}` + `EditorLessonIdProvider lessonId={copyId}`. Bottom primary «Принять урок», secondary «Отклонить». Per-button `acceptBusy` / `rejectBusy`. Idle disables both. Approved hides re-accept and shows «Принято». Back uses `marathonReviewTabPath`. `reviewLesson` throws unless `success === true`. | none | Accept/reject success vs a submitted lesson not exercised on prod (marathon 6 participant idle). In-lesson answers vs prod API may be empty/403 until backend deploy — expected if the screen requests `GET /answer?lesson_id=<copy>&ex_id=&student_id=`. |
| ws1 | Review tab keeps collapsed student accordion. Rows: title + status only. No «Ответы», JSON dump, list «Принять»/«Отклонить», or shared `isBusy`. Click opens `marathonReviewLessonPath`. Card reads `tab` from `useSearchParams`; `/marathons/:id?tab=review` opens Проверка; tab clicks keep the query. List review mutation removed. | none | After accept/reject, list status refresh depends on `marathon-progress` invalidate/refetch; not verified with a live submitted row. |
| ws3 | ru/en keys for review screen, statuses, tabs. Guards no longer require `participantAnswers` in the panel; they require review route, `tab=review`, accordion, `EditorLessonIdProvider`, `activeStudentId`, and throw on failed review. Paths test covers review helpers. `package.json` test list already included the two marathon files. | none | Guards are source-match tests, not runtime UI. `npm run lint` has repo-wide pre-existing failures (ws3 log). |

## Locked UX

- Accordion on Проверка: present (`Accordion` / `AccordionItem`, `selectionMode="multiple"`), collapsed by default.
- No JSON / `#ex_id` dump on the list or review screen. `participantAnswers` remains only on `apiPaths.ts`; UI does not call it.
- No list Accept/Reject. Row click is a `Link` to the review route with `participantId` + `marathonLessonId`.
- Review screen: `ExList` `isView`, `EditorLessonIdProvider` pinned to copy id, `activeStudentId` from `participant.student_id`. Route `params.id` is the marathon id, so the provider is required; without it `useEditorLessonId` would send the wrong `lesson_id`.
- Bottom primary «Принять урок» (`color="primary"`), same pattern as student «Отправить урок». Reject is secondary (`variant="bordered"`).
- Loaders are per pressed button. Both stay disabled while either is busy; spinner is only on the action in flight.
- Failed review: `checkResponse` toasts; mutation throws if `success !== true`; catch keeps previous status.
- Back / error shells go to `/marathons/:id?tab=review`. Card opens Проверка from that query.
- Idle: lesson can open for view; Accept/Reject disabled.
- Guest catalog: `lesson_plans` has no `withLogin`; header still lists `/lesson_plans`, `/speaking_games`, `/cards`, `/grammar`. `/m` player still has `ExList`, submit, no `withLogin`. This feature’s owned streams did not rewrite `/lessons/[id]`, `ExList`, or guest pages.

## `progressRowOf` vs `marathonReviewStatusOf`

ws1 noted `npx tsc --noEmit` errors in `MarathonReviewPanel.tsx`. Confirmed:

- `progressRowOf` is typed to return `{ participant_id?, marathon_lesson_id? } | null`.
- `marathonReviewStatusOf` expects `{ submitted_at?, approved_at?, rejected_at?, completed? } | null`.
- Panel lines 93 and 123 pass the first into the second → `TS2345`.

This is a **type-only** mismatch. At runtime `progressRowOf` returns the actual progress row from `TMarathonProgressRow[]`, so `submitted_at` / `approved_at` / `rejected_at` / `completed` are present and statuses work. The review page avoids the tsc error with `as TMarathonProgressRow | null`. `next.config.mjs` has `typescript.ignoreBuildErrors: true`. Repo `tsc` currently reports hundreds of unrelated errors. **Not a runtime bug and not a pipeline blocker.** Optional cleanup: type `progressRowOf` as `TMarathonProgressRow[]`.

## Cross-stream / integration

- Order ws2 → ws1 → ws3 is consistent: list links the ws2 path; card reads `tab=review`; ws3 guards match current sources.
- Review mutation `onSuccess` invalidates `marathon-progress`; the screen also `refetch`s and sets local progress from the payload (or a local fallback row) so «Принято» can show without reload.
- Local site still talks to prod API until backend deploy. Empty exercises or 403 on `GET /answer` for marathon shadow students is a **test note**, not a UI-dump fallback, provided the review page requests `GET /answer` with copy `lesson_id` and selected `student_id`. Do not restore `GET …/answers` in the list.
- Working tree also has unrelated uncommitted changes (player `EditorLessonIdProvider`, hide copy chips, seats, tariffs). Review of this feature used current files. Player currently still satisfies non-regression (answers pinned, submit remains, no teacher `withLogin`).
- `ExList` `isLessonMode` is `pathname.startsWith("/lessons/")`, so teacher answer-reset and test answer summary stay off on the marathon review route — same as `/m`. Answer hydration still goes through `useExAnswer` + `activeStudentId`. Out of locked UX; mention in manual QA if a test lesson is used.
- Review catch swallows errors after `checkResponse`. A non-JSON/network throw may not toast; status still stays unchanged.

## Verdict

- **ready_for_test**
- Blockers: none

## Next

- `/test-automated`, `/test-manual`, then `/accept`
- Manual: do not treat prod empty/`403` in-lesson answers as a site dump bug if Network shows `GET /answer?lesson_id=<copy>&student_id=<participant>`. Full accept of submitted lessons needs local backend with the new access contract.
- If blockers appear in test: stop the pipeline and wait for the user
