# marathon-lesson-review log — ws1

- workstream: ws1
- plan: `docs/agent/marathon-lesson-review-plan.md`
- status: done

## Done

- Review tab keeps the student accordion, collapsed by default.
- Each lesson row shows title and status only (`Нет ответа` / `На проверке` / `Принято` / `Отклонено`).
- Removed list «Ответы», JSON answer dump, «Принять», and «Отклонить». Shared `isBusy` loaders on those list buttons are gone.
- Clicking a lesson row opens `marathonReviewLessonPath(marathonId, participantId, marathonLessonId)`.
- Marathon card reads `tab` from `useSearchParams`. `/marathons/:id?tab=review` opens Проверка. Tab clicks keep the query in sync so return from review stays on Проверка.
- Card no longer calls `reviewLesson.mutateAsync`. Accept/reject lives on the ws2 review screen.
- After return, the list still uses the existing `useMarathonProgress` query; remount refetches `marathon-progress`.

## Files changed

- `src/app/marathons/components/MarathonReviewPanel.tsx`
- `src/app/marathons/[id]/page.tsx`
- `docs/agent/marathon-lesson-review-log-ws1.md`

## Not done / blocked

- ws3 still owns locale keys, `tests/marathonsGuards.test.ts` (guard still expects `participantAnswers` in the panel), and `package.json`.
- Did not edit the review lesson page, `paths.ts`, `useMarathonApi.ts`, locales, tests, `/lessons/[id]`, `/m/**`, or `ExList`.
- Did not deploy.

## Notes for review / test

- Browser `http://localhost:3001/marathons/6?tab=review`: Проверка opens, accordion collapsed (`lonnyfox@…`, «Уроков: 4»). Expand shows four rows with title + «Нет ответа», no Ответы/Принять/Отклонить.
- Click first row → `/marathons/6/review/1/2`. «К проверке» returns to `/marathons/6?tab=review` with accordion collapsed again.
- `/marathons/6` without query still opens Уроки. Click Проверка sets `?tab=review`; click Уроки returns to `/marathons/6`.
- Marathon 6 participant is idle, so status change after accept/reject was not exercised on this list. Existing progress query is the refresh path after return.
- `npx tsc --noEmit` still reports the pre-existing `progressRowOf` vs `marathonReviewStatusOf` mismatch in the panel; same calls existed before this stream. Did not change `settings.ts`.
