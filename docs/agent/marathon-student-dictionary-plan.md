# marathon-student-dictionary plan

**Status:** approved

**Slug:** `marathon-student-dictionary`

**Repo:** `2easy-site`. Контракт API фиксируется **сначала на backend**:  
`/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathon-student-dictionary-plan.md`

Локальный сайт до деплоя backend ходит в **prod API**. Словарь марафона проверять только против backend с новым контрактом (локальный API). Не деплоить. Гостевой каталог и гостевой `/m/:hash` browse/login остаются доступны. Марафон не закрывать CRM-логином.

## Goal

Участник марафона на уроке `/m/:hash/lessons/:lessonId` выделяет текст, добавляет слово и открывает словарь — тот же UX-семейный поток, что у обычного ученика на `/lessons/:id`. В кабинете `/m/:hash` после входа есть «Словарь»: список, «выучено», удаление и тренировка, как в текущей модалке обычного ученика. Все запросы идут в marathon dictionary API, не в CRM `/dictionary/:studentId`.

## Backend contract this site depends on

Читать backend-план. Коротко:

1. **Хранение:** таблица `marathon_dictionary`. Сайт не вызывает CRM dictionary от имени marathon-сессии.
2. **API (student token участника + hash):**
   - `GET /marathon/public/:hash/dictionary` — массив слов, query как CRM (`search`, `isLearned`, `lessonId`, sort).
   - `POST /marathon/public/:hash/dictionary` — создать слово; `lessonId` = playable copy id из маршрута плеера.
   - `PATCH /marathon/public/:hash/dictionary/learned` — `{ ids, isLearned }`.
   - `DELETE /marathon/public/:hash/dictionary` — `{ ids }`.
3. **Форма элемента** совпадает с `TDictionaryItem` (`id`, `studentId`, `lessonId`, `lessonName`, слова, langs, `isLearned`, …). `id` — id строки `marathon_dictionary`, не CRM dictionary.
4. **Изоляция:** marathon token на `/dictionary/:id` backend отвергает. Сайт всё равно не должен звать CRM dictionary из `/m/**`.
5. **Без новых proxy:** `POST /translate`, `GET /languages`, `POST /speech/synthesize` остаются как у обычного словаря; marathon student token уже student token.
6. Учительский просмотр словаря участника в контракте нет — на сайте не делать.

Пока prod без п.2, UI марафона не должен тихо падать в `/dictionary/${profile.studentId}`.

## Verified current state (code, 2026-12-21)

- Обычный урок [`/lessons/[id]`](src/app/lessons/[id]/page.tsx): `DictionarySelectionWidget` (`wrapperId="lessonContentWrapper"`), `LessonDictionaryButton`, `LessonDictionaryLayer` (add word + dictionary modal). Ученик открывает словарь по `profile.studentId`.
- Кабинет обычного ученика: [`ProfileLessons`](src/app/lessons/components/ProfileLessons/index.tsx) кнопка «Словарь» → `DictionaryModal`.
- Хуки [`useDictionary`](src/app/dictionary/hooks/useDictionary.ts) всегда бьют в `/dictionary/${studentId}` и `/lessons/:id/dictionary/words`. `DictionaryModal` / `AddWordModal` / `useDictionaryModal` / `LessonDictionaryLayer` завязаны на `studentId`.
- Тренировка уже внутри `DictionaryModal` (`TrainingPanel`); TTS через speech API. Отдельного CRM training endpoint нет — тот же список слов.
- Кабинет марафона [`/m/[hash]`](src/app/m/[hash]/page.tsx): после login список уроков, статистика, лидерборд, выход. Словаря нет. Гость видит join/login.
- Плеер [`/m/[hash]/lessons/[lessonId]`](src/app/m/[hash]/lessons/[lessonId]/page.tsx): `ExList` `isView`, submit. Нет selection widget, кнопки словаря, `LessonDictionaryLayer`. Обёртка урока без `id="lessonContentWrapper"`.
- `marathonApi` в [`apiPaths.ts`](src/app/marathons/lib/apiPaths.ts) не содержит dictionary paths.
- Mobile: marathon UI нет — вне скоупа.
- Guard [`tests/marathonsGuards.test.ts`](tests/marathonsGuards.test.ts): плеер reuse `ExList`, без `withLogin`.

## Scope

Только student marathon dictionary UX на сайте + безопасный reuse dictionary UI. CRM `/lessons/[id]`, CRM кабинет «Словарь», teacher `/marathons`, guest catalog не переписывать.

### Locked UX

1. **Плеер** `/m/:hash/lessons/:lessonId` (только залогиненный участник этого hash, урок открыт):
   - На обёртке контента урока выставить `id="lessonContentWrapper"` (или эквивалент, который читает widget).
   - `DictionarySelectionWidget`: выделение → «добавить слово».
   - Кнопка словаря как у обычного ученика (`LessonDictionaryButton` или тот же control).
   - Add-word modal: перевод (`POST /translate`), языки, сохранение в **marathon** dictionary с `lessonId` = route `lessonId` (playable copy).
   - Модалка словаря: список, фильтр текущего урока, learned, delete, training.
2. **Кабинет** `/m/:hash` после login в этот hash: кнопка «Словарь» открывает ту же модалку **без** фильтра урока. Гостевой join/login экран кнопку словаря не показывает и CRM login не требует.
3. **Reuse:** визуальные компоненты словаря (`DictionaryModal`, `AddWordModal`, selection widget, training) переиспользовать. Транспорт подменить: marathon hash → marathon API. Режим по умолчанию остаётся CRM `studentId`.
4. **Запрет смешения:** страницы `/m/**` не вызывают `/dictionary/${studentId}` и не вызывают `/lessons/:id/dictionary/words`. `profile.studentId` shadow-ученика нельзя передавать в CRM `useDictionary` как ключ API.
5. 401 на marathon dictionary → текущий marathon unauthorized redirect (`/m/:hash`), не `/login`.
6. Ошибки API (409 duplicate, 404, сеть) — toast, как в CRM словаре.

### Transport adapter (locked)

Расширить dictionary hooks/components опциональным источником, например:

- default / `{ kind: "crm", studentId }` → текущие пути `/dictionary/:id`;
- `{ kind: "marathon", hash }` → пути из backend contract.

`LessonDictionaryLayer`, `DictionaryModal`, `AddWordModal`, `useDictionaryModal` принимают этот источник. CRM вызовы (`studentId={...}`) не меняют поведение.

`createWordsForLesson` на марафоне не использовать.

Пути добавить в `marathonApi` (`dictionary`, `dictionaryLearned`).

## Out of scope

- Mobile.
- Учительский словарь участников, вкладка проверки, teacher `/marathons`.
- Правки CRM `/lessons/[id]` и CRM student-account, кроме non-regression reuse default adapter.
- Словарь гостя до login.
- Hard-gate `/m/:hash` за CRM `/login`.
- Избранное, новые режимы тренировки.
- Деплой и проверка словаря марафона на prod API без нового backend.

## Risks

- Передать `profile.studentId` в существующий `useDictionary` на `/m/**` → даже после backend-отказа UI сломан; до выкладки backend слова могли бы попасть в CRM `dictionary`.
- Забыть `lessonContentWrapper` → selection widget не видит выделение.
- Сломать default CRM dictionary adapter при добавлении marathon mode.
- Показать «Словарь» гостю на `/m/:hash` или увести 401 на `/login`.
- Писать `lessonId` = что-то кроме playable copy id маршрута.
- Тренировка/TTS: если случайно грузить список через CRM endpoint, марафон увидит пустой/чужой словарь.

## Workstreams

Общий dictionary transport принадлежит **ws1**. Страницы `/m/**` — **ws2**. Параллель нельзя: плеер и кабинет импортируют adapter из ws1. `package.json` test list — **ws2**.

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws1 | Optional marathon transport в dictionary UI; CRM default без изменений | `src/app/dictionary/**` | backend ws1+ws2 | CRM `DictionaryModal`/`AddWordModal`/`useDictionary(studentId)` по-прежнему ходят в `/dictionary/:id` и `/lessons/:id/dictionary/words`. Marathon mode ходит только в `/marathon/public/:hash/dictionary*`. `POST /translate` и languages/speech без смены. `/lessons/[id]` и ProfileLessons не требуют правок, если default props сохранены. |
| ws2 | Словарь в кабинете и плеере марафона + paths/guards | `src/app/m/**`, `src/app/marathons/lib/apiPaths.ts`, `tests/marathonsGuards.test.ts`, `tests/marathonsPaths.test.ts`, `package.json` | ws1, backend contract | После login `/m/:hash` открывает словарь участника. Плеер: выделение, add word с copy `lessonId`, кнопка словаря, learned/delete/training. Гость `/m/:hash` без словаря, join/login на месте. `/m/**` не содержит `/dictionary/`. Guards фиксируют marathon dictionary API и отсутствие CRM dictionary на плеере. `npm run lint` и `npm test` зелёные. |

Не отдавать `src/app/lessons/[id]/page.tsx`, `src/app/lessons/components/ProfileLessons/**`, teacher marathon pages, guest catalog ни одному стриму.

Порядок implement на сайте: **ws1 → ws2**. До ручной проверки нужен локальный backend с контрактом.

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`):

- [ ] Участник входит на `/m/:hash`, открывает доступный урок, выделяет слово, добавляет перевод; слово появляется в модалке словаря этого урока.
- [ ] `lessonId` сохранённого слова совпадает с playable id в URL плеера; в списке видно имя этого урока, если backend его отдал.
- [ ] В кабинете `/m/:hash` кнопка «Словарь» показывает все слова участника (не только текущий урок): отметить выученным, удалить, запустить тренировку как у обычного ученика.
- [ ] Второй участник того же марафона не видит слова первого.
- [ ] Участник марафона не видит и не меняет CRM-словарь обычного ученика; сеть плеера/кабинета не вызывает `/dictionary/:id`.
- [ ] Duplicate add → ошибка «уже есть в словаре», второй карточки нет.
- [ ] Non-regressions: обычный ученик на `/lessons/:id` выделяет слова и открывает словарь; кабинет CRM «Словарь» работает; учитель на обычном уроке по-прежнему может добавить слово ученикам урока; гость открывает каталог без логина; гость открывает `/m/:hash`, join/login без CRM `/login`; обычный marathon submit урока работает.

## Next

- Wait for user approval of this plan
- Backend plan first: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathon-student-dictionary-plan.md`
- Then `/implement ws1` → `/implement ws2`
- `/feature-review`
- `/test-automated` + `/test-manual`
- Stop on blockers
- `/accept`
