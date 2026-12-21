# marathon-lesson-review test notes

- kind: manual
- workstream: (optional)
- plan: `docs/agent/marathon-lesson-review-plan.md`

## Commands / checks run

```
browser: http://localhost:3001 against prod API
teacher session restored as needed (token not printed)
guest session for /lesson_plans and /m/:hash
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-21  
Review: `docs/agent/marathon-lesson-review-review.md` (`ready_for_test`, blockers none)  
Automated: `docs/agent/marathon-lesson-review-test-automated.md` (`pass`)  
Logs: `docs/agent/marathon-lesson-review-log-ws1.md`, `docs/agent/marathon-lesson-review-log-ws2.md`, `docs/agent/marathon-lesson-review-log-ws3.md`

Did not deploy. Did not submit payments. Did not mutate marathon 6 (no invite, disable, save, or delete).

## Results

- pass

### 1. `/marathons/6?tab=review` list

- Pass. Проверка opened. Accordion `lonnyfox@yandex.ru` / «Уроков: 4» started collapsed.
- Expand showed four rows: title + «Нет ответа» only.
- No «Ответы», no JSON / `#ex_id` dump, no list «Принять» / «Отклонить».
- Row hrefs: `/marathons/6/review/1/2`, `/1/3`, `/1/4`, `/1/6`.

### 2. Lesson review route and GET /answer

- Pass. Click first row opened `/marathons/6/review/1/2`.
- Copy loaded: heading «Test Lesson», «English practice», exercises rendered.
- Network: `GET /lesson?id=52904` without `student_id`; `GET /ex/list?lesson_id=52904`.
- Answers requested as `GET /answer?lesson_id=52904&ex_id=…&student_id=6982` (copy id, not marathon id).
- Prod returned 403 on those `/answer` calls. Expected until backend deploy. Request shape was correct; empty in-lesson answers were not treated as a site fail. No answers dump on the screen.

### 3. Bottom accept / reject, idle

- Pass. Primary «Принять урок», secondary «Отклонить». Hint: «Урок ещё не отправлен. Принять или отклонить пока нельзя.»
- Both disabled (`disabled` / `data-disabled=true`). Idle clicks did not start loaders; button HTML stayed the label only. No review POST.

### 4. Back

- Pass. «К проверке» (`href=/marathons/6?tab=review`) returned to `/marathons/6?tab=review`. Проверка stayed selected; accordion collapsed again.

### 5. Card tabs and lesson chips

- Pass. `/marathons/6` without query opened Уроки.
- Участники: invite field, `lonnyfox@yandex.ru` Активен, seats `1 / 60`. Query became `?tab=participants`.
- Настройки: form with title «QA copies A 2026-12-21», Сохранить visible. Query became `?tab=settings`. Did not save.
- Lessons list rows show title and source (`Мои` / `2easy`) only. No «Копия» chip and no «Исходник» chip. Helper sentence still mentions исходник in prose.

### 6. Guest catalog

- Pass. After clearing the teacher session, `http://localhost:3001/lesson_plans` loaded without login: LESSON PLANS, level filters, lesson cards. Header showed Войти / Попробовать бесплатно.

### 7. Student marathon player smoke

- Pass. Guest `/m/498ecf7467b98379f61c3012fd749f94` showed «Вход в марафон», title «QA copies A 2026-12-21», email + «Получить пароль» / «У меня уже есть пароль». No crash.

Teacher session was restored after guest checks.

## Failures / gaps

- No UI regression on the seven requested checks.
- Marathon 6 participant is idle (`Нет ответа`), so accept/reject success, «Принято» / «Отклонено» without reload, and list status refresh after return were not exercised.
- In-lesson student answers stayed empty because prod `GET /answer` returned 403 for the marathon shadow student. Full answer hydration needs the backend access contract.
- Second lesson / second student answer isolation was not opened in this pass (only `/review/1/2`).
- Teacher review is `withLogin`; logged-out access to `/marathons/6/review/1/2` was not separately rechecked.

## Recommendation

- proceed to `/accept`
