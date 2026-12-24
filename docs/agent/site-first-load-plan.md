# site-first-load plan

## Goal

Make the first open of `2easyeng.com` fast for guests and logged-in users. Repeat visits are already fast because hashed `/_next/static` files are cached. The cold load currently downloads the lesson editor and waits on remote translations before showing the page.

## Measured current behavior

Guest homepage, no token, 2026-12-24:

- HTML TTFB is already ~110–180 ms. Document `no-store` is not the main delay.
- First load pulls **39** JS/CSS files, **~4.1 MiB** uncompressed / **~1.15 MiB** gzip.
- `/lesson_plans` is similar: **~1.0 MiB** gzip.
- The largest homepage chunk `9676-*.js` is **497 KiB** and contains exercise editor UI (`flash-cards`, `wordsearch`, `editor.taskTitle`). Guests do not render that UI.
- Import chain: root `Header` → `HeaderProfile` → `CreateLessonModalForm` → `CreateLessonWithAiModal` → `AiLessonConstructorPreview` → `ExList` and the exercise views. `Header` statically imports `HeaderProfile`, so guests download the editor even though the guest header only shows Login / Try free.
- `SIdeBar` imports `useOpenCreateLesson` from `HeaderProfile`, which keeps that heavy module on the first-load graph.
- Root layout also mounts `SupportChatWidget` and `VideoCallProvider` / `GlobalVideoCallShell` (Jitsi helpers) on every page.
- `I18nProvider` hides the whole app behind a skeleton until `/translations` returns or 3.5 s pass. Local `ru.json` / `en.json` already ship in the bundle. Remote translations are `cache-control: no-store`.
- Hashed static assets are `public, immutable`. After the first visit those files come from cache, which matches “потом всё быстро”.
- VPN / high RTT multiplies the cold load: HTML and ~39 static files come from `2easyeng.com`, then `/translations` opens a second TLS connection to `api.2easyeng.com`. The UI stays on the skeleton until that API response or 3.5 s. HTML also preloads Yandex and Mail.ru pixels, which compete with CSS/JS on a slow tunnel.
- Direct measurements without VPN: `/translations` ~70–220 ms public, ~7–22 ms on the API host. The 3.5 s figure is the client wait cap, used when the API or the tunnel is slow.

## Scope

- Keep guest home and `/lesson_plans` public.
- Cut first-load JS by code-splitting teacher-only create/AI/editor UI out of the root header graph.
- Show the page from bundled dictionaries immediately; merge remote translations in the background.
- Lazy-load support chat and the global video-call shell until they are needed.
- Drop third-party pixel preloads from the document head so a VPN tunnel spends the first RTTs on CSS/JS.
- Keep HTML `no-store` and previous hashed chunk retention.

## Out of scope

- Backend API changes
- Rewriting NextUI / Sentry / landing design
- Changing poll intervals or auth
- Deploy, unless asked
- Service worker

## Risks

- Create-lesson / AI modal must still open for a subscribed teacher after the split.
- Video call must still persist across lesson navigation after lazy load.
- Remote translation overrides must still apply after first paint.
- Guest catalog browse must stay available without login.

## Workstreams

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws1 | Remove editor/AI/create-lesson from the guest first-load graph; lazy-load chat and video shell; drop third-party pixel preloads | `src/components/Header/index.tsx`, `src/components/HeaderProfile/**`, `src/components/SIdeBar/**`, `src/app/layout.tsx`, `src/components/SupportChat/**`, `src/components/VideoCall/**`, `tests/siteFirstLoad.test.ts`, `docs/agent/site-first-load-log-ws1.md` | — | Guest homepage HTML/JS graph does not include `ExList` / AI constructor preview; create-lesson still opens for a teacher; chat and video call still work when opened; document head does not preload Yandex/Mail.ru pixels |
| ws2 | First paint without waiting for remote translations | `src/i18n/I18nProvider.tsx`, `tests/siteFirstLoadI18n.test.ts`, `docs/agent/site-first-load-log-ws2.md` | — | Page children render immediately from bundled dictionaries; remote translations still merge when the API responds |

`src/app/layout.tsx` belongs to ws1. ws2 must not edit it.

## Feature acceptance

- [ ] Cold guest open of `/` shows landing content without downloading the exercise editor chunk
- [ ] Cold guest open of `/lesson_plans` still shows the public catalog without login
- [ ] First paint is not blocked by `/translations`, including on a high-latency / VPN path
- [ ] Cold load does not preload third-party tracking pixels ahead of CSS/JS
- [ ] Teacher can still open Create lesson / AI lesson from the header
- [ ] Support chat still opens; video call still survives in-app navigation
- [ ] Non-regressions: HTML documents stay `no-store`; hashed `/_next/static` stays cacheable; guest browse stays public

## Next

- Wait for user approval of this plan
- Then continue in the same Agent chat: `/implement ws1` and `/implement ws2` (paths do not overlap)
- `/feature-review`
- `/test-automated` + `/test-manual`
- Stop on blockers
- `/accept`
