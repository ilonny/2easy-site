# voice-record-constructor-toast log — ws1

- workstream: ws1
- plan: tiny bugfix, planning skipped
- status: done

## Done

- Constructor (`/editor/:id`) still shows the voice record button.
- Clicking record in constructor does not start the microphone; it shows the toast «Начните урок с любым учеником, чтобы записать ему голос».
- Lesson mode with a selected student still records as before.

## Files changed

- `src/app/editor/components/view/VoiceRecordExView/index.tsx`
- `src/app/editor/components/view/VoiceRecordExView/VoicePromptRecorder.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`

## Not done / blocked

- 

## Notes for review / test

- Teacher → `/editor/52921` → mic visible → click → toast, no recording UI.
- Teacher → `/lessons/52921?student_id=48` → click mic → recording starts.
