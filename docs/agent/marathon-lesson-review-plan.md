# marathon-lesson-review plan

**Status:** approved

**Slug:** `marathon-lesson-review`

**Repo:** `2easy-site`. Контракт API фиксируется **сначала на backend**:  
`/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathon-lesson-review-plan.md`

Локальный сайт до деплоя backend ходит в **prod API**. In-lesson ответы проверять только против backend с новым доступом (локальный API). Не деплоить. Гостевой каталог и гостевой `/m/:hash` остаются доступны.

## Goal

На вкладке «Проверка» учитель видит аккордеон учеников и статусы уроков **без** сырого/JSON списка ответов. Клик по уроку открывает копию в режиме просмотра с ответами **выбранного** участника. Внизу урока — основная кнопка «Принять урок», визуально как ученическая «Отправить урок». После принятия статус «Принято» без перезагрузки страницы. Лоадер только у нажатого действия. Ошибки API видны. Возврат из урока — на вкладку проверки этого марафона.

## Backend contract this site depends on

Читать backend-план. Коротко:

1. **Ответы в уроке:** учитель-владелец вызывает существующий `GET /answer?lesson_id=<copy>&ex_id=&student_id=<participant.student_id>`. Больше не 403 для `origin=marathon`, если урок принадлежит марафону учителя. `POST /answer` в той же связке тоже разрешён. Unlock ученика не блокирует teacher review.
2. **Review:** `POST /api/marathon/:id/participants/:participantId/lessons/:marathonLessonId/review` тело `{ approved: true|false }`. Успех `{ success: true, progress }` с актуальными `approved_at` / `rejected_at` / `completed`. 404 если участник/урок не из марафона. Ошибка без утечки `error`.
3. **Идентификаторы:** `GET /marathon/:id/progress` уже отдаёт `participants[].student_id`, `lessons[].lesson_id` (копия) и `id`/`marathon_lesson_id`. Этого достаточно; новый marathon endpoint не нужен.
4. **Урок и упражнения:** `GET /lesson?id=<copy>` и `GET /ex/list?lesson_id=<copy>` для владельца копии уже 200. Страница проверки грузит их как обычный просмотр.
5. **Не использовать** dump `GET …/answers` в UI списка. Endpoint на backend может остаться.

Пока prod без п.1, упражнения в проверке останутся пустыми — это ожидаемый fallback, не маскировать JSON-дампом.

## Verified current state (code, 2026-12-21)

- [`MarathonReviewPanel.tsx`](src/app/marathons/components/MarathonReviewPanel.tsx): аккордеон на ученика; у каждого урока «Ответы» / «Принять» / «Отклонить». «Ответы» рисует `#ex_id / q_id: answer`. Все «Принять»/«Отклонить» получают общий `isLoading={isBusy}`.
- [`/marathons/[id]/page.tsx`](src/app/marathons/[id]/page.tsx): `tab` в локальном state, старт `"lessons"`. `isBusy={mutations.reviewLesson.isPending}`. `onReview` → `void mutateAsync(...)` без catch. Клик по одному уроку крутит **все** кнопки.
- [`useMarathonApi.ts`](src/app/marathons/hooks/useMarathonApi.ts) `reviewLesson`: `checkResponse(data)` **не бросает** при `success: false`. Мутация считается успешной, `invalidate` бежит, статус на экране может не смениться. Ошибка unique/500 с backend сейчас как раз такой JSON.
- `checkResponse` тостит `success: false`, но mutationFn всё равно `return data`.
- Ученический плеер [`/m/[hash]/lessons/[lessonId]`](src/app/m/[hash]/lessons/[lessonId]/page.tsx): `ExList` `isView` + внизу primary «Отправить урок». Образец для нижней кнопки учителя.
- Обычный учительский [`/lessons/[id]?student_id=`](src/app/lessons/[id]/page.tsx) грузит `ExList` с `activeStudentId`, но `GET /lesson-students` не отдаёт marathon origin, страница тянет CRM/ДЗ/сессию. **Не** использовать этот маршрут для проверки марафона.
- `useExAnswer` для учителя читает ответы только при положительном `activeStudentId` и валидном lesson id (`useEditorLessonId` / `params.id`). Маршрут проверки марафона **не** `/lessons/[id]`, поэтому как у плеера нужен `EditorLessonIdProvider` с id копии.
- `marathonReviewStatusOf`: `approved_at` или `completed` → «Принято».
- Guard-тест `tests/marathonsGuards.test.ts` сейчас требует `participantAnswers` в панели — после смены UX тест обновить.
- Вкладка после возврата: без `?tab=review` учитель попадёт на «Уроки».

## Scope

Только teacher marathon UI: review tab, новый экран проверки урока, marathon hooks/paths/i18n/tests. Не переписывать `/lessons/[id]`, `ExList`, ученический плеер, гостевой каталог — кроме точечного reuse `ExList` + `EditorLessonIdProvider` на **новой** странице.

### Locked UX

1. **Вкладка «Проверка»:** аккордеон учеников сохранить. Строка урока: название + статус (`Нет ответа` / `На проверке` / `Принято` / `Отклонено`). Кнопки «Ответы», «Принять», «Отклонить» и dump ответов **убрать**. Клик по строке (или явная кнопка «Открыть») ведёт на экран проверки.
2. **Маршрут учителя:** `/marathons/[id]/review/[participantId]/[marathonLessonId]` (имена сегментов можно уточнить в implement, путь зафиксировать в `paths.ts`). `withLogin`, только учитель-владелец карточки.
3. **Экран урока:** как просмотр урока — заголовок, `ExList` `isView`, `activeStudentId={participant.student_id}`, `lesson_id` копии из progress/lessons. Ответы выбранного ученика внутри упражнений. Не показывать ответы другого ученика.
4. **Низ экрана:** primary «Принять урок» (NextUI `color="primary"`, как «Отправить урок»). «Отклонить» оставить вторичной кнопкой **на этом экране**, не в списке. Лоадер только у нажатой кнопки (`acceptBusy` / `rejectBusy`). Disabled, если статус `idle` (нет сдачи) — как сейчас на списке; уже принятый можно оставить без повторного accept или показать статус «Принято».
5. **После успеха:** локальный статус / повторный progress без `location.reload`. «Принять» → «Принято». Ошибка API: toast + статус не менять; `reviewLesson` **бросает**, если `success: false` или нет `success`.
6. **Назад:** ссылка/кнопка на `/marathons/:id?tab=review`. Карточка читает `tab` из query и открывает «Проверка».
7. Список проверки после возврата показывает новый статус за счёт invalidate `marathon-progress`.

### Data on the review screen

- `useMarathonProgress` + lessons: найти participant (`student_id`, email/name), `marathon_lesson` (`lesson_id` копии), progress row.
- `getLesson(copyId)` / `getExList` без обязательного `student_id` на lesson GET (владелец копии).
- Ответы только через `ExList` → `GET /answer` с `student_id`.
- Review mutation: существующий `participantReview`. После успеха `invalidate` progress.

Нет `student_id` у участника → не открывать пустой урок молча; сообщение об ошибке.

## Out of scope

- Mobile.
- Правки `/lessons/[id]`, CRM-карточки ученика, ученический `/m` submit (кроме non-regression).
- Dump `GET …/answers` как запасной UI.
- Гостевой каталог, join/login.
- Деплой и проверка на prod API без нового backend-доступа.

## Risks

- Открыть `/lessons/:copyId?student_id=` → пустой roster, CRM chrome, нет кнопки принятия, возврат не на review tab.
- Забыть `EditorLessonIdProvider` → `GET /answer` без `lesson_id`, пустые ответы (уже ловили на плеере).
- Оставить общий `isPending` на любых оставшихся кнопках.
- `checkResponse` без throw → «успех» при `success: false`.
- Проверять in-lesson ответы на prod до выкладки backend → пустые упражнения; не возвращать JSON dump.
- Сломать `?tab=` / аккордеон / ученический плеер.

## Workstreams

Общий `[id]/page.tsx` принадлежит **ws1** (tab query + передача данных). Экран урока — **ws2**. `paths.ts` — **ws2**. Параллель ws1∥ws2 нельзя: список линкует маршрут из ws2. **ws3** после обоих: i18n, guards, `package.json` test list.

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws2 | Экран проверки урока: ответы ученика, «Принять урок» / «Отклонить», throw на ошибке review, путь назад | `src/app/marathons/[id]/review/**`, `src/app/marathons/lib/paths.ts`, `src/app/marathons/hooks/useMarathonApi.ts` | backend ws1+ws2 | Учитель видит упражнения копии и ответы выбранного `student_id`. Низ: primary «Принять урок». Только нажатая кнопка в loading. Успех → статус Принято без reload. `success: false` → throw/toast, статус прежний. Назад ведёт на `?tab=review` |
| ws1 | Вкладка проверки без dump/списочных accept; открытие урока; чтение `tab` | `src/app/marathons/components/MarathonReviewPanel.tsx`, `src/app/marathons/[id]/page.tsx` | ws2 | Аккордеон на месте. Нет «Ответы»/JSON и нет «Принять»/«Отклонить» в списке. Клик по уроку открывает review-маршрут с participant + marathonLessonId. `/marathons/:id?tab=review` открывает вкладку Проверка |
| ws3 | Строки, guards, не ломать marathon tests | `src/i18n/locales/ru.json`, `src/i18n/locales/en.json`, `tests/marathonsGuards.test.ts`, `tests/marathonsPaths.test.ts`, `package.json` | ws1, ws2 | Guards больше не требуют dump `participantAnswers` в панели; требуют review-маршрут, `tab=review`, throw на failed review. `npm run lint` и `npm test` зелёные |

Не отдавать `src/app/lessons/[id]/page.tsx`, `src/app/m/**`, `ExList`, guest pages ни одному стриму.

Порядок implement на сайте: **ws2 → ws1 → ws3**. До ручной проверки ответов нужен локальный backend с контрактом.

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`):

- [ ] Учитель: `/marathons/:id` → Проверка → раскрыть ученика: уроки со статусами, без сырых ответов и без кнопок Принять/Отклонить в списке.
- [ ] Клик по сданному уроку открывает просмотр копии; в упражнениях видны ответы **этого** ученика, не пустые поля и не JSON-список.
- [ ] Второй ученик / другой урок показывает свои ответы, без утечки предыдущего.
- [ ] Внизу primary «Принять урок»; лоадер только на ней. После успеха статус «Принято» без перезагрузки. Возврат на `?tab=review` — в списке тоже «Принято».
- [ ] «Отклонить» на экране урока ставит «Отклонено»; ошибка API показывает toast и не крутит чужие кнопки.
- [ ] Урок без сдачи можно открыть на просмотр; принять без сдачи нельзя (disabled), как раньше.
- [ ] Non-regressions: ученик проходит `/m/:hash` и «Отправить урок»; гость открывает каталог без логина; вкладки Уроки/Участники/Настройки марафона; обычный `/lessons/:id?student_id=` для CRM-ученика.

## Next

- Wait for user approval of this plan
- Backend plan first: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathon-lesson-review-plan.md`
- Then `/implement ws2` → `/implement ws1` → `/implement ws3`
- `/feature-review`
- `/test-automated` + `/test-manual`
- Stop on blockers
- `/accept`
