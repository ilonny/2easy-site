# course-attach-web plan

## Goal

На веб-сайте учитель может прикрепить курс из каталога 2EASY (например, новогодний) к ученику без ручного шага «Добавить в Мои курсы». При прикреплении автоматически создаётся (или переиспользуется) личная копия курса, и к ученику прикрепляется уже она.

## Context

Сейчас на вебе:

- Прикрепить можно только **свой** курс (`user_id === profile.id`).
- Во вкладке «Курсы 2EASY» контекстное меню скрыто (`hideContextMenu`).
- На странице каталожного курса (`user_id === 1`) в Actions есть только «Добавить в Мои курсы» (`POST /course/copy`), без «Прикрепить учеников».
- Прикрепление своих курсов: `AttachLessonModalForm` + `POST /course-relation/create` с `lesson_id` = id курса.

В мобильном приложении сценарий «сразу прикрепить» уже есть; в этом репозитории app-кода нет — выравниваем веб под тот же UX.

Уроки намеренно прикрепляются **без** копирования (комментарий в `AttachLessonModalForm`). Для курсов наоборот: без своей копии учитель не может нормально вести курс (редактирование, homework на 2easy-курсе уже ограничены). Поэтому для курсов делаем copy-then-attach.

## Scope

Только 2easy-site (frontend). Backend/API не меняем: используем уже существующие `POST /course/copy` и `POST /course-relation/create`.

## Out of scope

- Изменения backend / нового endpoint «attach with copy»
- Мобильное приложение
- Изменение поведения прикрепления **уроков** (без copy)
- Прикрепление курса из кабинета ученика (там `hideAttachButton` остаётся)
- Авто-навигация на личную копию после attach (учитель остаётся в текущем контексте; копия появляется в «Мои курсы»)

## Approach

```mermaid
flowchart TD
  start[Teacher attaches catalog course] --> owned{Course owned by teacher?}
  owned -->|yes| attach[POST /course-relation/create]
  owned -->|no| sub{Has paid subscription?}
  sub -->|no| paywall[Redirect /subscription]
  sub -->|yes| ensure[ensureTeacherCourseCopy]
  ensure --> reuse{Existing copy by created_from_id?}
  reuse -->|yes| useId[Use existing course id]
  reuse -->|no| copy[POST /course/copy]
  copy --> useId
  useId --> attach
  attach --> done[Toast success + refresh lists]
```

1. **Helper** `ensureTeacherCourseCopy` по образцу [`ensureTeacherLessonCopy`](src/app/lessons/helpers/ensureTeacherLessonCopy.ts):
   - `GET /course/list` (с `catalogFetchParams` / workspace)
   - если есть курс с `created_from_id === sourceId` и `user_id === teacherId` — вернуть его `id`
   - иначе `POST /course/copy` `{ id: sourceId }` → вернуть новый `id`
   - экспорт `needsCourseCopy(course, teacherId)` / `is2easyCatalogCourse` для UI-гейтов

2. **Attach path** в [`AttachLessonModalForm`](src/app/lessons/components/AttachLessonModalForm/index.tsx):
   - только при `isCourses` и курс не принадлежит учителю: перед созданием relations вызвать `ensureTeacherCourseCopy`
   - в `/course-relation/create` передавать id **копии**
   - подписка: перед copy тот же gate, что у `copyCourse` (`checkSubscription` / free trial → `/subscription`)
   - уроки и папки — без изменений

3. **Разблокировать UI**:
   - [`ProfileLessons`](src/app/lessons/components/ProfileLessons/index.tsx): убрать `hideContextMenu={tabIndex === "2easyCourses"}` (или заменить на более узкий hide, если для 2easy нужно скрыть только edit/delete — оставить attach + «добавить в мои»)
   - [`LessonsList`](src/app/lessons/components/LessonsList/index.tsx): на странице курса с `user_id === 1` показать «Прикрепить учеников» рядом с «Добавить в Мои курсы» (не только для owned)
   - Карточка курса в списке: пункт «Прикрепить к ученику» доступен и для каталожных курсов (через снятие hideContextMenu)

4. **После успеха**: toast + `getCourses` / refresh каталога; **не** форсить `router.push` на копию (в отличие от ручного `copyCourse`).

5. **Повторное прикрепление** того же каталожного курса другому ученику: переиспользовать уже существующую копию по `created_from_id` (без второго `/course/copy`).

## Risks

- Двойной copy при гонке двух параллельных attach одного курса — низкий риск; при необходимости можно сериализовать copy в helper.
- `GET /course/list` может быть тяжёлым — тот же паттерн, что у lesson helper; приемлемо для MVP.
- Если у учителя уже есть «ручная» копия с правками — к ученику уйдёт она (ожидаемо и желательно).
- Free trial: copy уже запрещён; attach каталожного курса тоже уйдёт на подписку.

## Workstreams

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws1 | Copy-on-attach + UI unlock для каталожных курсов | `src/app/lessons/helpers/ensureTeacherCourseCopy.ts` (новый), `src/app/lessons/helpers/ensureTeacherLessonCopy.ts` (только если вынести общие утилиты), `src/app/lessons/components/AttachLessonModalForm/index.tsx`, `src/app/lessons/components/LessonsList/index.tsx`, `src/app/lessons/components/ProfileLessons/index.tsx`, `src/app/lessons/components/LessonCard/index.tsx` (только если там отдельные гейты на course attach), `docs/agent/course-attach-web-*.md` | — | Из «Курсы 2EASY» и со страницы каталожного курса можно прикрепить учеников; создаётся/reuse личная копия; relation на id копии |

Один workstream: UI-гейты и attach-логика связаны, параллелить нечего.

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`):

- [ ] Во вкладке «Курсы 2EASY» у карточки курса доступно «Прикрепить к ученику»
- [ ] На странице каталожного курса (например новогоднего) в Actions есть «Прикрепить учеников»
- [ ] При первом attach каталожного курса вызывается `/course/copy`, затем `/course-relation/create` с id копии
- [ ] Повторный attach того же каталожного курса другому ученику не создаёт лишнюю копию (reuse по `created_from_id`)
- [ ] Прикрепление **своего** курса работает как раньше (без `/course/copy`)
- [ ] Free trial / без подписки: attach каталожного курса ведёт на `/subscription` (как ручное копирование)
- [ ] Прикрепление уроков и папок не изменилось (уроки по-прежнему без copy)
- [ ] Non-regressions: «Добавить в Мои курсы», edit/delete только для своих курсов, кабинет ученика без лишнего attach

## Next sessions

- `/implement ws1`
- `/review`
- `/test-automated` + `/test-manual`
- `/accept`
