# image-draw-tool-hides-toolbar log — ws1

- workstream: ws1
- plan: tiny follow-up, no separate plan
- status: done

## Done

- Selecting a drawing tool (pen, eraser, rectangle, ellipse, line, arrow) hides the toolbar so a small image is free to draw on.
- Pencil click reopens the toolbar while drawing stays on; a second pencil click exits draw mode.

## Files changed

- `src/app/editor/components/view/ImageDraw/ImageDrawOverlay.tsx`

## Not done / blocked

-

## Notes for review / test

- Color, stroke width, undo, and clear still keep the toolbar open.
- Toolbar still hides while a stroke is in progress.
- Pencil and zoom buttons stay visible.
- Checked on `/lessons/93` small device images: tool click hides the panel, drawing works on the uncovered area, pencil reopens the tools.
