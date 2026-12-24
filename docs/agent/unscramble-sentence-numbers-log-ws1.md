# unscramble-sentence-numbers log — ws1

- workstream: ws1
- plan: tiny follow-up, planning skipped
- status: done

## Done

- Student/teacher `UnscrambleWordsExView` now labels each sentence group with «Предложение N» / «Sentence N», matching the constructor.
- Numbering stays visible after completion, when the shuffled pools hide.

## Files changed

- `src/app/editor/components/view/UnscrambleWordsExView/index.tsx`
- `src/app/editor/components/view/UnscrambleWordsExView/styles.module.css`
- `tests/unscrambleFilledSlotWidth.test.ts`

## Not done / blocked

-

## Notes for review / test

- Constructor preview reuses this view, so numbers appear there too.
- Ticket screenshot of the completed exercise had no numbers; this view never rendered them before. The follow-up adds them.
