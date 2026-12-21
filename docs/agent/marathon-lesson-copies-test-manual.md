# marathon-lesson-copies test notes

- kind: manual
- workstream: ws1
- plan: `docs/agent/marathon-lesson-copies-plan.md`

## Commands / checks run

```
Local site: http://localhost:3001 (talks to prod API https://api.2easyeng.com)
Date: 2026-12-21, after backend deploy
Review: docs/agent/marathon-lesson-copies-review.md (ready_for_test, blockers none)
Automated: docs/agent/marathon-lesson-copies-test-automated.md (pass)
Teacher session: already authorized QA teacher from prior marathon checks.
Did not deploy. Did not complete payments. Did not print tokens or passwords.

Browser + API retest:
1. Teacher /marathons/6 copy card, picker, constructor, reorder, remove
2. Teacher /lesson_plans Мои уроки vs copies
3. Teacher /marathons/1 original 45408 banner/chip/constructor
4. Student /m/{hash} join, wrong password, forgot password
5. Guest /lesson_plans, /speaking_games, /cards, /m/{hash}
6. Teacher participants + review after join
```

## Results

- pass

Copy-on-add is live. Teacher flow and designer walk completed. Student join completed. Student cabinet, copy player, submit, and answer isolation were not finished: the join password is emailed and the mailbox was not available in this browser.

### Teacher QA

- Pass. `/marathons/6` lists only copies: chip «Копия», source «Мои» / «2easy», helper «В марафон добавляется копия…». Copy ids `52904/52905/52906/52908`; sources `41082` and `52567`.
- Pass. Picker tabs «Мои уроки» / «2easy», covers, search, «уже есть копия» + «Добавить ещё копию», footer «Будет создана копия…», empty search «Ничего не найдено.», Cancel closes.
- Pass. Repeat copies of the same source stay as separate rows.
- Pass. Constructor on first copy opens `/editor/52904?returnTo=%2Fmarathons%2F6`. Back href is `/marathons/6`.
- Pass. Reorder by row id swapped the first two lessons and was restored.
- Pass. «Убрать» on the create-from-scratch copy removed the marathon row, toast «Урок убран из марафона. Исходник в каталоге сохранён.» Source `52909` stayed in `/v2/catalog` with `is_marathon_copy=0`. Removed copy `52910` no longer opens (`400`).
- Pass. Teacher «Мои уроки» still shows «QA create copy 2026-12-21», «А», «Test Lesson». Hidden copies do not appear there.
- Pass. `/marathons/1` still has original `45408` «А», chip «Исходник», banner «Некоторые уроки ещё не скопированы…», constructor `/editor/45408?returnTo=%2Fmarathons%2F1`. Marathon 1 was not mutated; participants remain 0.
- Pass. Settings, participants, review tabs open. After join, participants show `1 / 60` and review lists the four copy rows as «Нет ответа».
- Pass. Copy exercise ids are distinct from source `41082` and from the second copy. Homework stays null.

### Student QA

- Pass. Guest `/m/498ecf7467b98379f61c3012fd749f94` shows «Вход в марафон», open-link hint, «Получить пароль», «У меня уже есть пароль».
- Pass. Wrong password: «Неверный email или пароль».
- Pass. Join of the QA mailbox showed «Пароль отправлен на почту» and created one active participant on marathon 6.
- Pass. «Забыли пароль» → «Выслать пароль» returns to the login form.
- Pass. Copy player `/m/.../lessons/52904` without a marathon student session returns to the join page. Public lessons without a session: `401`.
- Pass. Teacher owner `GET /lesson?id=52904` and `/ex/list` return the copy and 8 exercises.
- Gap. Cabinet, play of copy `lesson_id`, submit, and teacher review of real answers were not exercised: emailed password was not retrieved. Mailbox login was not available. Passwords were not invented or printed.
- Pass. `/m/6872cda83b1696fb73e113c6866c084a` still opens the join form for original marathon 1. Join was not submitted there.

### Guest non-regression

- Pass. After logout, `/lesson_plans` → «Уроки 2EASY» lists «A VERY NYC WINTER», «GLOW UP IN 2027», «FAMILY DINNER» without login. API guest catalog remains 249 lessons, all `user_id=1`, no copy titles.
- Pass. `/speaking_games` and `/cards` load without login.
- Note. After clearing the teacher session, leftover `saved_lessons_tab=userLessons` first showed the empty «Мои уроки» state until the 2easy tab was opened. Guest default after that tab click listed the public catalog.

### Designer

- Copy helper, chips, picker tabs, covers, repeat-add badge, and guest join layout match the locked UX.
- Lessons-tab helper, originals banner, source labels, «Копия»/«Исходник», and picker «уже есть копия» / «Добавить ещё копию» have low contrast.
- Constructor back label stays «← Мои уроки» while `returnTo` correctly goes to the marathon.
- Picker search placeholder stays hardcoded «Поиск».
- 2easy picker renders all 249 rows in one modal list.
- Review lists duplicate copy titles with no copy index, so two «Test Lesson» rows are indistinguishable.
- Review helper talks about sequential unlock on a marathon whose settings are «Открытый». «Принять» stays available on «Нет ответа».
- Join URL on local card is `http://localhost:3001/m/...`; guest join itself uses the intended «Вход в марафон» header.
- Teacher session on `/m/{hash}` keeps the teacher header instead of «Вход в марафон».
- Cover placeholders remain empty on QA marathons 1 and 6.
- Player URL briefly paints the lesson title, then redirects unsigned visitors to join.

## Failures / gaps

- No copy-contract fail after deploy.
- Student cabinet / copy player / submit / answer isolation still need the emailed password.
- Designer nits above are not blockers for the copy contract.

## Recommendation

- proceed to `/accept` for the copy-on-add teacher contract
- finish student cabinet, copy-id play, submit, and review isolation once the join mailbox can be opened
- do not treat designer contrast/copy nits as implement blockers unless product asks to fix them
