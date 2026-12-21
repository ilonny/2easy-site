# marathon-student-dictionary log — ws1

- workstream: ws1
- plan: `docs/agent/marathon-student-dictionary-plan.md`
- status: done

## Done

- Added optional dictionary transport source: default / bare `studentId` / `{ kind: "crm", studentId }` keeps CRM `/dictionary/:id` and `/lessons/:id/dictionary/words`.
- Marathon `{ kind: "marathon", hash }` uses only `GET/POST/DELETE /marathon/public/:hash/dictionary` and `PATCH /marathon/public/:hash/dictionary/learned`. Hash is `encodeURIComponent`-ed.
- `LessonDictionaryLayer`, `DictionaryModal`, `AddWordModal`, and `useDictionaryModal` accept optional `source`. Existing CRM callers that pass `studentId` keep compiling and the same default behavior.
- Marathon add-word uses `createWord` → `POST /marathon/public/:hash/dictionary` with `lessonId` from the layer/modal prop (playable copy id). `createWordsForLesson` stays CRM teacher-bulk only; marathon source skips bulk even if `bulkLessonId` is set.
- `POST /translate`, `GET /languages`, and `/speech/synthesize` are unchanged.
- Dictionary errors still toast via `parseApiErrorMessage`. No `/login` redirect was added, so marathon 401 stays on `/m` (existing `checkResponse` / `unauthorizedRedirectPath` already maps `/m` when callers use it).
- Did not edit `/m/**`, `apiPaths.ts`, tests, `package.json`, `/lessons/[id]`, ProfileLessons, teacher marathon pages, or guest catalog.

## Files changed

- `src/app/dictionary/types/index.ts`
- `src/app/dictionary/utils/dictionaryTransport.ts`
- `src/app/dictionary/hooks/useDictionary.ts`
- `src/app/dictionary/hooks/useDictionaryModal.ts`
- `src/app/dictionary/components/DictionaryModal/index.tsx`
- `src/app/dictionary/components/AddWordModal/index.tsx`
- `src/app/dictionary/components/LessonDictionaryLayer/index.tsx`
- `docs/agent/marathon-student-dictionary-log-ws1.md`

## Not done / blocked

- ws2 still owns `/m/**` wiring, `marathonApi.dictionary` / `dictionaryLearned` in `apiPaths.ts`, guards, and `package.json`.
- Did not deploy. Local site still talks to prod API until backend deploy.

## Notes for review / test

Public adapter API for ws2:

```ts
import type { TDictionarySource } from "@/app/dictionary/types";
// { kind: "crm", studentId: number } | { kind: "marathon", hash: string }

// Player: pass playable copy id as lessonId
<LessonDictionaryLayer
  ref={dictionaryRef}
  lessonId={playableCopyId}
  source={{ kind: "marathon", hash }}
/>
dictionaryRef.current?.openAddWord(selection); // no studentId
dictionaryRef.current?.openDictionary();       // studentId optional in marathon mode

// Cabinet: full participant dictionary, no lesson filter
<DictionaryModal
  isOpen={open}
  onClose={...}
  source={{ kind: "marathon", hash }}
/>
```

Also available:

- `useDictionary(studentId)` — CRM, unchanged
- `useDictionary({ kind: "marathon", hash })`
- `AddWordModal` `source` + `lessonId` (do not pass `profile.studentId` as CRM key on `/m/**`)
- helpers in `src/app/dictionary/utils/dictionaryTransport.ts`: `resolveDictionarySource`, `dictionaryListPath`, `dictionaryCreatePath`, `dictionaryLearnedPath`, `dictionaryDeletePath`

CRM non-regression:

- `/lessons/[id]` still mounts `LessonDictionaryLayer` with `defaultAddWordStudentId` and calls `openDictionary(studentId)` / `openAddWord` / `openAddWordForLesson`.
- ProfileLessons still opens `<DictionaryModal studentId={Number(studentId)} />`.
- Teacher bulk remains `openAddWordForLesson` → `createWordsForLesson`.

Checks:

- `npx next lint` on changed dictionary files: clean.
- `npx tsc --noEmit` has pre-existing repo errors; none in `src/app/dictionary/**` or in DictionaryModal/LessonDictionaryLayer CRM call sites.
- Marathon dictionary network against local backend is ws2 + local API, not this stream.
