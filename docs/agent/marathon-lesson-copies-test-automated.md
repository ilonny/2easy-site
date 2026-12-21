# marathon-lesson-copies test notes

- kind: automated
- workstream: ws1
- plan: `docs/agent/marathon-lesson-copies-plan.md`

## Commands / checks run

```
npm run lint
npm test
npx next lint --file <all src/app/marathons/** sources>
npx eslint tests/marathonLessonCopies.test.ts tests/marathonsGuards.test.ts --ext .ts
python3 JSON parse of src/i18n/locales/ru.json and en.json (marathons.join stays a string)
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-21  
Review: `docs/agent/marathon-lesson-copies-review.md` (`ready_for_test`, blockers none)  
Log: `docs/agent/marathon-lesson-copies-log-ws1.md`

No new tests were added. Review blockers are none. `tests/marathonLessonCopies.test.ts` already covers add payload, copy vs original-attach, repeat add, row-id remove/reorder, constructor `lesson_id` + `returnTo`, catalogs/covers, 2easy 403/404, and absence of replace-all `saveLessons`. Remaining review gaps are live browser checks for `/test-manual`.

## Results

- pass

### `npm test`

- exit 0
- 61/61 pass, 0 fail
- Feature coverage: `marathonLessonCopies` (8), `marathonsGuards` (guest catalog + teacher add/copy + live open/close)
- Non-feature suite still included: `tablesModel`, `visibleCatalogItems`, tariffs, create-student, other marathon files

### `npm run lint`

- exit 1 (repo-wide, pre-existing)
- 525 errors, 70 warnings, 149 files with issues
- Full lint output has zero mentions of `marathons` / `marathonLessonCopies` / `lessonCopies`
- Targeted `npx next lint` on all `src/app/marathons/**` sources: no ESLint warnings or errors
- `npx eslint` on `tests/marathonLessonCopies.test.ts` and `tests/marathonsGuards.test.ts`: clean
- i18n JSON parses; `marathons.join` is still a string in `ru.json` and `en.json`

Unrelated pre-existing lint (editor, board, lessons, speaking games, catalog pages, `withLogin`, and similar) is outside this feature. Per the test request, that is a note, not a feature fail.

## Failures / gaps

- No `npm test` failures.
- Feature-owned lint: marathon sources and new tests are clean.
- Review nits still open for manual QA, not automated blockers: logged-in teacher picker/copy/constructor/remove in a browser; local site still talks to prod API until backend deploy (expect original-attach warning / Исходник chip / 2easy 403/404); guard tests remain mostly source-string checks; toasts and picker search placeholder stay hardcoded Russian even though locale keys exist.

## Recommendation

- proceed to `/accept` (after `/test-manual`)
