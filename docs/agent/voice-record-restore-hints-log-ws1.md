# voice-record-restore-hints log — ws1

- workstream: ws1
- plan: tiny bugfix, planning skipped
- status: done

## Done

- Restored constructor hints around the microphone:
  - above: «Выберите ученика, чтобы слушать и записывать ответы»
  - below: «Здесь ученик запишет голос»
- Lesson mode with a selected student still shows «Нажмите, чтобы записать».

## Files changed

- `src/app/editor/components/view/VoiceRecordExView/index.tsx`
- `src/app/editor/components/view/VoiceRecordExView/VoicePromptRecorder.tsx`

## Not done / blocked

- 

## Notes for review / test

- Teacher → `/editor/52921`: both original hints visible with the mic; click still shows the start-lesson toast.
- Teacher → `/lessons/52921?student_id=48`: tap-to-record hint under the mic.
