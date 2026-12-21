# marathons-hide-live-seats log — ws1

- workstream: ws1
- plan: tiny UI fix, skip pipeline
- status: done

## Done

- Removed «Онлайн-ученики: used / limit» from the teacher marathons list.
- Marathon participant seats stay on that page.
- Unused `marathons.liveSeats` locale keys removed.

## Files changed

- `src/app/marathons/page.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`

## Not done / blocked

-

## Notes for review / test

- Open `/marathons` as a teacher: online-student seats must be absent; marathon seats remain.
