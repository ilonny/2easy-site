# hide-promo-plaques log — ws1

- workstream: ws1
- plan: tiny UI fix, planning skipped
- status: done

## Done

- Removed the ProgressMe/Edvibe transfer plaque and its how-to modal from `BodyContainer`.
- Removed the prize-wheel plaque («Раздаем подарки, просто покрути колесо»).
- Kept student/marathon redirects in `BodyContainer`.
- Kept `/get-your-prize`, Lesson plans archive import, and the backend `/pm-transfer-hint` endpoint.

## Files changed

- `src/app/BodyContainer.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`

## Not done / blocked

- 

## Notes for review / test

- Teacher session: no bottom-left plaques on `/lesson_plans` or `/`.
- Guest `/lesson_plans` still opens without login.
- `/get-your-prize` still works if opened directly.
