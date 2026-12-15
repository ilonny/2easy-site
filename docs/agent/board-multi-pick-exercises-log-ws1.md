# board-multi-pick-exercises log — ws1

- workstream: ws1
- plan: `docs/agent/board-multi-pick-exercises-plan.md`
- status: done

## Done

- Multi-select в `BoardExercisePicker`: чекбоксы строк, «Выбрать все» (с indeterminate), накопление выбора между уроками, сброс при открытии модалки
- Footer: «Выбрано: N», «Сбросить», «Добавить N» → `onPickMany`
- `BoardExercisesLayer.handlePickMany`: sequential `ensureBoardLessonExercise` с локальным sort cursor и quiet copy toasts
- Place mode на очереди: один клик ставит все якоря сеткой 3 колонки (`BOARD_EXERCISE_* + 24`)
- Create flow по-прежнему ставит одно задание через `armPlaceQueue([pending])`

## Files changed

- `src/app/board/components/BoardExercisePicker/index.tsx`
- `src/app/board/components/BoardExercisePicker/styles.module.css`
- `src/app/board/components/BoardExercisesLayer/index.tsx`
- `docs/agent/board-multi-pick-exercises-plan.md`
- `docs/agent/board-multi-pick-exercises-log-ws1.md`

## Not done / blocked

- —

## Notes for review / test

- Manual: выбрать 2+ задания из текущего урока → Добавить → один клик → сетка
- Manual: «Выбрать все» в чужом уроке 2EASY при boardLessonId → копирование + place
- Manual: выбор из урока A, назад, урок B, добавить оба набора
- Manual: Esc / Отмена сбрасывает всю очередь
- Manual: вкладка Создать → одно задание → place mode
