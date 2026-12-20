# image-draw-editor-hover log — ws1

- workstream: ws1
- plan: tiny fix, no plan
- status: done

## Done

- Restored editor hover chrome on homework edit: dashed border and the three-dots menu with «Редактировать задание».
- Drawing work had passed `isView` into `ExList` on the editor page for homework lessons, which hid edit controls.

## Files changed

- `src/app/editor/[id]/page.tsx`

## Not done / blocked

-

## Notes for review / test

- Check `/editor/<homeworkId>`: hover shows dashed border and three-dots; menu opens «Редактировать задание».
- Lesson editor `/editor/<lessonId>` should keep the same hover/edit controls.
- Reproduced on prod as `ami865009@gmail.com`, homework `/editor/51541`: 12 exercises, 0 edit menus. Local fix restores 12 menus. Prod still needs the site deploy.
