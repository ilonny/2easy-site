# marathon-settings-help log — ws1

- workstream: ws1
- plan: user request 2026-12-21, marathon settings labels and hover help
- status: done

## Done

- Moved the delayed-start label above the datetime field so it no longer sits on top of the native date value.
- Added hover help on unclear marathon settings: progress modes, interval/weekday, delayed start, teacher review, sequential unlock, access modes, stats, leaderboard, and active switch.
- Help buttons also keep a native title fallback with the same explanation.

## Files changed

- `src/app/marathons/components/MarathonSettingsForm.tsx`
- `src/app/marathons/components/MarathonFieldHelp.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`
- `tests/marathonsGuards.test.ts`

## Not done / blocked

-

## Notes for review / test

- Check `/marathons/new` and marathon settings: delayed start label stays above the field.
- Hover `?` next to teacher review and other unclear controls.
