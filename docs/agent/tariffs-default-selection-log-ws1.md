# tariffs-default-selection log — ws1

- workstream: ws1
- plan: user request 2026-12-21, default selected tariff
- status: done

## Done

- Without a paid subscription, tariff UIs open with S selected (and month on the landing/subscription cards).
- With a paid subscription, the current plan size is shown as selected; MainTariffs also opens on the current paid period.
- The S/M/L switcher still lets a paid teacher pick a higher size for upgrade.

## Files changed

- `src/components/MainTariffs/index.tsx`
- `src/subscribe/components/SubscribeTariffs/index.tsx`
- `tests/tariffs.test.ts`

## Not done / blocked

-

## Notes for review / test

- Guest or unpaid: S highlighted.
- Paid S teacher: S highlighted, current period highlighted.
- Paid year/3-month: period tab/card matches the subscription, not month.
