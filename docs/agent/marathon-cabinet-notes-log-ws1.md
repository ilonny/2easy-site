# marathon-cabinet-notes log — ws1

- workstream: ws1
- plan: tiny UX follow-up from `docs/agent/marathon-cabinet-check.md`
- status: done

## Done

- After submit, the primary «Отправить урок» is replaced by status plus optional «Отправить снова». Completed lessons hide submit.
- Rejected work shows a resubmit state. Public lesson rows can carry `rejected`.
- Seats-full hides the new-join form and keeps password login for existing participants.
- Inactive marathon page shows the cover placeholder and the inactive message.
- Locked lesson page shows cover, marathon/lesson title, lock reason, and back to cabinet.

## Files changed

- `src/app/m/[hash]/page.tsx`
- `src/app/m/[hash]/lessons/[lessonId]/page.tsx`
- `src/app/marathons/lib/settings.ts`
- `src/app/marathons/lib/types.ts`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`
- `tests/marathonsSettings.test.ts`
- `2easy-backend/src/controllers/marathon/marathonPublicController.ts` (`rejected` on public lessons)

## Not done / blocked

- Prod backend deploy is still needed for `rejected` on the live public lessons payload. Until then the site treats a submitted unfinished lesson as submitted and still allows «Отправить снова».

## Notes for review / test

- Local site talks to prod API. `rejected` appears after backend deploy.
- Guest catalog and marathon join stay available.
