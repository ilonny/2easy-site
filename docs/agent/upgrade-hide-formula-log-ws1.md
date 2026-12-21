# upgrade-hide-formula log — ws1

- workstream: ws1
- plan: tiny UI fix, skip pipeline
- status: done

## Done

- Hid the upgrade formula line (`Формула: round(...)`) from the payment form.
- Unused days and surcharge stay visible.
- Calculation still uses the same surcharge math.

## Files changed

- `src/payment/components/PaymentForm/index.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`

## Not done / blocked

-

## Notes for review / test

- Opened `/subscription`, selected M + year, clicked Upgrade. Modal showed unused days and surcharge. No formula text. Payment was not submitted.
- `payment.upgradeFormula` removed from locales. Calculation/tests still keep `quote.formula`.
