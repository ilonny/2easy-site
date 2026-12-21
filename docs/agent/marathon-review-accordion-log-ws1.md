# marathon-review-accordion log — ws1

- workstream: ws1
- plan: tiny UI fix, skip pipeline
- status: done

## Done

- Review tab lists each participant as a collapsed accordion.
- Lesson rows, answers, approve and reject stay inside the opened student.

## Files changed

- `src/app/marathons/components/MarathonReviewPanel.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`
- `tests/marathonsGuards.test.ts`

## Not done / blocked

-

## Notes for review / test

- `/marathons/:id` → «Проверка»: student names visible, lesson lists hidden until the spoiler is opened.
- Browser `/marathons/6` review: accordion collapsed by default (`lonnyfox@…`, «Уроков: 4»); expand shows 4 lessons with Ответы / Принять / Отклонить; Ответы shows «Ответов пока нет»; collapse hides the list again. Lessons tab still lists copies.
