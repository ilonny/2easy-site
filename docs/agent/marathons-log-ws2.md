# marathons log — ws2

- workstream: ws2
- plan: `docs/agent/marathons-plan.md`
- status: done

## Done

- Teacher `/marathons` list, create (cover, title, language/direction, Progress / Access / Extra), and card with lessons, participants activate/deactivate, allowlist, copy `/m/{hash}`.
- Public `/m/[hash]`: email join → password sent → login; forgot password; messages for not in list / seats full / inactive / participant inactive.
- Participant cabinet and lesson player reuse `ExList` / `useExList` / `useLessons` without teacher `withLogin`.
- `BodyContainer` keeps marathon session on `/m` and does not bounce to `/student-account`.
- `checkResponse` 401 on `/m` stays on marathon login, not `/login`.
- Teacher nav + profile menu include Марафоны. Guest catalog links unchanged.
- New copy uses `T` + `defaultText`. Trial cannot keep `open_link`.
- Follow-up: client aligned with live backend `/api/marathon` routes and payload fields.

## Files changed

- `src/app/marathons/**`
- `src/app/m/**`
- `src/components/HeaderMenuList/index.tsx`
- `src/profile/components/HeaderProfile/index.tsx`
- `src/app/BodyContainer.tsx`
- `src/api/index.tsx`
- `src/components/Footer/index.tsx`
- `tests/marathonsPaths.test.ts`
- `tests/marathonsJoin.test.ts`
- `tests/marathonsSettings.test.ts`
- `tests/marathonsGuards.test.ts`
- `docs/agent/marathons-log-ws2.md`

## Not done / blocked

- Live browser join/player against a running API was not exercised in this follow-up. Mapping and routes match the live controllers.

## Notes for review / test

- Live teacher: `GET/POST /api/marathon`, `GET/PUT /api/marathon/:id`. Lessons come on `GET /api/marathon/:id` as `lessons`. `useMarathonLessons` tries `GET /api/marathon/:id/lessons` and falls back to the detail payload.
- Save lessons: `POST /api/marathon/:id/lessons` `{ lesson_ids }`, PUT kept as fallback. Remove uses `DELETE .../lessons/:marathonLessonId`; reorder uses `PUT/POST .../lessons/order`.
- Display maps `cover` → image, `hash`, `weekdays[0]` → weekday. Create/update send `cover` when a URL is resolved, plus `image_id`, and `weekdays: [weekday]` with `weekday`.
- Public GET: `title`, `cover`, `hash`, `access_mode`, `seats_available`. Login stores `token`, `isStudent`, `studentId`.
- Join/login codes: `SEATS_FULL`, `SUBSCRIPTION_REQUIRED`, `PARTICIPANT_INACTIVE`, `ALREADY_JOINED`, `EMAIL_NOT_ALLOWED`, `TRIAL_OPEN_LINK_FORBIDDEN`.
- Lesson submit uses `marathon_lesson_id` from public lessons.
- ws3 should add these files to `package.json` `npm test` (ws2 did not edit `package.json`):
  - `tests/marathonsPaths.test.ts`
  - `tests/marathonsJoin.test.ts`
  - `tests/marathonsSettings.test.ts`
  - `tests/marathonsGuards.test.ts`
- Local run: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test tests/marathonsPaths.test.ts tests/marathonsJoin.test.ts tests/marathonsSettings.test.ts tests/marathonsGuards.test.ts` → 11/11 pass.
- Guest catalog, `/login`, `/lessons/[id]`, `/shared/[id]` unchanged.

## Follow-up — review blockers 2026-12-21

- workstream: ws2
- status: done

### Done

- Teacher Lessons tab calls live `POST /api/marathon/:id/lessons/:marathonLessonId/open` and `/close`, and shows current `access_override` from GET lessons / GET marathon. Closed mode stays locked for participants until the teacher opens the lesson.
- Teacher card has a Review tab: `GET /api/marathon/:id/progress`, answers via `GET .../participants/:pid/lessons/:marathonLessonId/answers`, approve/reject via `POST .../review` `{ approved }`. After approve, sequential unlock-on-approve can open the next lesson on the public cabinet.
- Marathon session is profile `marathonHash` or `origin=marathon`. Leftover `localStorage.marathonHash` alone does not bounce a CRM student. Ordinary `/login` and registration clear `marathonHash`. Marathon login still writes hash + origin and stays on `/m/{hash}`.

### Files changed

- `src/app/marathons/**`
- `src/app/m/**`
- `src/app/BodyContainer.tsx`
- `src/profile/components/HeaderProfile/index.tsx`
- `src/app/login/components/LoginForm/index.tsx`
- `src/app/registration/components/RegistrationForm/index.tsx`
- `tests/marathonsPaths.test.ts`
- `tests/marathonsJoin.test.ts`
- `tests/marathonsSettings.test.ts`
- `tests/marathonsGuards.test.ts`
- `docs/agent/marathons-log-ws2.md`

### Not done / blocked

- Live browser join/player and teacher open/review against a running API were not exercised in this follow-up.

### Notes for review / test

- Public lock flags still come from `GET /api/marathon/public/:hash/lessons`. Opening a closed lesson is a teacher override, then the participant refresh sees `locked=false`.
- Review approve sets `approved_at` / `completed=1` on the backend; sequential `sequential_unlock_on=approve` then allows the next lesson.
- `package.json` was not edited. Existing marathon test files were extended.
- Local marathon tests: 21/21 pass.

## Follow-up — create title wipe 2026-12-21

- workstream: ws2
- status: done

### Done

- `MarathonSettingsForm` patches via functional `onChange((prev) => …)` so changing progress mode (or any other field) cannot overwrite a just-typed title with a stale props snapshot.
- Create page and card settings tab keep `onChange={setSettings}`, which applies those functional updates.
- Delayed-start field uses `labelPlacement="outside"` so the label does not overlap the datetime value.

### Files changed

- `src/app/marathons/components/MarathonSettingsForm.tsx`
- `src/app/marathons/lib/settings.ts`
- `tests/marathonsSettings.test.ts`
- `tests/marathonsGuards.test.ts`
- `docs/agent/marathons-log-ws2.md`

### Not done / blocked

- Live browser re-check of `/marathons/new` was not run in this follow-up.

### Notes for review / test

- Repro: open `/marathons/new`, type a title, switch Sequential → Closed. Title must stay filled so Save can proceed.
- Stats toggle already left the title in place; the radio change was the stale-spread path.
- Local marathon tests: 23/23 pass.
