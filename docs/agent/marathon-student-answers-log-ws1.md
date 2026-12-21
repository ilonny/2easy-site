# marathon-student-answers log — ws1

- workstream: ws1
- plan: tiny bugfix, skip pipeline
- status: done

## Done

- Marathon player route is `/m/:hash/lessons/:lessonId`, so `useEditorLessonId` had no `params.id` and exercise views called `GET /answer` without a valid `lesson_id`.
- Hook now falls back to `params.lessonId`. Player also wraps `ExList` in `EditorLessonIdProvider`.
- `getAnswers` skips the request until both lesson and exercise ids are positive, so a missing id no longer hits `400 Некорректные lesson_id, ex_id или student_id`.

## Files changed

- `src/app/editor/hooks/useEditorLessonId.ts`
- `src/app/m/[hash]/lessons/[lessonId]/page.tsx`
- `src/app/editor/hooks/useExAnswer.ts`
- `tests/marathonsGuards.test.ts`

## Not done / blocked

- Prod site still needs a deploy for students to pick up the player fix.
- First marathon lesson `52922` is a copy of empty source `52921` (0 exercises). Second lesson `52923` has 12 exercises.

## Notes for review / test

- Prod `GET /answer?ex_id=…` without `lesson_id` returns the reported 400.
- `ex_answer` for marathon copies was empty while students were filling tasks.
