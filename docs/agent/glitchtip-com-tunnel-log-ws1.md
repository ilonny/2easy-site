# glitchtip-com-tunnel log — ws1

- workstream: ws1
- plan: follow-up to `docs/agent/glitchtip-monitoring-plan.md`
- status: done

## Done

- Browser SDK on the site now sends events to same-origin `/monitoring`.
- `/monitoring` accepts only the site project envelope and forwards it to GlitchTip.
- This lets `https://2easyeng.com` report errors without `errors.2easyeng.com` DNS.

## Files changed

- `src/instrumentation-client.ts`
- `src/lib/sentryTunnel.ts`
- `src/app/monitoring/route.ts`
- `tests/sentryTunnel.test.ts`
- `package.json`

## Not done / blocked

- `errors.2easyeng.com` still has no public A record at Beget. Dedicated `.com` hostname needs that DNS entry.
- Site code is not deployed yet.

## Notes for review / test

- Local `POST /monitoring` returned 200 and GlitchTip accepted the envelope.
- After deploy, a `.com` page should POST to `https://2easyeng.com/monitoring`, not to `errors.2easyeng.ru`.
- Production `/monitoring` is still 404 until the site is deployed.
