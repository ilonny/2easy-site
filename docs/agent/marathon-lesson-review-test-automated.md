# marathon-lesson-review test notes

- kind: automated
- workstream: (optional)
- plan: `docs/agent/marathon-lesson-review-plan.md`

## Commands / checks run

```
npm run lint
npm test
npx next lint --file <owned feature sources>
npx eslint tests/marathonsGuards.test.ts tests/marathonsPaths.test.ts --ext .ts
python3 JSON parse of src/i18n/locales/ru.json and en.json
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-21  
Review: `docs/agent/marathon-lesson-review-review.md` (`ready_for_test`, blockers none)  
Logs: `docs/agent/marathon-lesson-review-log-ws1.md`, `docs/agent/marathon-lesson-review-log-ws2.md`, `docs/agent/marathon-lesson-review-log-ws3.md`

No new tests were added. Review blockers are none. Existing `marathonsGuards` and `marathonsPaths` already cover the review route, `tab=review`, accordion, `EditorLessonIdProvider`, `activeStudentId`, and throw on failed review. Remaining review gaps are live browser checks for `/test-manual`.

## Results

- pass

### `npm test`

- exit 0
- 64/64 pass, 0 fail
- Feature coverage: `teacher review tab loads progress, review route and throw on failed review`; `teacher review lesson path and return tab stay on the marathon card`
- Non-feature suite still included: `tablesModel`, `visibleCatalogItems`, tariffs, create-student, other marathon files

### `npm run lint`

- exit 1 (repo-wide, pre-existing)
- 525 errors, 70 warnings, 149 files with issues
- Full lint output has zero mentions of owned feature files (`marathon` review page, `MarathonReviewPanel`, `[id]/page.tsx`, `paths.ts`, `useMarathonApi.ts`, locales, `marathonsGuards`, `marathonsPaths`)
- Targeted `npx next lint` on review page, `MarathonReviewPanel`, `[id]/page.tsx`, `paths.ts`, `useMarathonApi.ts`: no ESLint warnings or errors
- `npx eslint` on `tests/marathonsGuards.test.ts` and `tests/marathonsPaths.test.ts`: clean
- i18n JSON parses; `marathons.join` stays a string; `marathons.acceptLesson` / `marathons.backToReview` / `marathons.review.*` / `marathons.tab.*` present in `ru.json` and `en.json`

Unrelated pre-existing lint (editor, board, lessons, speaking games, catalog pages, `withLogin`, and similar) is outside this feature. Per the test request, lint fails this feature only if owned files have new errors. Owned files are clean, so repo-wide lint is a note, not a feature fail.

## Failures / gaps

- No `npm test` failures.
- Feature-owned lint: marathon review sources, locales, and marathon tests are clean.
- Review nits still open for manual QA, not automated blockers: accept/reject against a submitted lesson; list status refresh after return; in-lesson answers vs prod API may be empty/403 until backend deploy; guard tests remain source-string checks; `progressRowOf` vs `marathonReviewStatusOf` is type-only (`next.config.mjs` ignores build errors).

## Recommendation

- proceed to `/accept` (after `/test-manual`)
