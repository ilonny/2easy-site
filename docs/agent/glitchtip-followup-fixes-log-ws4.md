# glitchtip-followup-fixes log — ws4

- workstream: ws4
- plan: `docs/agent/glitchtip-followup-fixes-plan.md`
- status: done

## Done

- After `parseSentryEnvelope` + `isAllowedSentryEnvelope`, `/monitoring` builds the GlitchTip URL from the parsed envelope public key, not from the browser query.
- Forwarded envelope URL always includes `sentry_key` from that validated key. If the incoming request already has a search string, other params are kept and `sentry_key` is overwritten with the validated key.
- Forwarded requests also send `X-Sentry-Auth: Sentry sentry_version=7, sentry_key=<validated key>`.
- Other projects/keys still return 400. The key and DSN are not logged.
- Production fallback remains `http://127.0.0.1:8000` with `Host: errors.2easyeng.ru`, now with the same validated `sentry_key` query.
- `src/instrumentation-client.ts` was left on `tunnel: "/monitoring"`.
- Extended `tests/sentryTunnel.test.ts` so the forwarded URL/header helpers include `sentry_key` for an allowed envelope and project 1 is still rejected. Assertions do not print the key.

## Files changed

- `src/lib/sentryTunnel.ts`
- `src/app/monitoring/route.ts`
- `tests/sentryTunnel.test.ts`
- `docs/agent/glitchtip-followup-fixes-log-ws4.md`

## Not done / blocked

- `package.json` was not edited.
- `src/instrumentation-client.ts` was not edited.

## Notes for review / test

- Run `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test tests/sentryTunnel.test.ts`. Result: 6/6 pass.
- `npx eslint` on the owned source and test files: no warnings or errors.
- After deploy, POST `/monitoring` with a site tunnel envelope (DSN in body, no query) should reach GlitchTip project 2 instead of 403 Denied.
- Other projects/keys must still get 400 from `/monitoring`.
