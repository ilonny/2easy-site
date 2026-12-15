# voice-record — implement log (ws1)

## Done

- Backend: `attachmentRoutes` allowlist + mime base before `;` (`audio/webm`, `ogg`, `wav`, `aac`, `m4a`).
- Site: template `voice-record` («Запись аудио», no desc), editor (Let's practice, one prompt, «Добавить еще»), student view with MediaRecorder + waveform, answers JSON `{clips:[{id,path,durationMs,peaks}]}`.
- Mobile: `react-native-audio-recorder-player@3.6.12`, VoiceRecordEditor + VoiceRecordExView, templates/ExViewRouter/i18n, mic Info.plist text updated.

## Follow-ups

- WaveformBars: overlay progress (fixes first-play stutter); normalize peaks; bars stretch (no max-w).
- Full-width clip + recording bar (site + mobile).
- Lesson mode: teacher persist with `activeStudentId`; voice answer hook polls in lesson.
- Dirty until remote has paths; never persist empty while local upload pending.
- **Prod:** `/upload-photos` accepts student tokens via `getCurrentActor` (deployed).

## Manual check

1. Create exercise from template → save → reload.
2. Student: record 2 clips; first playback smooth; bar full width.
3. Teacher in lesson mode + selected student: record → clip visible with author label.
4. Mobile: same width/merge behavior after rebuild.
