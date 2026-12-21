# marathons test notes

- kind: automated
- workstream: (optional)
- plan: `docs/agent/marathons-plan.md`

## Commands / checks run

```
npm run lint
npm test
npx next lint --file <ws2/ws3 owned sources and new marathon/upgrade files>
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-21  
Review: `docs/agent/marathons-review.md` (`ready_for_test`, blockers none)  
Logs: `docs/agent/marathons-log-ws2.md`, `docs/agent/marathons-log-ws3.md`

`package.json` `npm test` already lists marathon, tariff, and create-student files. No new tests were added: review blockers are none, and remaining review test gaps are live browser checks for `/test-manual`.

## Results

- pass

### `npm test`

- exit 0
- 49/49 pass, 0 fail
- Covers ws2: `marathonsPaths`, `marathonsJoin`, `marathonsSettings`, `marathonsGuards`
- Covers ws3: `tariffs`, `createStudentUpgrade`, `createStudentModalClassNames`
- Non-feature suite still included: `tablesModel`, `visibleCatalogItems`

### `npm run lint`

- exit 1 (repo-wide)
- 525 errors, 70 warnings, 149 files with issues
- New feature sources lint clean: `src/app/marathons/**`, `src/app/m/**`, `planUpgrade.ts`, `PlanUpgradeRequiredModal.tsx`, `MainFaq`
- Modified owned files that still report lint keep the same issues as `HEAD` (line numbers shifted only):

| File | Owner | Issues | vs HEAD |
|------|-------|--------|---------|
| `src/api/index.tsx` | ws2 | 5× `@typescript-eslint/no-explicit-any` | same 5 errors |
| `src/app/BodyContainer.tsx` | ws2 | `FC<any>` | same |
| `src/subscribe/context/index.tsx` | ws3 | `useEffect` missing `getSubscribe` (warning) | same |
| `src/app/student/components/CreateStudentModalForm/index.tsx` | ws3 | `chosenStudent?: any` | same |
| `src/app/student/components/StudentList/index.tsx` | ws3 | unused `e` | same |
| `src/app/student/hooks/useStudentList.ts` | ws3 | `Array<any>` + `useMemo` workspace warning | same |
| `src/payment/lib/cloudpayments.ts` | `src/payment/**` glob, file not modified | `new () => any` | same |

Unrelated pre-existing lint (editor, board, lessons, speaking games, catalog pages, `withLogin`, and similar) is outside this feature. Per the test request, that is not treated as a feature fail.

## Failures / gaps

- No `npm test` failures.
- Feature-owned lint: no new errors on marathon/tariff change files. Remaining owned-file lint matches pre-existing `HEAD`.
- Review nits still open for manual QA, not automated blockers: live join/player, closed-mode open/close, teacher review, live checkout, school addon widget. Guard tests remain source-string checks.

## Recommendation

- proceed to `/accept` (after `/test-manual`)
