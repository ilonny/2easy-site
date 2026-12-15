# voice-record — full E2E after backend push

- date: 2026-12-15
- site: `http://localhost:3001` → API `https://api.2easyeng.com`
- lesson: `41082` / ex `649170` / q `5c10551c-010b-4584-98e6-ce2f9aa1941e`
- teacher: `lonnyfox@yandex.ru`
- student: `lonnyfox@bk.ru` (id `6704`, Дмитрий Горнак test)

## API + real MediaRecorder

| Step | Result |
|------|--------|
| Student login | ok (`studentId: 6704`) |
| Student record | `audio/mp4;codecs=opus` → `uploads/student-6704/…m4a` |
| Student upload Content-Type | `audio/mp4`, play ok |
| Student `/answer` write | 201, 1 clip |
| Teacher sees student clip | yes |
| Teacher plays student | ok |
| Teacher record reply | `audio/mp4` → `uploads/1169/…m4a`, 201 |
| Answer roles | `student`, `teacher` |
| Student sees teacher reply | yes + play ok |

Overall API check: **PASS**

## UI (teacher lesson mode)

- [x] Labels: «Дмитрий Горнак test» + «Учитель · яндекс почта»
- [x] Student Play → Pause
- [x] Teacher Play → Pause
- [x] Bubbles ~88% of exercise shell (full content column minus padding); wave fills bubble between controls

## UI (student)

- [x] Both authors visible
- [x] Teacher clip Play → Pause
- [x] Wave / bubble in content column (~838–900px)

## Verdict

**PASS** — full teacher ↔ student round-trip on prod API after backend push.

## Notes

- New clips are **m4a/mp4** (Safari-friendly).
- Student uploads use folder `uploads/student-{id}/`.
