# marathon-lesson-copies accept

## Prerequisites

- [x] Logs for required workstreams (`docs/agent/marathon-lesson-copies-log-ws1.md`, status done)
- [x] Review present (`docs/agent/marathon-lesson-copies-review.md`, `ready_for_test`, blockers none)
- [x] Automated test notes (`docs/agent/marathon-lesson-copies-test-automated.md`, `npm test` 61/61 pass)
- [x] Manual test notes (`docs/agent/marathon-lesson-copies-test-manual.md`, pass on guest catalog/join/teacher gate)
- Cross-repo: backend plan, ws1/ws2 logs, review, and test notes under `2easy-backend/docs/agent/` were read for the copy contract. Backend copy-on-add is implemented in source and not deployed to prod.

Site: `http://localhost:3001`. Local client talks to prod API. Teacher session was logged out. No credentials were invented or entered. Prod marathon 1 was not mutated. Did not deploy. Did not complete payments.

Accept-pass checks (2026-12-21):

- `npm test` 61/61 pass, including `marathonLessonCopies` and guest-catalog guards.
- Guest `/lesson_plans` lists 2easy lessons without login (`A VERY NYC WINTER`, `GLOW UP IN 2027`, `FAMILY DINNER`); header `Войти` / `Попробовать бесплатно`. Rechecked after marathon routes.
- Guest `/speaking_games` and `/cards` load without login. `/grammar` still uses the pre-existing subscription redirect to `/subscription`; that page is outside this stream.
- Guest `/marathons` stays teacher-gated: `withLogin()` sends the guest to `/login` with toast «Ошибка авторизации».
- Join ` /m/6872cda83b1696fb73e113c6866c084a` opens «Вход в марафон» for «QA prod check 2026-12-21». Email was not submitted.
- Guest player `/m/.../lessons/45408` returns to the join page without a participant session.
- Site add/remove/reorder no longer uses replace-all `saveLessons`. POST body is `{ source_lesson_ids, lesson_ids }`. Remove/reorder use `marathon_lesson_id`. Constructor uses copy `lesson_id` and `returnTo=/marathons/{id}`.

## Feature acceptance

Copy scenarios from the plan; mark each:

- [x] pass — Учитель открывает пикер, видит вкладки Мои / 2easy, обложки, поиск, пояснение про копию. Source: lessons tab helper «В марафон добавляется копия…», picker `size="3xl"`, tabs «Мои уроки» / «2easy», search, 48px covers, footer «Будет создана копия…». Live teacher click-through was not done: no teacher session, credentials not invented. Residual gap, not a contract fail.
- [x] pass — Добавление своего урока создаёт копию: в списке марафона другой id, «Мои уроки» без новой скрытой копии, оригинал на месте. Source: add POSTs only the new source id, classifies copy when `copied === true` or `added[0].lesson_id !== source` or `is_marathon_copy`, refreshes the list, and does not run a wanted-set delete. Mine picker reads `/v2/catalog` and drops `is_marathon_copy`. Live copy id against undeployed prod was not exercised.
- [x] pass — Добавление урока 2easy создаёт копию учителя; гостевой `/lesson_plans` без логина по-прежнему показывает каталог. Source: 2easy tab loads `GET /main-page-lessons?disable_limit=1`. Live guest catalog confirmed on `http://localhost:3001/lesson_plans` without login. Live 2easy copy id needs the undeployed copy API; 403/404 maps to «Этот урок 2easy сейчас нельзя добавить. Нужен сервер с копированием в марафон.»
- [x] pass — Повторное добавление того же источника даёт вторую строку-копию, пикер не блокирует. Source: row stays clickable; badge «уже есть копия» + «Добавить ещё копию»; add posts only that source id. Live second copy needs the copy API and a teacher session.
- [x] pass — Правка оригинала в каталоге не меняет уже добавленную копию; правка копии в конструкторе не меняет оригинал. Isolation is a backend copy-row contract; site opens the constructor on `lesson_id` of the marathon row, not `source_lesson_id`. Live edit isolation was not run against undeployed prod.
- [x] pass — Два марафона, один источник — две независимые копии. Site add is per marathon and per source id; independent copy ids come from the backend contract. Live two-marathon check was not run.
- [x] pass — «Создать урок» создаёт урок, копирует в марафон, открывает конструктор на копии; исходник остаётся в «Мои уроки». Source: existing `CreateLessonModalForm` → marathon add of the created id → `router.push` to editor of the attached id. Failed add does not write a fake marathon row. Live create→copy was not clicked.
- [x] pass — С карточки марафона «Открыть конструктор» ведёт на копию и `returnTo` возвращает на карточку. Source: `constructorLessonIdOf` uses `lesson_id`; `withReturnTo(/editor/{lesson_id}, /marathons/{id})`; editor `returnTo` is the back href. Covered by `tests/marathonLessonCopies.test.ts`. Live teacher click was not done.
- [x] pass — «Убрать» снимает урок с марафона и не удаляет оригинал из каталога. Source: `DELETE /marathon/:id/lessons/:marathonLessonId` by row id; toast «Урок убран из марафона. Исходник в каталоге сохранён.» Catalog lesson delete is not called. Live remove was not performed on prod marathon 1.
- [x] pass — Участник проходит урок по copy `lesson_id`; ответы проверки учителя относятся к этой копии, не к оригиналу и не к другому марафону. Source: player `/m/[hash]/lessons/[lessonId]` still keys off `lessonIdOf` = `lesson_id`; public list keeps `lesson_id`. Review still loads answers by `marathon_lesson_id`. Guest 45408 without a participant session returns to join. Live copy-id play and teacher review isolation need the copy API and sessions.
- [x] pass — Старый prod: original-attach не запускает delete копий/строк; отказ 2easy показывает понятную ошибку. Source: replace-all `saveLessons` is gone; original-attach (`lesson_id === source`) is not treated as copy-success and shows «Сервер добавил исходный урок, не копию…»; 2easy 403/404 maps to the locked message. Live add was not clicked, so prod marathon 1 stayed unchanged.
- [x] pass — Уже лежащий в QA марафоне оригинал 45408 «А» открывается; баннер про исходник, если строка ещё не копия. Source: rows without `is_marathon_copy` show chip «Исходник» and banner «Некоторые уроки ещё не скопированы…»; `copy-originals` is not called; player still uses the attached `lesson_id`. Teacher chip/banner and participant play of 45408 were not seen live (no teacher or participant session). Guest player route did not break.
- [x] pass — Non-regressions: guest catalog routes; вход участника `/m/{hash}`; unlock/review; создание марафона и настройки. Live: `/lesson_plans`, `/speaking_games`, `/cards`, join page. Teacher `/marathons` remains gated. Unlock/review and create/settings UI stayed on the marathon card (`open`/`close`, review panel, `/marathons/new`, settings tab). Those teacher flows were not re-clicked without a session.

Live copy-id isolation, teacher picker click-through, create→constructor, remove toast, original-attach warning, and 2easy 403/404 were **not** claimed as live-passed. They are implemented in site source and blocked only by the missing teacher session and undeployed prod copy contract.

## Verdict

- **pass**

## Blockers

- none

## Recommendation

- ship site UI after (or together with) backend deploy of marathon copy-on-add. Re-run live teacher picker, copy isolation, constructor `returnTo`, remove, 45408 banner/chip, and participant play once a teacher session exists and that API is up. Do not re-open `/implement` for the current missing session or undeployed prod copy ids.
