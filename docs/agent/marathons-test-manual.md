# marathons test notes

- kind: manual
- workstream: ws2 + ws3 (browser regression)
- plan: `docs/agent/marathons-plan.md`

## Commands / checks run

Read `docs/agent/marathons-plan.md`, `docs/agent/marathons-review.md`, `docs/agent/marathons-log-ws2.md`, `docs/agent/marathons-log-ws3.md`, and `docs/agent/marathons-test-automated.md` (`npm test` 49/49 pass; lint repo-wide pre-existing). Backend notes `2easy-backend/docs/agent/marathons-test-manual.md` were read for API context only.

Site: `http://localhost:3001`. Localhost client talks to prod API `https://api.2easyeng.com`. No credentials were invented or submitted. Existing teacher session was used. Payment was not submitted.

First pass (2026-12-21): guest catalog, home S/M/L, `/subscription`, `/marathons`, `/m/testhash`, `/login?role=student`, `/shared/{hash}`.

Re-run after ws2 title-reset fix:

```
GET  http://localhost:3001/marathons/new
     type title → Sequential to Closed → title remains → Save
GET  http://localhost:3001/subscription   # Year tab 8890 / 15190 / 31290
GET  http://localhost:3001/lesson_plans   # search NYC WINTER
GET  http://localhost:3001/m/testhash     # stays on public page
```

## Results

- pass

Create-form title reset is **fixed**. Remaining items below are API / environment gaps, not this form bug.

Re-run verified:

- `/marathons/new` as the existing teacher session: typed `Keep this title`, switched Sequential → Closed. Title stayed `Keep this title`. Closed was selected. Save was not blocked: the button entered a loading/disabled state and the create request ran. Prod API then returned an invalid/404-style response (`Некорректный ответ сервера`) and the UI went back to `/marathons` with an empty list. That create 404 is a gap, not the title bug.
- `/subscription` Year: S/M/L **8890 / 15190 / 31290**.
- `/lesson_plans` search `NYC WINTER` left «A VERY NYC WINTER».
- `/m/testhash` stayed on `/m/testhash` and did not redirect to teacher `/login`. Page still shows not found / invalid link.

First-pass surfaces that previously held (not fully re-walked this re-run): guest `/lesson_plans` without login plus level filters; home month prices 990/1690/3490 and seat caps; student `/login?role=student` form; teacher `/marathons` list/nav; guest `/marathons` → `/login`.

## Failures / gaps

Confirmed failures: none after the title-reset re-run.

Previous create-form failure (now fixed):

- Was: type a title, change Прохождение Sequential → Closed, title cleared, Save blocked by empty title.
- Now: title remains and Save proceeds.

Gaps (not treated as silent passes):

- Prod `GET /api/marathon` with the teacher token previously returned **404**. Unauthenticated marathon/public calls returned **401**. `GET /api/marathon/public/testhash` was 401, so `/m/testhash` cannot show a join form until that API is live. Teacher list stayed empty after Save.
- `GET /api/subscription` for this teacher omitted `plan_size` / seat counts, so the UI showed `— / 30` and `— / 60`. Missing `plan_size` still rendered as S.
- Could not click: marathon card lessons / open-close / review / allowlist / copy `/m/{hash}` / activate; public join, password, forgot, cabinet, player; school marathon pool 250 and addons; create-student `PLAN_UPGRADE_REQUIRED` modal.
- Delayed-start `datetime-local` label still looked cramped/overlapping on the create form in this re-run screenshot. Field is present.
- Guest `/shared/{hash}` previously redirected to `/subscription`. Teacher session could open the same hash. `/shared/[id]` was not changed by this feature.

## Recommendation

- proceed to `/accept`
- after the prod/local marathon API is actually serving `GET /api/marathon` and public `/api/marathon/public/:hash`, re-run join form, teacher card, and participant player checks

## Prod re-run after backend deploy (2026-12-21)

Local site `http://localhost:3001` against prod API. Teacher account used for checks; credentials are not stored here.

Backend:

- `GET /api/marathon/public/testhash` → 404 «Марафон не найден»
- unauthenticated `GET /api/marathon` → 401
- guest catalog `GET /api/main-page-lessons` → 200
- teacher login, `GET /api/subscription`: `plan_size=s`, live `3 / 30`, marathon seats `0 / 60`, `upgradeTo` M/L
- created marathon `QA prod check 2026-12-21`, hash live, public GET 200, teacher list/card/lessons/settings/open lesson/participants/review tabs
- public `/m/{hash}` shows email join and password login, guest and teacher session
- join with a real mailbox was not submitted (password is emailed)

UI:

- main nav no longer has Марафоны after Lesson plans; profile menu still opens `/marathons`
- `/subscription` month 990/1690/3490, 3 months 2490/4290/8790, year 8890/15190/31290
- guest `/lesson_plans` search `NYC WINTER` works; guest `/marathons` redirects to `/login`
- prod site pages `/marathons` and `/m/{hash}` still 404 until the site is deployed

Blocker found on this teacher:

- paid month subscription `dateEnd` is 2027-06-24, so upgrade quote uses `unusedDays=184` and `periodDays=30`
- S→M month surcharge shown as **4293 ₽** with formula `round((1690 − 990) × 184 / 30)`
- S→S 3month quote surcharge is 0 because leftover credit exceeds the new price
- payment was not submitted

Still not exercised: participant login/player after emailed password, activate/deactivate with a real participant, `PLAN_UPGRADE_REQUIRED` (teacher is under the live cap), paid school marathon pool (this school has no paid tariff).
