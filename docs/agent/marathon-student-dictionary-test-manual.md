# marathon-student-dictionary test notes

- kind: manual
- workstream: (optional)
- plan: `docs/agent/marathon-student-dictionary-plan.md`

## Commands / checks run

```
Browser QA on http://localhost:3001 (2026-12-21)
Review: docs/agent/marathon-student-dictionary-review.md (ready_for_test, blockers none)
Automated: docs/agent/marathon-student-dictionary-test-automated.md (pass)

1. Guest /m/498ecf7467b98379f61c3012fd749f94
   - Cleared local session for guest browse, then restored teacher session after checks
   - Join/login visible: Email, «Получить пароль», «У меня уже есть пароль», password step with «Войти»
   - No «Словарь» button on guest join or login steps
   - No CRM /login link or redirect
2. Guest /lesson_plans
   - Catalog loaded without login: lesson cards, A2–A2+ filter, search «NYC WINTER»
3. Teacher CRM non-regression
   - Restored teacher session from /tmp/2easy_qa_token + /tmp/2easy_qa_profile.json (token not printed; hashes matched)
   - /profile?lessons loaded
   - Opened CRM student dictionary on /student-account/475: modal listed a word
   - Network: GET /api/dictionary/475?isLearned=false
   - Started CRM lesson /lessons/44596?session_id=…&student_id=475
   - lessonContentWrapper present, «Словарь» opened, Network GET /api/dictionary/475?isLearned=false&lessonId=44596
   - /lessons index is 404 (no src/app/lessons/page.tsx); /lessons/[id] still works
4. Marathon participant live dictionary
   - Browser session was teacher, not a marathon participant
   - Did not invent credentials or read participant passwords
5. Transport source without participant session
   - Guest cabinet/player did not call dictionary APIs
   - Loaded chunks:
     cabinet DictionaryModal source { kind: "marathon", hash }
     player LessonDictionaryLayer lessonId=playableCopyId source { kind: "marathon", hash }
     dictionaryListPath: crm → /dictionary/${studentId}; marathon → /marathon/public/${hash}/dictionary
   - /m/** source has no CRM /dictionary/ API literals
6. Prod API
   - Unauthenticated GET /marathon/public/:hash/dictionary → 401
   - Teacher token GET same path → 404
   - UI did not fall back to CRM /dictionary/:id
7. Marathon 401 / unauthorized
   - Guest /m/:hash/lessons/52904 redirected to /m/:hash join, not /login
   - Unauth dictionary 401 on /m/:hash left the URL on /m/:hash
   - Dictionary hooks toast on !res.ok and do not call checkResponse / /login
```

## Results

- pass

### Check details

| # | Check | Result |
|---|--------|--------|
| 1 | Guest `/m/:hash` join/login, no Словарь | pass |
| 2 | Guest `/lesson_plans` without login | pass |
| 3 | Teacher CRM dictionary + `/lessons/:id` | pass |
| 4 | Live participant cabinet/player dictionary | gap |
| 5 | Player/cabinet would call marathon dictionary API | pass (source + chunks) |
| 6 | Prod 404/401 without CRM fallback | expected, not a site fail |
| 7 | Marathon 401 stays off CRM `/login` | pass |

Teacher session remained restored after QA. Guest catalog and guest marathon join stayed available.

## Failures / gaps

- Live participant dictionary UX was not exercised: no marathon participant session in the browser. Cabinet «Словарь», player selection/add word, learned/delete/training, duplicate-add toast, and Network proof as a logged-in participant remain for `/accept` once a participant session exists. Credentials were not invented.
- Full marathon dictionary list/create against local backend with the new contract was not available. Prod returned 401 without token and 404 with a teacher token. That is expected until backend deploy, and is not a site fail because the UI did not fall back to CRM `/dictionary/:id`.
- `/lessons` without an id is 404 because the app only has `/lessons/[id]`. Teacher workspace is `/profile?lessons`. `/lessons/[id]` opened and CRM dictionary still called `/dictionary/:studentId`.
- Guest `/m/:hash/lessons/1` later landed on `/` (invalid copy id). A real playable id `52904` redirected a guest to the marathon cabinet, not `/login`.

## Recommendation

- proceed to `/accept`
