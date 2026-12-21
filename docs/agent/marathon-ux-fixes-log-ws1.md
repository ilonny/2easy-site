# marathon-ux-fixes log — ws1

- workstream: ws1
- plan: focused UX closeout requested without a new pipeline plan
- status: done

## Done

- Wrong marathon password and unknown-email recovery now show specific messages.
- Public join explains open-link vs allowlist. Guest `/m` header no longer offers CRM «Я ученик» / teacher login.
- Participant cabinet shows lesson covers, progress, lock reasons, readable stats and leaderboard.
- Lesson submit shows success/error; locked player shows the unlock reason.
- Teacher list shows access mode, active state, participant count, and tariff seat usage.
- Allowlist tab is shown only for `email_allowlist`.
- Open/Close appear only in closed mode. Leftover overrides in other modes can be reset.
- Settings can change or remove the cover. Delete marathon is available with confirm.
- Empty title shows a toast. Settings save shows a success toast.
- Create redirects to the new card. Prod create currently returns `id: 0`, so the site resolves the id from the list by hash.
- i18n: `marathons.join` stays the button label; error copy lives under `marathons.joinError`.

## Files changed

- `src/app/m/lib/joinErrors.ts`
- `src/app/m/[hash]/page.tsx`
- `src/app/m/[hash]/lessons/[lessonId]/page.tsx`
- `src/app/marathons/page.tsx`
- `src/app/marathons/[id]/page.tsx`
- `src/app/marathons/new/page.tsx`
- `src/app/marathons/components/MarathonLessonPicker.tsx`
- `src/app/marathons/components/MarathonParticipantsPanel.tsx`
- `src/app/marathons/hooks/useMarathonApi.ts`
- `src/app/marathons/lib/settings.ts`
- `src/app/marathons/lib/types.ts`
- `src/app/marathons/lib/apiPaths.ts`
- `src/components/Header/index.tsx`
- `src/components/SIdeBar/index.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`
- `tests/marathonsJoin.test.ts`

## Not done / blocked

- Participant cabinet, player and emailed-password login were not completed: join sends a real password email.
- Backend create-id reload is local only until backend deploy. Site fallback covers current prod.

## Notes for review / test

- Local site `http://localhost:3001` against prod API.
- Temporary QA marathons 3, 4 and 5 were deleted. Original QA marathon id 1 remains.
- QA lesson override was reset to sequential mode.
