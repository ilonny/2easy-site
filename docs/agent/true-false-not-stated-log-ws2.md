# true-false-not-stated log — ws2

- workstream: ws2
- plan: `docs/agent/true-false-not-stated-plan.md`
- status: done

## Done

- True/False editor shows checkbox **Добавить опцию "Not stated"** / **Add "Not stated" option**, default off.
- Option off: editor and player keep True / False only. Option on: third correct-answer choice and player **Not stated** button; Not stated can be the key.
- Uncheck hides the third option immediately and resets Not stated keys to True (`answer: true`).
- Editor load normalizes legacy boolean/string answers. Save persists explicit `allowNotStated` true/false and writes boolean True/False or `"not_stated"`.
- Player hydrate keeps `"not_stated"`. Checking uses normalized student value vs normalized sentence answer.
- Playable sentence: non-empty text and True/False, or Not stated when `allowNotStated` is true. Legacy boolean exercises without the flag still play.
- How-hint / how-steps mention Not stated when the option is on. Choice buttons stay English True / False / Not stated.
- Added `tests/trueFalseNotStated.test.ts` and registered it in `package.json` `npm test`.

## Files changed

- `src/app/editor/components/editor/TrueFalse/index.tsx`
- `src/app/editor/components/editor/TrueFalse/types.ts`
- `src/app/editor/components/editor/TrueFalse/styles.module.css`
- `src/app/editor/components/editor/hooks/useUploadTrueFalseEx.ts`
- `src/app/editor/components/view/TrueFalseExView/index.tsx`
- `src/i18n/locales/en.json`
- `src/i18n/locales/ru.json`
- `tests/trueFalseNotStated.test.ts`
- `package.json`

## Not done / blocked

- None for this workstream. Live constructor / lesson play was not opened here; that belongs to later manual QA.

## Notes for review / test

- `npm test` passed: 169 tests, 0 failed, including the new True/False Not stated cases.
- Repo-wide `npm run lint` still exits 1 on pre-existing issues. Owned editor/save/types files lint clean. `TrueFalseExView/index.tsx` still reports the same pre-existing `any` lines (`rest`, answers blob, `data.id`, images, titleColor); this stream did not add new `any`.
- Guest catalog endpoints were not touched. Homework / marathon play reuse `TrueFalseExView`.
- Manual QA: new True/False exercise, checkbox default off, turn on, mark Not stated correct, preview/play, save/reload, uncheck reset, legacy boolean exercise.
