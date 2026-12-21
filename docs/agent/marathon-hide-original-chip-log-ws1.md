# marathon-hide-original-chip log — ws1

- workstream: ws1
- plan: tiny UI fix, skip pipeline
- status: done

## Done

- Removed the «Исходник» chip from the marathon lessons list.

## Files changed

- `src/app/marathons/components/MarathonLessonPicker.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`

## Not done / blocked

-

## Notes for review / test

- `/marathons/1` original lesson row shows title and access mode only, without «Исходник».
- `/marathons/6` copy rows stay without «Копия».
- `npm test` 63/63.
