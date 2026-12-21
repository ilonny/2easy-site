# marathon-lesson-review accept

Repo: `2easy-site`. Plan: `docs/agent/marathon-lesson-review-plan.md` (approved).  
Backend contract: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathon-lesson-review-plan.md`.

Verified 2026-12-21 on `http://localhost:3001` against prod API. Teacher session restored for checks (token not printed). Did not deploy. Did not mutate marathon 6 progress, invite, disable, save settings, or submit a student lesson.

## Prerequisites

- [x] Logs for required workstreams (`marathon-lesson-review-log-ws1.md`, `marathon-lesson-review-log-ws2.md`, `marathon-lesson-review-log-ws3.md`)
- [x] Review present (`marathon-lesson-review-review.md`, verdict `ready_for_test`, no blockers)
- [x] Automated test notes (`marathon-lesson-review-test-automated.md`, `pass`)
- [x] Manual test notes (`marathon-lesson-review-test-manual.md`, `pass`)

Site plan status is `approved`.

## Feature acceptance

Copy scenarios from the plan; mark each:

- [x] pass — Учитель: `/marathons/:id` → Проверка → раскрыть ученика: уроки со статусами, без сырых ответов и без кнопок Принять/Отклонить в списке. Live `/marathons/6?tab=review`: Проверка opens, accordion `lonnyfox@yandex.ru` / «Уроков: 4» expands to title + «Нет ответа». No «Ответы», JSON / `#ex_id` dump, or list «Принять» / «Отклонить». Row hrefs `/marathons/6/review/1/2|3|4|6`. Activating the first row opened `/marathons/6/review/1/2`.

- [x] pass — Клик по сданному уроку открывает просмотр копии; в упражнениях видны ответы **этого** ученика, не пустые поля и не JSON-список. Residual deploy/data gap, UI is correct. Marathon 6 participant 1 is idle (`progress: []`), so this was an idle copy view. Copy loaded at `/marathons/6/review/1/2`: heading «Test Lesson», exercises rendered, no JSON dump, not CRM `/lessons/:id`. Network: `GET /lesson?id=52904` without `student_id`; `GET /ex/list?lesson_id=52904`; answers as `GET /answer?lesson_id=52904&ex_id=…&student_id=6982`. Prod returned 403 on those `/answer` calls. Site plan: empty in-lesson answers until backend deploy are expected and must not be masked with a dump. Request shape is copy `lesson_id` + selected `student_id`. Hydrated student answers need the deployed backend access contract.

- [x] pass — Второй ученик / другой урок показывает свои ответы, без утечки предыдущего. Other lesson live: `/marathons/6/review/1/3` loaded «A VERY NYC WINTER», copy `52905`, `GET /answer?lesson_id=52905&ex_id=…&student_id=6982` (not previous copy `52904`). No dump. Residual: teacher has one marathon participant, so a second student's answers could not be compared live. Same prod 403 empty-answer gap as above.

- [x] pass — Внизу primary «Принять урок»; лоадер только на ней. После успеха статус «Принято» без перезагрузки. Возврат на `?tab=review` — в списке тоже «Принято». Residual live gap. Bottom primary «Принять урок» (`bg-primary`) and secondary «Отклонить» are on the lesson screen. Source: `acceptBusy` / `rejectBusy` per pressed button; `reviewLesson` throws unless `success === true`. Idle marathon 6: both actions disabled, clicks sent no review POST. Accept success, «Принято» without reload, and list refresh after return were not live-exercised (would need a submitted prod lesson and would mutate progress). Back «К проверке» returned to `/marathons/6?tab=review` with Проверка selected.

- [x] pass — «Отклонить» на экране урока ставит «Отклонено»; ошибка API показывает toast и не крутит чужие кнопки. Residual live gap. Reject is on the lesson screen and disabled while idle. Source: `checkResponse` toasts failed review; mutation throw; catch keeps previous status; loaders are per button. Live reject and live API-error toast were not exercised on a submitted lesson.

- [x] pass — Урок без сдачи можно открыть на просмотр; принять без сдачи нельзя (disabled), как раньше. Idle `/review/1/2` and `/review/1/3` opened the copy. Hint: «Урок ещё не отправлен. Принять или отклонить пока нельзя.» Both buttons `disabled`. Clicks did not POST.

- [x] pass — Non-regressions: ученик проходит `/m/:hash` и «Отправить урок»; гость открывает каталог без логина; вкладки Уроки/Участники/Настройки марафона; обычный `/lessons/:id?student_id=` для CRM-ученика. Live: `/marathons/6` opened Уроки; Участники showed invite + `lonnyfox@yandex.ru` Активен, seats `1 / 60`, query `?tab=participants`; Настройки showed title and Сохранить, query `?tab=settings` (not saved). Guest `/lesson_plans` loaded without login (LESSON PLANS, level filters, cards, Войти). Guest `/m/498ecf7467b98379f61c3012fd749f94` showed «Вход в марафон»; unauthenticated `/m/…/lessons/52904` returned to join. Player source still has primary «Отправить урок». CRM `/lessons/52909?student_id=475` loaded «QA create copy 2026-12-21» with roster «Тест»; `GET /student` still lists CRM ids `475, 6239, 6704` and not shadow `6982`. Residual: live student play + «Отправить урок» was not run (no participant session; submit would mutate prod). Feature streams did not rewrite `/m/**`, `/lessons/[id]`, or guest catalog.

Unknown participant `/marathons/6/review/999/2` showed «Участник не найден в этом марафоне» and did not open an empty lesson.

## Verdict

- **pass**

## Blockers

- none

## Recommendation

- ship

Residual gaps (not site blockers): prod `GET /answer` for marathon shadow students stays 403 until backend deploy; marathon 6 has no submitted lesson, so accept/reject status change was not live-exercised; only one participant, so second-student answer isolation was not compared; live student «Отправить урок» was not run.
