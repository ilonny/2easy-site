# image-draw log — ws2

- workstream: ws2
- plan: `docs/agent/image-draw-plan.md`
- status: done

## Done

- SVG overlay on `image` exercises: pen, eraser, text, shapes, color, width, undo, clear.
- Live session layer via `/api/lesson/media/ws` + `/lesson/image-draw`.
- Homework personal layer via `ex_answer` `img:<n>`.
- Group live uses shared session layer, not `activeStudentId`.
- Board widgets and catalog preview disable the editor.
- Reset on live lesson sends `session_id`.

## Files changed

- `src/app/editor/components/view/ImageDraw/*`
- `src/app/editor/components/view/ImageExView/index.tsx`
- `src/app/editor/components/view/ExList/index.tsx`
- `src/app/editor/components/view/ResetAnswersControl/index.tsx`
- `src/app/lessons/mediaSync/*`
- `src/app/lessons/[id]/page.tsx`
- `src/app/editor/[id]/page.tsx`
- `src/app/board/components/BoardExerciseOverlay/index.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`

## Not done / blocked

-

## Notes for review / test

- `npm test` run after implementation.
- Browser check still needed for live two-tab sync.
