# upgrade-forbid-period-downgrade log — ws1

- workstream: ws1
- plan: tiny billing UI rule, skip pipeline
- status: done

## Done

- Paid mid-cycle upgrades can keep or lengthen the billing period.
- Shorter periods stay locked until the paid term ends.

## Files changed

- `src/components/MainTariffs/index.tsx`
- `src/subscribe/components/SubscribeTariffs/index.tsx`
- `tests/tariffs.test.ts`

## Not done / blocked

-

## Notes for review / test

- Mocked yearly S: Month and 3 months disabled, hint visible, M upgrade checkout stayed on year (surcharge 3176 for 184 unused days).
- Real monthly plan: Year still selectable and shows Upgrade.
- Payment was not submitted.
- `npm test` passed.
