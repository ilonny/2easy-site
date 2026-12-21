# marathon-lesson-copies plan

**Status:** approved

**Slug:** `marathon-lesson-copies`

**Repo:** `2easy-site`. Контракт API фиксируется **сначала на backend**:  
`/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathon-lesson-copies-plan.md`

Локальный сайт до деплоя backend ходит в **prod API**. Нужны fallbacks, пока prod ещё прикрепляет оригиналы. Не деплоить. Не завершать платежи. Гостевой каталог (`/lesson_plans` без логина, `/speaking_games`, `/cards`, `/grammar`) остаётся доступен.

## Goal

На карточке марафона учитель добавляет готовые уроки из двух источников (**Мои уроки** и **2easy**) и создаёт урок с нуля через существующий конструктор. В марафон всегда попадает **копия**: исходник не меняется, правки марафона не портят каталог. Учитель открывает конструктор на копии. UI явно говорит, что добавляется копия.

## Cross-repo

1. Backend ws1 — copy-on-add + schema + migrate endpoint.
2. Backend ws2 — скрытие копий из каталогов.
3. Site **ws1** этого плана — после появления контракта в backend-плане; implement сайта можно начинать, когда backend-план утверждён, но ручная проверка copy id — после локального/задеплоенного backend. Пока prod старый: fallbacks ниже.

Поля брать из backend-плана: `copied`, `added[]`, `lesson_id` (копия), `source_lesson_id`, `is_marathon_copy`, `POST …/lessons/copy-originals`.

## Verified current state (code, 2026-12-21)

- [`MarathonLessonPicker.tsx`](src/app/marathons/components/MarathonLessonPicker.tsx): кнопки «Добавить свой урок» и «Создать новый урок». Каталог: `useLessons(undefined, undefined, true, true)` → `GET /lessons?include_course_lessons=1`. Поиск есть. Обложек, меток источника и вкладки 2easy нет. Клик сразу закрывает модалку и шлёт source id.
- `GET /lessons` учителя на backend в personal может включать `user_id=1`, поэтому 2easy уроки **могут** уже мелькать вперемешку без подписи. Отдельного гостевого `/main-page-lessons` пикер не вызывает. «Мои уроки» на `/lesson_plans` идут через `/v2/catalog` без 2easy.
- `addLesson` отказывается, если `selectedIds.includes(id)` — второй раз тот же оригинал добавить нельзя. После копий `selectedIds` станут id копий, и проверка по source id перестанет ложно блокировать — так и должно быть.
- `CreateLessonModalForm` → `onSuccess(createdLessonId)` → `addLesson(createdLessonId)` прикрепляет **созданный** id, конструктор не открывается.
- [`saveLessons`](src/app/marathons/hooks/useMarathonApi.ts): POST всех `lesson_ids`, затем DELETE строк, чей `lesson_id` нет в wanted set, затем reorder по `lesson_id`. Если backend начнёт возвращать **copy id**, этот цикл **удалит только что созданные копии**. Контракт клиента обязан смениться.
- Карточка [`/marathons/[id]`](src/app/marathons/[id]/page.tsx) передаёт в пикер только `onChange(lessonIds)`. Кнопки «открыть конструктор» нет.
- Плеер `/m/[hash]/lessons/[lessonId]` открывает `lessonIdOf` = `lesson_id` строки. После копий это id копии — менять плеер не нужно, если список отдаёт copy id.
- Empty state: «Добавьте уроки из своих материалов».

## Scope

Только `src/app/marathons/**`, marathon i18n-ключи, marathon tests, при необходимости `package.json` scripts.test. Не править `CreateLessonModalForm`, `useLessons`, каталог `/lesson_plans`, гостевые страницы — пикер сам грузит два источника.

### Locked UX (designer)

Иерархия на вкладке «Уроки»:

1. Короткий поясняющий текст: «В марафон добавляется копия урока. Исходник в каталоге не меняется. Правки здесь не меняют оригинал.»
2. Две кнопки одного ряда: **Добавить урок** (primary) и **Создать урок** (bordered). Убрать формулировку «Добавить свой урок».
3. Список уже добавленных: обложка 48px, название, чип **Копия** (или **Исходник**, если `is_marathon_copy` ложь / старый prod), подпись источника «Мои» / «2easy» если известно, режим доступа как сейчас, **Открыть конструктор**, порядок ↑↓, **Убрать**.
4. Конструктор: `/editor/{lesson_id}?returnTo=/marathons/{marathonId}` через существующий `withReturnTo`. Открывать id **копии** (`lesson_id` строки), не `source_lesson_id`.
5. Пикер — модалка `size="3xl"` или `2xl`, внутри:
   - вкладки **Мои уроки** | **2easy**;
   - поиск по названию в активной вкладке;
   - сетка/список: обложка, название, метка источника;
   - строка не disabled только потому что источник уже есть в марафоне; бейдж «уже есть копия» + действие **Добавить ещё копию**;
   - футер: «Будет создана копия. Оригинал останется как есть.» + Отмена;
   - клик по уроку не закрывает модалку мгновенно без состояния: показать **Копируем…** на строке, блокировать повторный клик, при успехе toast «Копия добавлена в марафон», модалку можно закрыть или оставить для следующего add;
   - пусто Мои: «Пока нет своих уроков. Создайте урок или возьмите из 2easy.»
   - пусто 2easy: «Каталог 2easy пуст или не загрузился.»
   - пустой поиск: «Ничего не найдено.»
   - ошибка add: текст с сервера; для 403/404 2easy на старом prod: «Этот урок 2easy сейчас нельзя добавить. Нужен сервер с копированием в марафон.»
6. Создание с нуля: существующая модалка конструктора метаданных. После create сайт вызывает marathon add созданного id (backend копирует), затем `router.push` в редактор **копии**. Если add упал — урок остаётся в «Мои уроки», показать ошибку, в марафон не писать фейковый id.
7. Во время save/copy кнопки add/create/remove disabled, индикатор на карточке.
8. Убрать урок: подтверждение не обязательно; toast «Урок убран из марафона. Исходник в каталоге сохранён.»

Источники данных пикера (не меняя `useLessons.ts`):

- Мои: `GET /v2/catalog` без folder (только `type=lesson`) **или** `GET /lessons` и клиентский фильтр `user_id !== 1` и без марафонных копий. Предпочтение: `/v2/catalog`, чтобы совпасть с «Мои уроки».
- 2easy: `GET /main-page-lessons?disable_limit=1` (тот же гостевой каталог). Не требовать логин для этой выборки внутри уже залогиненной карточки марафона.

Не использовать текущий смешанный `/lessons?include_course_lessons=1` как единственный список.

### Locked client API behavior

Заменить replace-all `saveLessons` на три операции. `onChange(lessonIds)` с карточки убрать.

**Add** `POST /marathon/:id/lessons` body `{ source_lesson_ids: [sourceId] }` (дублировать `lesson_ids` тем же массивом для старого prod).

После ответа:

- Успех copy-API: в `added[0].lesson_id` (или в новой строке `lessons`) id **≠** source → это копия. Обновить список с сервера. Не запускать delete-цикл.
- Старый prod: в списке появился тот же id, что отправили → original-attach. Показать предупреждение: «Сервер добавил исходный урок, не копию. Правки каталога изменят марафон.» Не считать это copy-success. Не удалять другие строки.
- Если после POST запрошенный source **исчез** бы при старом delete — delete не вызывать.

**Remove:** `DELETE /marathon/:id/lessons/:marathonLessonId` по id **строки**, не по lesson id. Не вызывать delete-lesson каталога.

**Reorder:** `PUT/POST …/lessons/order` с `marathon_lesson_ids` текущих строк. Не слать lesson_ids копий как порядок, если API ждёт row id (сейчас backend ждёт `marathon_lesson.id`; старый клиент ошибочно клал в `lesson_ids` row ids — сохранить рабочий порядок: `marathon_lesson_ids`).

**Запрещено** после любого add:

- собирать wanted set из source id;
- удалять строки, чей `lesson_id` не входит в список source id;
- строить reorder map `lesson_id → row`, если два ряда могут иметь… нет, copy id уникальны; опасность именно в сравнении с source id.

Повторный add того же источника: разрешён, POST только этого source id.

### Prod fallbacks (local site → prod API)

- Детект copy-API: поле `copied === true` **или** `added[0].lesson_id !== source` **или** в новой строке `is_marathon_copy`.
- Детект original-attach: новый `lesson_id === source`.
- 2easy add на prod: если 403/404 — явная ошибка, список не портить.
- Пока original-attach: повтор того же source prod пропустит (skip). UI может показать «уже в марафоне» **только** в режиме original-attach; в copy-режиме не блокировать.
- Не вызывать `copy-originals` автоматически.
- Опционально на карточке, если есть строки с `is_marathon_copy` ложь: тихий баннер «Некоторые уроки ещё не скопированы. Правки исходника изменят марафон.» Кнопку миграции не показывать, пока backend endpoint не подтверждён ответом; не делать скрытый migrate.

### i18n

Новые ключи в `src/i18n/locales/ru.json` и `en.json` внутри существующего объекта `marathons`. Старые `addOwnLesson` можно оставить неиспользуемыми.

## Out of scope

- Правки редактора, плеера `/m`, `/lesson_plans`, `useLessons.ts`, `CreateLessonModalForm` (только import).
- Mobile.
- Деплой backend/site, платежи.
- Автомиграция 45408.
- Изменение guest catalog UI.

## Risks

- Текущий `saveLessons` несовместим с copy id — главный регресс; ws1 обязан его заменить, не «подкрутить» delete.
- `lessonIdOf` использует `lesson_id || id`. После enrich `id` — это id строки марафона. Всегда опираться на `lesson_id` для конструктора/плеера и на `marathonLessonRowId` для remove/order.
- `/v2/catalog` может не вернуть course-lessons; для марафона достаточно корневых «Мои уроки». Если нужен урок из курса — вне скоупа, не расширять без запроса.
- Пока prod без hide-флага, обычные копии `/lessons/copy` не относятся к этой задаче.
- Случайно вызвать `useLessons` с `isAuth false` глобально не нужно: пикер делает свой `fetchGet` на `/main-page-lessons`.

## Workstreams

Один site-поток: пикер, API-хук, карточка и строки — связанные. Backend не входит в owned paths.

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws1 | Пикер Мои/2easy, copy-add, create→copy→constructor, безопасный remove/reorder, prod fallbacks, i18n, tests | `src/app/marathons/**`, `src/i18n/locales/ru.json`, `src/i18n/locales/en.json`, `tests/marathonsGuards.test.ts`, `tests/marathonLessonCopies.test.ts`, `package.json` | backend contract (`marathon-lesson-copies-plan.md` backend) | UI два источника с обложками; add не шлёт replace-all delete; copy id открывает конструктор; create с нуля открывает копию; 2easy ошибка на старом API понятна; guest routes в guards-тесте живы; `npm run lint` и `npm test` |

Не менять `src/app/lessons/**`, `src/app/m/**`, `src/app/editor/**` (только ссылка на существующий `/editor/[id]`).

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`):

- [ ] Учитель открывает пикер, видит вкладки Мои / 2easy, обложки, поиск, пояснение про копию.
- [ ] Добавление своего урока создаёт копию: в списке марафона другой id, «Мои уроки» без новой скрытой копии, оригинал на месте.
- [ ] Добавление урока 2easy создаёт копию учителя; гостевой `/lesson_plans` без логина по-прежнему показывает каталог.
- [ ] Повторное добавление того же источника даёт вторую строку-копию, пикер не блокирует.
- [ ] Правка оригинала в каталоге не меняет уже добавленную копию; правка копии в конструкторе не меняет оригинал.
- [ ] Два марафона, один источник — две независимые копии.
- [ ] «Создать урок» создаёт урок, копирует в марафон, открывает конструктор на копии; исходник остаётся в «Мои уроки».
- [ ] С карточки марафона «Открыть конструктор» ведёт на копию и `returnTo` возвращает на карточку.
- [ ] «Убрать» снимает урок с марафона и не удаляет оригинал из каталога.
- [ ] Участник проходит урок по copy `lesson_id`; ответы проверки учителя относятся к этой копии, не к оригиналу и не к другому марафону.
- [ ] Старый prod: original-attach не запускает delete копий/строк; отказ 2easy показывает понятную ошибку.
- [ ] Уже лежащий в QA марафоне оригинал 45408 «А» открывается; баннер про исходник, если строка ещё не копия.
- [ ] Non-regressions: guest catalog routes; вход участника `/m/{hash}`; unlock/review; создание марафона и настройки.

## Next

- Plan approved. Backend implement first (`/implement ws1` then `ws2` in `2easy-backend`)
- Then site `/implement ws1`
- `/feature-review`
- `/test-automated` + `/test-manual` (browser: picker, copy isolation, constructor, guest catalog)
- Stop on blockers
- `/accept`
