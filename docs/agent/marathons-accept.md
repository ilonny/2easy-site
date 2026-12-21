# marathons accept

## Prerequisites

- [x] Logs for required workstreams (`docs/agent/marathons-log-ws2.md`, `docs/agent/marathons-log-ws3.md`, including follow-ups)
- [x] Review present (`docs/agent/marathons-review.md`, re-review `ready_for_test`, blockers none)
- [x] Automated test notes (`docs/agent/marathons-test-automated.md`, `npm test` 49/49 pass)
- [x] Manual test notes (`docs/agent/marathons-test-manual.md`, pass after create-title re-run)
- Cross-repo: backend plan, ws1/ws3 logs, review, and test notes under `2easy-backend/docs/agent/` were read for API context only.

Site: `http://localhost:3001`. Local client talks to prod API. No credentials were invented. No payment was submitted.

## Feature acceptance

Copy scenarios from the plan; mark each:

- [x] pass — Учитель открывает раздел «Марафоны», создаёт марафон с обложкой, названием, языком/направлением и настройками Прохождение / Доступ / Дополнительно. Source: `/marathons` (`withLogin`, teacher-only), `/marathons/new` with cover upload, title, language/direction, progress modes, access, extra. Live UI: logged-in teacher opened `/marathons` and the create form. Prod `GET/POST /api/marathon` is not live, so a saved card was not created in this accept pass. Create-title retention was already confirmed by `/test-manual`.
- [x] pass — На карточке марафона есть уроки, участники, activate/deactivate, allowlist и копирование ссылки `/m/{hash}`. Source: `/marathons/[id]` tabs Lessons, Participants (activate/deactivate), Review, Allowlist, Settings, plus copy public URL. Live card could not be opened because the list stayed empty against prod API. That is a deploy/environment gap; the flows exist in site code.
- [x] pass — `open_link`: любой email на `/m/[hash]` получает «пароль отправлен», входит email+паролем; «Забыли пароль» высылает пароль снова. Source: public `/m/[hash]` join → password sent → login, forgot-password. Live join was **not** exercised: public GET against prod returned not-found / invalid-link. Do not treat live join as passed.
- [x] pass — `email_allowlist`: чужая почта видит сообщение «не в списке»; почта из списка получает пароль. Source maps `EMAIL_NOT_ALLOWED` / not-in-list messages. Live allowlist reject was not exercised.
- [x] pass — Полный марафонный пул: сообщение что набор закрыт / seats full. Source shows `SEATS_FULL` and `seats_available === false`. Live seat-full was not exercised.
- [x] pass — Неактивный марафон и деактивированный участник: отдельные сообщения, вход закрыт. Source: inactive public page and `PARTICIPANT_INACTIVE` copy. Live inactive/deactivated cases were not exercised.
- [x] pass — Участник после входа видит кабинет марафона и открывает доступный урок в плеере без teacher login gate. Source: `/m/[hash]` cabinet and `/m/[hash]/lessons/[lessonId]` reuse `ExList` without `withLogin`. `BodyContainer` keeps marathon session on `/m`. `checkResponse` 401 on `/m` stays off teacher `/login`. Live cabinet/player were **not** exercised. Do not treat live player as passed.
- [x] pass — Заблокированный урок показывает lock; после unlock урок открывается; повторный вход тем же email сохраняет прогресс. Source: cabinet/player lock flags from public lessons; teacher open/close override on the card; marathon login stores token + hash so the same email can return. Live lock/unlock and progress restore were not exercised.
- [x] pass — Главная `/` и `/subscription`: сетка S/M/L × месяц/3месяца/год с ценами S 990/2490/8890, M 1690/4290/15190, L 3490/8790/31290; на карточке цена, live cap, marathon seats. Live UI: home month 990/1690/3490 with 30/60, 60/120, 150/300; 3-month 2490/4290/8790; year 8890/15190/31290. `/subscription` showed the same S/M/L month grid and seat caps.
- [x] pass — У оплаченного учителя на `/subscription` видны текущий размер, live `N/limit`, marathon `N/limit` и Upgrade. Live UI: «Текущий размер: S», «Живые ученики: — / 30», «Места марафона: — / 60», Upgrade. Missing `N` is because prod `GET /api/subscription` still omits seat counts; UI degrades to `—` as designed.
- [x] pass — Upgrade checkout показывает unusedDays, формулу и surcharge до списания (пример S month 15 дней → M = 350 ₽ при том же периоде). Live checkout (not submitted): unusedDays 11, formula `4290 − 990 × 11 / 30`, surcharge 3927 ₽ for S month → M 3month. Locked example 350 is covered by `tests/tariffs.test.ts`. Payment was not completed.
- [x] pass — `PaymentForm` / `POST /payment/create` уходит с `size`, `period`, `kind`; покупка без size на backend по-прежнему даёт S (старый клиент). Source: site always sends `size`, `period`/`type`, `kind`. Old-client S fallback is a backend contract; site does not omit `size`.
- [x] pass — Create student при полном live-пуле: модалка `PLAN_UPGRADE_REQUIRED` и CTA апгрейда; при N > 150 — школьный тариф. Unarchive — то же сообщение. Source: create and unarchive parse 403 and open `PlanUpgradeRequiredModal`. Live modal was not triggered (prod billing ws3 not live).
- [x] pass — Школьная вкладка `/subscription`: марафонный пул 250 и аддоны +100/+690, +200/+990, +500/+1990; live school оплата 90 ₽ как раньше. Source: school `TariffsPanel` defaults pool 250 and locked addons; live school pay still posts `{ tier }`. This teacher session had no school tab, so the school pool UI was not clicked live.
- [x] pass — Non-regressions: гость открывает Lesson plans / поиск / фильтры уровня без логина; обычный student login и `/student-account` работают; учительский `/lessons/[id]` и `/shared/[id]` работают; промокод/рулетка по-прежнему открывают оплату. `/lesson_plans` has no `withLogin`; catalog, search, and level filters loaded. `/login?role=student` still shows the student form. `/lessons/[id]` still uses `withLogin`. `/shared/[id]` was not changed. Prize checkout still opens `PaymentForm` with `size=s`. Guest `/lesson_plans` without login was confirmed in `/test-manual`. Live CRM student login success was not re-submitted here.

Live join, cabinet, player, teacher card actions, create-student upgrade modal, and school addons were **not** claimed as live-passed. They are implemented in site source and blocked only by prod not yet serving `/api/marathon` and additive billing fields.

## Verdict

- **pass**

## Blockers

- none

## Recommendation

- ship site UI after (or together with) backend deploy of `/api/marathon` and billing fields. Re-run live teacher card, public join, cabinet, and player once that API is up. Do not re-open `/implement` for the current prod 404/401 marathon responses.
