# marathons review

Re-review after blocker fixes, 2026-12-21. Product code was not changed in this review.

## Prerequisites

- [x] All required workstream logs present (`marathons-log-ws2.md`, `marathons-log-ws3.md`)
- Plan: `docs/agent/marathons-plan.md`
- Backend contract: `2easy-backend/docs/agent/marathons-plan.md`, live fields from backend `marathons-log-ws1.md` + `marathons-log-ws3.md`
- Previous review blockers re-checked against current site code and live backend routes

## Per workstream

| ws | Summary | Blockers | Test gaps |
|----|---------|----------|-----------|
| ws2 | Teacher `/marathons` + public `/m/[hash]` stay wired to live `/api/marathon`. Lessons tab now POSTs `/lessons/:marathonLessonId/open` and `/close` and shows `access_override`. Review tab loads `GET .../progress`, answers, and approve/reject `{ approved }`. Marathon session is profile `marathonHash` or `origin=marathon`; leftover `localStorage.marathonHash` no longer hijacks a CRM student. `/login` and registration clear the hash. Marathon login still writes hash + `origin=marathon`. | none | Live browser join/player, closed-mode open/close, and teacher review were not exercised here. Guard tests still mostly assert source strings. `npm test` 49/49 pass. |
| ws3 | S/M/L grid, PaymentForm `size`/`period`/`kind`, upgrade quote 350 / 14695, `PLAN_UPGRADE_REQUIRED` modal, school pool 250 + addons. Mid-cycle `plan_upgrade` keeps the current paid period unless a longer period is selected; `PaymentForm` clamps a shorter requested period while the paid term is active. | none | Live checkout / school addon widget not run here. `npm test` 49/49 pass. |

## Previous blockers

1. **Closed mode — fixed.** Teacher card Lessons tab calls live `POST /api/marathon/:id/lessons/:marathonLessonId/open` and `/close`. GET lessons returns `access_override`. Public cabinet and player use `GET /api/marathon/public/:hash/lessons` lock flags. Backend `closed` stays locked until `access_override=open`; close sets `closed` and locks again.
2. **Teacher review UI — fixed.** Card has a Review tab: `GET /api/marathon/:id/progress`, answers via `GET .../participants/:pid/lessons/:marathonLessonId/answers`, approve/reject via `POST .../review` `{ approved }`. Backend approve writes `approved_at` and `completed=1`. Sequential `sequential_unlock_on=approve` then allows the next lesson on the public cabinet after refresh.
3. **Ordinary CRM student login — fixed.** `readMarathonHash` uses leftover storage only when the profile is already a marathon session (`marathonHash` or `origin=marathon`). `BodyContainer` and `HeaderProfile` require `isMarathonSessionProfile`. Ordinary `/login` and registration call `clearMarathonSession()`. Marathon login still persists hash + origin and stays on `/m/{hash}`.

## Upgrade period

- Confirmed: Upgrade no longer sends `kind=plan_upgrade` with a shorter period while the paid term is active.
- `resolveUpgradePeriod("year", "month")` → `year`; `resolveUpgradePeriod("month", "year")` → `year`.
- `SubscribeTariffs` and `MainTariffs` resolve the checkout period before opening Upgrade.
- `PaymentForm` clamps `plan_upgrade` with `resolveUpgradePeriod` while `midCyclePaid`.
- Locked quote examples 350 and 14695 remain covered. After `dateEnd`, a new `subscribe` checkout can use a shorter period.

## Re-checked surfaces

- **Guest catalog:** `/lesson_plans` has no `withLogin`. Landing still links `/lesson_plans`, `/speaking_games`, `/cards`, `/grammar`. Teacher `HeaderMenuList` is only for a logged-in non-student. Guest browse is unchanged.
- **S/M/L grid:** home and `/subscription` show S 990/2490/8890, M 1690/4290/15190, L 3490/8790/31290 with live and marathon caps. Paid teacher sees current size, live `N/limit`, marathon `N/limit`, and Upgrade. Missing `plan_size` maps to S.
- **PaymentForm:** `POST /api/payment/create-payment` sends `type`, `period`, `size`, `kind`. Prize checkout defaults `size=s`, `kind=subscribe`. Upgrade checkout shows unusedDays, formula, surcharge.
- **PLAN_UPGRADE_REQUIRED:** create and unarchive parse 403 and open the upgrade modal; N>150 asks for a school tariff.
- **School addons:** paid school tab shows marathon pool 250 and addons +100/+690, +200/+990, +500/+1990. Live school pay still posts `{ tier }` and keeps 90 ₽ tiers.

## Cross-stream / integration

- Teacher marathon client matches live routes, including open/close, progress, answers, and review.
- `checkResponse` 401 on `/m/{hash}` stays or returns to `/m/{hash}`, not `/login`.
- `/lessons/[id]` still uses `withLogin`. `/shared/[id]` was not changed. Ordinary student login still lands on `/student-account/{id}`.
- ws2 follow-up also edited `LoginForm` and `RegistrationForm` to clear leftover hash. That is outside the original ws2 owned globs, but it is the isolation fix for ordinary CRM student login.
- `package.json` `npm test` includes ws2 marathon tests plus tariff/create-student tests. Local `npm test`: 49/49 pass.

### Blockers

- none

### Nits

- Public cabinet dumps stats JSON and never calls `GET /api/marathon/public/:hash/leaderboard`.
- Cover can be set on create only; card settings save omits cover.
- Upgrade quote still has local math fallback if quote GET fails (examples 350 / 14695 covered by unit tests).
- School-only teachers with materials `subscribe_type_id=2` can see «Текущий размер: S» on the personal grid.
- `getLesson` 403 `needRedirect: true` assigns `/` before `BodyContainer` returns a marathon student to `/m/{hash}`.
- Participant cabinet does not auto-refresh lock flags after teacher open or approve; a reload or remount picks up the new flags.
- Guard tests are source-string checks, not session/runtime checks.
- Live browser join, closed-mode play, and review were not run in this review.

## Verdict

- ready_for_test

Previous blockers are fixed. Pipeline may continue.

## Next

- `/test-automated`, `/test-manual`, then `/accept`
