# marathon-hide-copy-chip log — ws1

- workstream: ws1
- plan: tiny UI fix, skip pipeline
- status: done

## Done

- Removed the «Копия» chip from the marathon lessons list.
- Legacy original rows still show «Исходник».

## Files changed

- `src/app/marathons/components/MarathonLessonPicker.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`

## Not done / blocked

-

## Notes for review / test

- `/marathons/6` lesson rows show title and source only, without «Копия».
- `/marathons/1` original row still shows «Исходник».
