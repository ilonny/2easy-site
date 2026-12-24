# true-false-not-stated test notes

- kind: automated
- workstream: ws2
- plan: `docs/agent/true-false-not-stated-plan.md`

## Commands / checks run

```
npm run lint
npm test
npx next lint --file src/app/editor/components/editor/TrueFalse/index.tsx --file src/app/editor/components/editor/TrueFalse/types.ts --file src/app/editor/components/editor/hooks/useUploadTrueFalseEx.ts --file src/app/editor/components/view/TrueFalseExView/index.tsx
npx eslint src/app/editor/components/editor/TrueFalse/index.tsx src/app/editor/components/editor/TrueFalse/types.ts src/app/editor/components/editor/hooks/useUploadTrueFalseEx.ts tests/trueFalseNotStated.test.ts
npx eslint src/app/editor/components/view/TrueFalseExView/index.tsx
git show HEAD:src/app/editor/components/view/TrueFalseExView/index.tsx | npx eslint --stdin --stdin-filename src/app/editor/components/view/TrueFalseExView/index.tsx
git show HEAD:<owned editor/types/save> | npx eslint --stdin --stdin-filename <owned file>
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-24  
Review: `docs/agent/true-false-not-stated-review.md` (`ready_for_test`, blockers none)  
Canonical review: `2easy-backend/docs/agent/true-false-not-stated-review.md`  
Logs: `docs/agent/true-false-not-stated-log-ws2.md`  
Plan: site pointer + backend canonical `true-false-not-stated-plan.md`

Review test gap: helper + source-contract tests only; live constructor / play is for `/test-manual`. No tests were added. No product code was changed.

Did not deploy or commit.

## Results

- pass

### `npm test`

- exit 0
- 169/169 pass, 0 fail, 0 cancelled, 0 skipped
- `package.json` `scripts.test` includes `tests/trueFalseNotStated.test.ts`
- Those 10 tests ran in this suite:
  - normalize True/False/Not stated using the locked read rules
  - allowNotStated is on only for explicit true
  - legacy boolean sentences stay playable without allowNotStated
  - Not stated sentences play only when allowNotStated is on
  - checking compares normalized student value to normalized key
  - student hydrate keeps not_stated and legacy booleans
  - uncheck resets Not stated keys to True and save writes booleans only
  - editor checkbox, third choice, uncheck reset, and save persist allowNotStated
  - player shows Not stated, hydrates it, and scores with normalized equality
  - locked i18n labels ship in RU and EN

### `npm run lint`

- exit 1 (repo-wide, pre-existing)
- 525 errors, 70 warnings, 149 files with issues
- Remaining repo-wide failures are pre-existing. Feature-owned files did not introduce new lint errors.

Feature-owned lint:

| path | current | HEAD | notes |
|------|---------|------|-------|
| `src/app/editor/components/editor/TrueFalse/index.tsx` | clean | clean | ws2 owned |
| `src/app/editor/components/editor/TrueFalse/types.ts` | clean | clean | ws2 owned |
| `src/app/editor/components/editor/hooks/useUploadTrueFalseEx.ts` | clean | clean | ws2 owned |
| `src/app/editor/components/view/TrueFalseExView/index.tsx` | 8 errors, `@typescript-eslint/no-explicit-any` | same 8 `any` errors | pre-existing; line numbers shifted after the feature diff. Same sites: `rest`, answers blob, `data.id`, images, titleColor |
| `tests/trueFalseNotStated.test.ts` | clean (`eslint`) | n/a (new) | `next lint` does not report `tests/*.test.ts` |
| `src/i18n/locales/en.json` | n/a | n/a | outside `next lint` file reports |
| `src/i18n/locales/ru.json` | n/a | n/a | outside `next lint` file reports |
| `src/app/editor/components/editor/TrueFalse/styles.module.css` | n/a | n/a | CSS; `next lint` did not report this path |
| `package.json` | n/a | n/a | outside `next lint`; `scripts.test` lists the new file |

Repo-wide `npm run lint` listed only `TrueFalseExView/index.tsx` among owned True/False paths. Current vs HEAD `any` lines:

| current | HEAD | site |
|---------|------|------|
| 53:33, 54:41, 55:36 | 41:33, 42:41, 43:36 | `(rest as any)` |
| 169:32 | 155:32 | `(answers as any)` |
| 190:37, 210:22 | 176:37, 196:22 | `data.id as any` |
| 244:26 | 230:26 | `(data as any)?.images` |
| 282:31 | 264:31 | `(data as any)?.titleColor` |

Unrelated pre-existing lint (API, editor views, student pages, `withLogin`, and similar) is outside this feature. Per the review and this run: lint fails this feature only if owned True/False files have **new** errors. They did not, so repo-wide lint is a note, not a feature fail.

## Failures / gaps

- No `npm test` failures.
- Feature-owned lint: no new errors. `TrueFalseExView` still has the same 8 pre-existing `any` errors as HEAD.
- Review remaining automated gap, not a blocker: site tests are helper + source-contract and do not click the live editor or player.
- Manual QA still needed:
  - new True/False exercise shows checkbox default off; option off keeps True/False only
  - option on shows Not stated as a correct-answer choice; preview and student player show three options; Not stated can be marked correct
  - save, reload editor, reload lesson — `allowNotStated` and Not stated keys persist; student Not stated answers persist and rehydrate after refresh
  - uncheck resets Not stated keys to True, hides the third button, subsequent save stores booleans only
  - existing boolean True/False exercise with no `allowNotStated` still opens, plays, and scores as today
  - homework / marathon play reuse `TrueFalseExView`

## Recommendation

- proceed to `/accept` (after `/test-manual`)
