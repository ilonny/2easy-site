# tariffs-old-ui log — ws1

- workstream: ws1
- plan: user request 2026-12-21, restore old tariff layout
- status: done

## Done

- Restored the old two-card tariff layout: trial + full access, period tabs.
- Added an S/M/L switcher; price and paid-card advantages follow the selected size.
- Trial advantages now include 5 online students and 10 marathon participants.
- Full-access advantages include 30/60, 60/120, 150/300 depending on S/M/L.
- Checkout still sends `size`, `period`, and `kind`. Paid teachers can upgrade from the full-access card.
- SubscribeTariffs paywall/about cards also have the S/M/L switcher and the two seat lines.

## Files changed

- `src/components/MainTariffs/index.tsx`
- `src/subscribe/components/SubscribeTariffs/index.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`

## Not done / blocked

-

## Notes for review / test

- Check `/` and `/subscription` period tabs, S/M/L switcher, prices, and advantage lines.
