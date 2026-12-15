# course-attach-web log — ws1

- workstream: ws1
- plan: `docs/agent/course-attach-web-plan.md`
- status: done

## Done

- Added `ensureTeacherCourseCopy` / `needsCourseCopy` / `is2easyCatalogCourse`
- Attach modal copies foreign/catalog courses before `/course-relation/create`
- Unlocked attach on «Курсы 2EASY» cards (removed `hideContextMenu`)
- Unlocked «Прикрепить учеников» on catalog course page Actions
- Subscription / free-trial gate before copy-on-attach
- Refresh courses list after successful course attach

## Files changed

- `src/app/lessons/helpers/ensureTeacherCourseCopy.ts` (new)
- `src/app/lessons/components/AttachLessonModalForm/index.tsx`
- `src/app/lessons/components/LessonsList/index.tsx`
- `src/app/lessons/components/ProfileLessons/index.tsx`
- `docs/agent/course-attach-web-log-ws1.md`

## Not done / blocked

- —

## Notes for review / test

- Lessons/folders attach path unchanged (no copy)
- Edit/delete on 2EASY cards still gated by `canEdit`
- Manual «Добавить в Мои курсы» still available on catalog course page
- Free trial (`subscribe_type_id === 1`) redirects to `/subscription` on catalog attach
