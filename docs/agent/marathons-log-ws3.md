# marathons log — ws3

- workstream: ws3
- plan: `docs/agent/marathons-plan.md`
- status: done

## Done

- Home `/` and `/subscription` show the S/M/L × month/3month/year grid with locked prices S 990/2490/8890, M 1690/4290/15190, L 3490/8790/31290 and live + marathon seat caps.
- Paid teacher sees current size, live `N/limit`, marathon `N/limit`, and Upgrade. Missing `plan_size` is treated as S; missing counts show `—`.
- `PaymentForm` sends `size`, `period`/`type`, `kind` (`subscribe` | `plan_upgrade`). Prize checkout defaults to `size=s`.
- Upgrade checkout shows unusedDays, formula, and surcharge before charge. Local fallback produced 257 ₽ for S month → M with 11 unused days; period-change quote used `15190 − 990 × 11 / 30`. Locked examples 350 and 14695 are covered by tests.
- Create student and unarchive open a `PLAN_UPGRADE_REQUIRED` modal with upgrade CTA; N>150 asks for a school tariff.
- School `/subscription` tab shows marathon pool 250 and addons +100/+690, +200/+990, +500/+1990. Live school 90 ₽ tiers are unchanged.
- FAQ no longer says students are unlimited.
- `package.json` `npm test` includes ws2 marathon tests plus `tests/tariffs.test.ts` and `tests/createStudentUpgrade.test.ts`.
- Guest catalog `/lesson_plans` still opens with search.

## Files changed

- `src/subscribe/components/SubscribeTariffs/tariffs.ts`
- `src/subscribe/components/SubscribeTariffs/index.tsx`
- `src/subscribe/types/index.ts`
- `src/subscribe/context/index.tsx`
- `src/components/MainTariffs/index.tsx`
- `src/payment/components/PaymentForm/index.tsx`
- `src/payment/hooks/usePayment.ts`
- `src/payment/hooks/usePromocode.ts`
- `src/app/subscription/page.tsx`
- `src/app/school/components/TariffsPanel.tsx`
- `src/app/student/components/CreateStudentModalForm/index.tsx`
- `src/app/student/components/CreateStudentModalForm/planUpgrade.ts`
- `src/app/student/components/CreateStudentModalForm/PlanUpgradeRequiredModal.tsx`
- `src/app/student/components/StudentList/index.tsx`
- `src/app/student/hooks/useStudentList.ts`
- `src/app/get-your-prize/components/PrizeApplyModal.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`
- `package.json`
- `tests/tariffs.test.ts`
- `tests/createStudentUpgrade.test.ts`
- `docs/agent/marathons-log-ws3.md`

## Not done / blocked

- Backend billing ws3 is not live yet: `GET /api/subscription` still omits `plan_size` / seat counts, so the UI degrades to S and `— / limit`.
- Upgrade quote endpoints `/payment/upgrade-quote` and `/subscription/upgrade-quote` are not live; checkout uses local contract math until the API returns unusedDays/formula/surcharge.
- School marathon addon purchase posts `kind=school_marathon_addon` to `/school/:id/payment/create` and falls back to `/school/:id/marathon-addon`. Live backend still requires a live tier on payment/create, so addon checkout will succeed only after backend ws3 lands.
- `npm run lint` still exits 1 because of pre-existing repo errors. Owned ws3 files only keep previously existing issues in `CreateStudentModalForm` (`chosenStudent?: any`), `StudentList` (unused `e`), and `useStudentList` (`any` / hook deps).

## Notes for review / test

- Client always sends `size`, `period`, and `kind` on `POST /api/payment/create-payment`. Current backend ignores unknown fields and still prices from `type` as S until billing ws3 lands.
- Upgrade CloudPayments widget charges the displayed surcharge; recurrent is omitted on `plan_upgrade` so backend can recreate the new full-price recurrent.
- Promocode check now also sends `size` (default `s`).
- School live payment path `/school/:id/payment/create` with `tier` is unchanged.
- `npm test`: 37/37 pass.
- Manual: `/` and `/subscription` S/M/L grid; Upgrade quote; FAQ limits; `/lesson_plans` catalog.

## Follow-up — upgrade period (2026-12-21)

- workstream: ws3
- status: done
- Blocker: Upgrade used the grid `periodType`, so an S year teacher could open Month and send `kind=plan_upgrade` with a shorter period.

### Done

- Mid-cycle `plan_upgrade` keeps the teacher's current paid period, or uses a longer period when the teacher explicitly selected one.
- `plan_upgrade` is not sent with a shorter period than the current subscription while the paid term is still active.
- Grid Month / 3month tabs stay available for ordinary `subscribe` checkout when there is no active paid period.
- Paid grids show a short note when a shorter period is selected: Upgrade keeps the current period.
- Locked quote examples 350 and 14695 remain covered.

### Files changed

- `src/subscribe/components/SubscribeTariffs/tariffs.ts`
- `src/subscribe/components/SubscribeTariffs/index.tsx`
- `src/components/MainTariffs/index.tsx`
- `src/payment/components/PaymentForm/index.tsx`
- `src/i18n/locales/ru.json`
- `src/i18n/locales/en.json`
- `tests/tariffs.test.ts`
- `docs/agent/marathons-log-ws3.md`

### Not done / blocked

- none for this follow-up

### Notes for review / test

- `resolveUpgradePeriod("year", "month")` → `year`; `resolveUpgradePeriod("month", "year")` → `year`.
- `PaymentForm` also clamps `plan_upgrade` so a shorter requested period cannot leave checkout.
- After `dateEnd`, a new `subscribe` checkout can use a shorter period.
- `npm test`: 39/39 pass.
- Manual on `/subscription` with a live S month teacher: Year + Upgrade M quoted `15190 − 990 × 11 / 30`; Month + Upgrade M quoted same-period `round((1690 − 990) × 11 / 30)`. A live year account was not available in this session.
