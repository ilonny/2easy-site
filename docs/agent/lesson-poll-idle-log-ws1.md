# lesson-poll-idle log — ws1

- workstream: ws1
- plan: skipped (user said «делай»)
- status: done

## Done

- Kept live answer poll intervals at 5s teacher / 7s student.
- Answer poll still skips offscreen exercises and now also skips a hidden tab, then wakes immediately when the tab is visible again.
- HTTP `/lesson-focus` for timer/media runs on first load, as 1.2s fallback while the lesson WebSocket is closed, and once on tab return. While WS is open it only checks locally every 2s.
- Student focus-scroll poll stays 8s while the tab is visible, because WS does not carry focus-only scroll.
- Student `/ex/list` stays 10s while visible and skips fetch on a hidden tab, refetching immediately on return.

## Files changed

- `src/app/editor/hooks/useExAnswer.ts`
- `src/app/lessons/mediaSync/useLessonMediaSync.ts`
- `src/app/lessons/[id]/page.tsx`
- `tests/lessonPollIdle.test.ts`
- `package.json`

## Not done / blocked

- Not deployed.
- Live two-browser lesson session was not run in this pass.

## Notes for review / test

- Do not raise answer wait times.
- Guest catalog routes were not changed.
- `npm test`: 172 pass, including `tests/lessonPollIdle.test.ts`.
