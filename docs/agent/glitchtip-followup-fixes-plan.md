# glitchtip-followup-fixes plan

**Slug:** `glitchtip-followup-fixes`

**Repo:** `2easy-site`

**Backend plan (source of truth for API / ingest contracts):**  
`/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/glitchtip-followup-fixes-plan.md`

Cross-repo order: **backend first**, then this site work. Site ingest still POSTs real first-party errors to `{API}/api/client-errors`. Backend ws1 drops extension-origin stacks and returns 200 so old tabs stop flooding after the API deploy.

## Goal

Ship real product fixes for the remaining GlitchTip / `error_logs` failures. Keep reporting first-party errors. Do not hide ResizeObserver, ChunkLoadError, SyntaxError, NotSupportedError, or other first-party messages.

1. Stop browser-extension crashes from flooding ingest and GlitchTip. Skip only events whose stack or `ErrorEvent.filename` is an extension URL. First-party errors stay reported.
2. Make `/monitoring` forward the envelope `sentry_key` so the site SDK reaches GlitchTip project 2.
3. Catch `HTMLMediaElement.play()` rejection (`NotSupportedError` / `NotAllowedError`) in `VideoPlayer` and `MainPageInfoBlock`. Keep the UI paused. Do not turn this into `unhandledrejection`.
4. Stop stale HTML from pointing at deleted `/_next/static` chunks. Keep previous hashed assets. Report ChunkLoadError / CSS chunk failures, then reload once per tab. Reload-only is not enough.
5. Find and fix the remaining ResizeObserver layout write on `/lessons/...` and `/subscription`.
6. Window errors without `error.stack` (Safari SyntaxError) must send `filename` / `lineno` / `colno` so the API does not invent a backend stack.

Guest `/lesson_plans` browse without login stays available.

## Verified current behavior

### Tunnel 403

- Browser SDK uses `tunnel: "/monitoring"` in `src/instrumentation-client.ts`.
- Tunnel POSTs the envelope to `/monitoring` with the DSN in the body and **without** `?sentry_key=`.
- `src/app/monitoring/route.ts` forwards to GlitchTip `/api/2/envelope/` plus the original search string (`glitchtipEnvelopeUrlWithQuery`).
- GlitchTip envelope **without** `sentry_key` returns 403 `{"detail":"Denied"}`. The same envelope **with** the allowed site public key as query, or with `X-Sentry-Auth: Sentry sentry_version=7, sentry_key=…`, returns 200.
- Live nginx: POST `/monitoring` 403 count 8757, plus 128 × 502.
- Allowed project `2` and public keys already live in `src/lib/sentryTunnel.ts`. `tests/sentryTunnel.test.ts` currently checks parse/allow only, not the forwarded URL.
- Site GlitchTip project 2 was empty of real UI errors because of this 403.

### Extension flood

- Issue 11 stack is `chrome-extension://…/executors/200.js`. Issue 10 is MetaMask `chrome-extension://…/scripts/inpage.js`.
- `src/components/ClientErrorListener/index.tsx` reports every window error and rejection. `src/utils/reportClientError.ts` POSTs them to `/api/client-errors`.
- Site Sentry `beforeSend` in `src/lib/sentry.ts` only scrubs. After the tunnel works, the SDK would also send extension events to project 2 unless those events are dropped by extension **filename/stack URL**.
- Backend plan locks: drop by `stack` URL scheme only; no new `filename` ingest field; ingest body unchanged.

### Media play()

- Issue 15: iPad lesson `/lessons/52156`, stack starts with `play@[native code]`, message `The operation is not supported.`
- `src/components/VideoPlayer/index.tsx` `togglePlay` does `void v.play()` with no catch. `onPlay` sets `playing` true only after playback starts.
- `src/components/MainPageInfoBlock/index.tsx` calls `entry?.target?.play()` with no catch. The landing video is `autoPlay` `muted` `playsInline`.
- Already safe: `LoopVideo`, `playElementInSync`, `VoiceClipRow`, `useTeacherMediaSync`, `speechPlayback`.

### ChunkLoadError / stale HTML

- Previous deploy keeps hashed files: `rsync --delete` excludes `.next/static`, then static is synced without `--delete` (`.github/workflows/deploy.yml`). Disk had three webpack runtimes from 22–23 Dec. Current HTML referenced an existing `webpack-308d07729c602e20.js`.
- Retention is not sufficient. Nginx error log on 2026-12-23 had 160 `_next/static` missing-file errors. Latest at 12:58 from `/` requested `chunks/328-fdf766f48295cee1.js`, `app/layout-1c681a4921138e7e.js`, `2993-3410a7615cdad55d.js` — missing on disk. At 12:20 `/lesson_plans` requested older hashes that were also missing.
- `/_next/static/` is a nginx alias. Missing files return HTML 404. Safari can then throw `SyntaxError: Unexpected token '{'`. Issue 12 happened on the same iPhone lesson as chunk 6274 `missing`.
- HTML `/` and `/lesson_plans` respond `cache-control: s-maxage=31536000, stale-while-revalidate` and `x-nextjs-cache: HIT`. Year-long cached HTML keeps pointing at deleted hashes after deploys. `/lessons/[id]` is `private, no-cache, no-store`.
- `src/app/page.tsx` and `src/app/lesson_plans/page.tsx` are client pages with no `dynamic` / `revalidate` export. `src/app/layout.tsx` has no cache export. `next.config.mjs` `headers()` only sets well-known content types.
- Current live chunks 1066 / 6274 exist and return 200 JS. Treat stale HTML + missing files as the main server-side cause. A live tab can still hold old HTML, so after reporting, reload once.
- Nginx config is on the VPS, not in this repo. `access_log off` on `/_next/static/`; missing files still appear in nginx `error.log`.

### Client error fidelity

- `ClientErrorListener` for a non-`Error` window event sends only `event.message`. Safari SyntaxError often has an empty stack. Backend `toCapturedError` then invents a `sentry.ts` stack unless the site sends location. Backend plan also stops inventing that stack when `stack` is omitted.

### ResizeObserver

- After the Header/Footer/banner/landing measure fix, `error_logs` still has ResizeObserver loop on `/lessons/52848`, `/lessons/52567`, and `/subscription` on 2026-12-23. Message has empty stack.
- App `ResizeObserver` users: `Header`, `Footer`, `AppInstallBanner`, `MainDelivery`, `ImageDrawOverlay`.
- `/lessons/*` unpins the header (`headerScrollsAway`). Header still observes `measureEl` and `bar`, and writes `--site-header-h` to `0px`. Lesson sticky chrome (`StartLessonButton`, participants) uses `--site-header-h`. Desktop `.site-header-root` is `sticky` except `.site-header-unpinned`.
- `/subscription` still uses the pinned Header. Footer is marketing-only (`/` and `/get-your-prize`). `AppInstallBanner` can show on `/subscription` (not an immersive path). Banner writes `--app-install-banner-h`; mobile header bar is `top-[var(--app-install-banner-h)]`.
- `tests/resizeObserverLayout.test.ts` asserts the previous rAF / skip-unchanged rules and that loop messages stay reportable. It does not cover lesson-unpinned or subscription+banner interaction.

## Scope

Site only, after backend ws1:

- Skip extension-origin window/SDK events by stack or filename URL; keep first-party reporting
- Put `filename` / `lineno` / `colno` into `stack` when `error.stack` is missing
- Catch remaining `play()` rejections
- Forward tunnel envelopes with the validated public key
- Make HTML/document responses non-cacheable or short-cache; keep hashed static retention; ChunkLoadError recovery reports then reloads once
- Reproduce and fix remaining ResizeObserver layout writes on lessons and subscription
- Tests listed in `package.json`; `npm run lint` and `npm test`

## Out of scope

- Ignore lists or `beforeSend` drops by message for ResizeObserver, ChunkLoadError, SyntaxError, NotSupportedError, `M_ID`, or other first-party failures
- Reload-only ChunkLoadError “fix”
- Filtering ChunkLoadError out of ingest
- MetaMask / Urban VPN product changes
- Resolving old GlitchTip issues
- Production deploy
- Editing VPS nginx in this task (document an ops step only if app headers are not enough)
- Guest catalog login wall
- Mobile store rebuild
- `.env*`, secrets, DSNs, `node_modules`
- Printing public keys, DSNs, or tokens in logs or test output

## Risks

- Tunnel must keep rejecting other projects/keys. Forward only the **validated** envelope public key. Do not log the key.
- Extension skip must use stack/filename URL schemes. A first-party error whose message mentions an extension stays reported.
- `play()` catch must leave the player paused and must not swallow unrelated media `error` events.
- `force-dynamic` / no-store HTML increases origin renders. Hashed `/_next/static` stays long-cacheable. Guest catalog HTML must still render without login.
- If live `/` still returns year-long `s-maxage` after the app change, nginx/proxy cache is involved. Record that as an ops follow-up; do not edit the VPS here.
- Chunk recovery reload must happen **after** `reportClientError`. A second failure in the same tab must not loop reloads.
- ResizeObserver work must keep header/footer/banner visual behavior. If a loop remains, it stays reported.
- `src/app/layout.tsx` is owned by ws5 (cache export + mount recovery). Other streams must not edit it.

## Locked behavior

### Extension-origin skip (client + SDK)

Schemes (case-insensitive), same as the backend plan:

- `chrome-extension://`
- `moz-extension://`
- `safari-extension://`
- `safari-web-extension://`

Skip / do not send when **stack** or **filename** contains one of those URLs.

Do **not** skip by `message` (`M_ID`, `MetaMask`, the word `chrome-extension` in text, etc.).

Apply in:

- `ClientErrorListener` (window `filename` + `error.stack` / rejection `stack`)
- `reportClientError` (stack on the payload)
- Sentry `beforeSend` in `src/lib/sentry.ts` (event stack frames / filename). Dropping by frame URL is allowed. Dropping by message is not.

First-party ChunkLoadError, ResizeObserver, SyntaxError, NotSupportedError stay reported to `/api/client-errors` and, once the tunnel works, to GlitchTip project 2.

No new ingest JSON field. Backend already drops extension **stacks**.

### Window errors without `error.stack`

When the listener handles `ErrorEvent` and `event.error` is not an `Error` with a stack:

- Build `stack` from `event.filename`, `event.lineno`, `event.colno` (omit missing parts)
- Keep `message` as `event.message`
- Still report first-party events

Unhandled rejections keep using `reason.stack` when present.

### `/monitoring` tunnel

After `parseSentryEnvelope` + `isAllowedSentryEnvelope`:

- Forward to GlitchTip `/api/2/envelope/` with the envelope public key as `sentry_key` query **and** `X-Sentry-Auth: Sentry sentry_version=7, sentry_key=<key>`
- If the incoming request already has a search string, keep other params and ensure `sentry_key` is the validated key
- Reject other projects/keys with 400 as today
- Do not log the key or DSN

`tests/sentryTunnel.test.ts` must assert the forwarded URL/header helper includes `sentry_key` for an allowed envelope and still rejects project 1.

### Media play()

- `VideoPlayer.togglePlay`: `v.play()` must `.catch`. On rejection, leave/set paused UI (`playing` false, controls visible). Do not rethrow.
- `MainPageInfoBlock`: `play()` must `.catch`. Leave the video paused. Do not rethrow.
- Catch `NotSupportedError` and `NotAllowedError` (and other `play()` promise rejections) so they are not `unhandledrejection`.
- Do not hide `<video>` `error` events or unrelated failures.
- Leave already-safe helpers unchanged.

### ChunkLoadError / stale HTML

Keep all of:

1. Deploy still retains previous `.next/static` hashes (`deploy.yml` exclude + sync without `--delete`).
2. HTML/document responses for app routes must not be year-cached. Prefer root `src/app/layout.tsx` `export const dynamic = "force-dynamic"` and/or `revalidate = 0`, plus `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate` on document routes if Next still emits `s-maxage=31536000`. Do **not** shorten cache for `/_next/static/*` hashed assets.
3. Client recovery: on ChunkLoadError, `Loading chunk` / `Loading CSS chunk`, or a window error whose `filename` is `/_next/static/…` (including Safari `Unexpected token '{'` on that URL): **report first**, then reload **once** per tab (`sessionStorage` flag). A second hit in the same tab does not reload again. The error stays ingest-visible.
4. Do not add an ingest ignore for ChunkLoadError.

If after the app header change a live document still returns year-long cache, write that nginx/proxy is caching HTML and needs an ops Cache-Control change. Do not edit VPS files in this task.

Guest `/` and `/lesson_plans` stay reachable without login.

### ResizeObserver

Do **not** filter the message.

ws6 must open `/lessons/<id>` and `/subscription`, find the remaining layout write, and stop the observer callback from resizing an observed node in a loop.

Inspect at least:

- `Header` on unpinned `/lessons/*` (writes `--site-header-h: 0px` while observing `measureEl` / `bar`; lesson sticky nodes consume that variable)
- `Header` + `AppInstallBanner` on `/subscription` (pinned header, banner `--app-install-banner-h`, mobile bar `top`)
- Whether `apply()` still writes a CSS variable that changes observed size after the previous rAF fix

Keep publishing the same CSS variables and pin behavior. Update `tests/resizeObserverLayout.test.ts` for the new rule. Loop messages stay reportable (`reportClientError` / listener must not match `ResizeObserver`).

## Workstreams

Owned paths do not overlap. Site implement starts after backend ws1. `ws2`–`ws6` may run in parallel. `ws7` registers any **new** test files after those streams land. Streams may extend test files already listed in `package.json`.

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws2 | Skip extension-origin client/SDK events; send filename/lineno when stack is missing | `src/components/ClientErrorListener/index.tsx`, `src/utils/reportClientError.ts`, `src/lib/sentry.ts`, `tests/reportClientError.test.ts` | backend ws1 | Extension stack/filename is not POSTed; first-party errors still POST; Safari-style window error without stack includes filename/lineno in `stack`; no message-text ignore list |
| ws3 | Catch `play()` rejection in lesson player and landing info video | `src/components/VideoPlayer/index.tsx`, `src/components/MainPageInfoBlock/index.tsx`, `tests/mediaPlayRejection.test.ts` | backend ws1 | Failed `play()` does not become `unhandledrejection`; UI stays paused; unrelated media errors stay visible |
| ws4 | Tunnel forwards validated `sentry_key` | `src/app/monitoring/route.ts`, `src/lib/sentryTunnel.ts`, `tests/sentryTunnel.test.ts` | backend ws1 | Allowed site envelope is forwarded with `sentry_key` (query and/or `X-Sentry-Auth`); other projects/keys still 400; tests do not print the key |
| ws5 | Stale HTML + ChunkLoadError recovery; keep static retention | `src/app/layout.tsx`, `next.config.mjs`, `.github/workflows/deploy.yml`, `src/components/ChunkLoadRecovery/index.tsx`, `tests/chunkLoadRecovery.test.ts`, `tests/htmlDocumentCache.test.ts` | backend ws1 | Document responses are not year-cached; `/_next/static` retention stays; recovery reports then reloads once; ChunkLoadError remains reportable |
| ws6 | Remaining ResizeObserver layout write on lessons/subscription | `src/components/Header/index.tsx`, `src/components/Footer/index.tsx`, `src/components/AppInstallBanner/index.tsx`, `src/components/MainDelivery/index.tsx`, `src/app/editor/components/view/ImageDraw/ImageDrawOverlay.tsx`, `src/app/lessons/[id]/page.tsx`, `src/app/lessons/components/StartLessonButton/index.tsx`, `src/app/subscription/page.tsx`, `src/app/globals.css`, `src/constants/uiLayers.ts`, `tests/resizeObserverLayout.test.ts` | backend ws1 | Remaining loop write on `/lessons/...` and `/subscription` is fixed; CSS vars / pin behavior stay; loop messages still reportable |
| ws7 | Register new site tests | `package.json` | ws2, ws3, ws4, ws5, ws6 | `npm test` runs `tests/mediaPlayRejection.test.ts`, `tests/chunkLoadRecovery.test.ts`, `tests/htmlDocumentCache.test.ts`, and any other new file those streams added; `npm run lint` passes |

`src/instrumentation-client.ts` stays on `tunnel: "/monitoring"`; ws4 does not need to edit it unless a test proves otherwise.

ws5 owns `src/app/layout.tsx` so it can set document cache policy and mount `ChunkLoadRecovery`. ws2 must not edit layout.

ws6 may leave a listed file unchanged if inspection shows it is not the remaining write. Do not expand into unrelated lesson features.

### ws2 notes

- Helper for “is extension origin” belongs in `reportClientError.ts` or a file owned by ws2. `sentry.ts` may import it.
- Extend `tests/reportClientError.test.ts` for skip-by-stack and keep-first-party. If listener behavior needs its own file, name it and leave registration to ws7.
- Keep the existing ingest-path self-report guard.

### ws3 notes

- Prefer a source-read or tiny unit test that `play()` is chained with `catch` in both owned components.
- Do not change `LoopVideo` / media-sync helpers.

### ws4 notes

- Build the GlitchTip URL from the parsed envelope key, not from the browser query (tunnel mode sends none).
- Keep production fallback `http://127.0.0.1:8000` with `Host: errors.2easyeng.ru`.

### ws5 notes

- Confirm `deploy.yml` still excludes `.next/static` from `--delete` and syncs static without delete. Do not add a prune that deletes the previous deploy’s hashes.
- Recovery component is new; mount it from layout.
- `htmlDocumentCache` tests may read layout/`next.config` exports or a tiny header helper. Hashed static must not get `no-store`.

### ws6 notes

- Reproduce on `/lessons/...` and `/subscription` at mobile and desktop widths if a local/dev server is available; otherwise inspect the write path and lock the test to the actual fix.
- Previous Header rule stays: do not observe the root node whose height is the `--site-header-h` spacer.

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`):

- [ ] Browser-extension window errors (`chrome-extension://` / `moz-extension://` / `safari-extension://` / `safari-web-extension://` stack or filename) are not sent to ingest or GlitchTip; first-party errors still are
- [ ] POST `/monitoring` with a site tunnel envelope reaches GlitchTip project 2 (not 403 Denied); other projects/keys stay rejected
- [ ] Lesson `VideoPlayer` and landing `MainPageInfoBlock` handle `play()` rejection without `unhandledrejection`; UI stays paused
- [ ] `/` and `/lesson_plans` HTML are not served with year-long `s-maxage`; previous hashed `/_next/static` files stay on deploy; ChunkLoadError / CSS chunk failure is reported and reloads at most once per tab
- [ ] ResizeObserver loop is gone on `/lessons/...` and `/subscription` because the layout write was fixed; any remaining loop is still reported
- [ ] Window errors without `error.stack` include filename/lineno so the stored stack is not the API `sentry.ts` frame
- [ ] `npm run lint` and `npm test` pass
- [ ] Non-regressions: guest `/lesson_plans` still browses without login; first-party ChunkLoadError / ResizeObserver / SyntaxError / NotSupportedError are not ignore-listed; hashed static assets stay cacheable

Backend acceptance (extension ingest drop, empty-stack capture) is in the backend plan.

## Next

- Wait for user approval of this plan **and** the backend plan
- Implement backend ws1 first
- Then `/implement <wsid>` on this repo (parallel if paths do not overlap)
- `/feature-review`
- `/test-automated` + `/test-manual`
- Stop on blockers
- `/accept`
