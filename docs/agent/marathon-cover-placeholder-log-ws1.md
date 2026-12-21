# marathon-cover-placeholder log — ws1

- workstream: ws1
- plan: focused UI fix requested without a new pipeline plan
- status: done

## Done

- Missing marathon covers now use the same `create_lesson_bg_card.png` placeholder as lesson cards.
- Placeholder is shown on the teacher list, teacher card, public join page, participant cabinet, and marathon lesson thumbs.

## Files changed

- `src/app/marathons/components/MarathonCover.tsx`
- `src/app/marathons/page.tsx`
- `src/app/marathons/[id]/page.tsx`
- `src/app/marathons/components/MarathonLessonPicker.tsx`
- `src/app/m/[hash]/page.tsx`

## Not done / blocked

- none

## Notes for review / test

- Verified on guest public join, teacher list, and teacher card.
- Lesson catalog uses the same `create_lesson_bg_card.png`.
- Full UI notes: `docs/agent/marathon-ui-review.md`.
