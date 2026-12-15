# board-multi-pick-exercises plan

## Goal

В модалке «Интерактивное задание на доску» выбрать несколько заданий чекбоксами (включая «Выбрать все» в списке урока) и массово поставить их на холст одним кликом — сеткой со смещением от точки клика.

## Scope

Только 2easy-site: UI пикера + очередь постановки в `BoardExercisesLayer`. Backend/API не меняем.

## Out of scope

- Mobile app
- Чекбокс на карточке урока в списке уроков (без drill-in)
- Параллельный batch `/ex/copy` на backend
- Изменение размера/типа виджета

## Risks

- При копировании многих заданий из чужого урока — последовательные `/ex/copy` (может быть медленно)
- Сетка 3 колонки может выходить за край viewport на узких экранах

## Workstreams

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws1 | Multi-select picker + grid place | `src/app/board/components/BoardExercisePicker/**`, `src/app/board/components/BoardExercisesLayer/index.tsx`, `docs/agent/board-multi-pick-exercises-*.md` | — | Чекбоксы, select-all, Добавить N, один клик → сетка |

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`):

- [ ] В пикере можно отметить несколько заданий чекбоксами
- [ ] «Выбрать все» отмечает/снимает все в текущем видимом списке урока
- [ ] Выбор сохраняется при смене урока внутри пикера; сбрасывается при закрытии
- [ ] «Добавить N» → place mode → один клик ставит N якорей сеткой
- [ ] Копирование в урок доски по-прежнему работает для чужих уроков
- [ ] Create flow (одно новое задание) не сломан
- [ ] Esc отменяет всю очередь постановки
- [ ] Non-regressions: одиночное добавление через footer, вкладки mine/2easy/current

## Next sessions

- `/implement ws1` (done)
- `/review`
- `/test-automated` + `/test-manual`
- `/accept`
