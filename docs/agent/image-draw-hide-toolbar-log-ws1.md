# image-draw-hide-toolbar log — ws1

- workstream: ws1
- plan: tiny follow-up, no separate plan
- status: done

## Done

- Hide the drawing toolbar while a stroke is in progress; show it again after pointer up.

## Files changed

- `src/app/editor/components/view/ImageDraw/ImageDrawOverlay.tsx`

## Not done / blocked

-

## Notes for review / test

- Pencil stays visible. Toolbar returns after the stroke so tools can be changed.
