# voice-record-editor-mic log — ws1

- workstream: ws1
- plan: tiny bugfix, planning skipped
- status: done

## Done

- Teacher on `/editor/52921` now sees the voice record button even without a selected student.
- Recording, stop, playback, and delete work in the lesson editor.
- Saving a clip still requires a student answer target (`student_id` or teacher + `activeStudentId`).

## Files changed

- `src/app/editor/components/view/VoiceRecordExView/index.tsx`

## Not done / blocked

- Lesson `52921` has no attached students, so a student cannot open it yet.

## Notes for review / test

- Repro before: teacher login → `/editor/52921` → exercise showed “Здесь ученик запишет голос” and no mic.
- After: mic is visible; click starts recording.
