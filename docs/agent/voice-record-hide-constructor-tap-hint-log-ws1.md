# voice-record-hide-constructor-tap-hint log — ws1

- workstream: ws1
- plan: tiny bugfix, planning skipped
- status: done

## Done

- Constructor no longer shows «Нажмите, чтобы записать» under the microphone, including `/editor/:id?student_id=…`.
- Constructor keeps «Здесь ученик запишет голос».
- Lesson mode with a selected student still shows «Нажмите, чтобы записать».

## Files changed

- `src/app/editor/components/view/VoiceRecordExView/index.tsx`

## Not done / blocked

- 

## Notes for review / test

- `/editor/52921` and `/editor/52921?student_id=48`: no «Нажмите, чтобы записать».
- `/lessons/52921?student_id=48`: «Нажмите, чтобы записать» remains.
