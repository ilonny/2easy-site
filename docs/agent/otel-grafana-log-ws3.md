# otel-grafana log — ws3

- workstream: ws3
- plan: `docs/agent/otel-grafana-plan.md`
- status: done

## Done

- Browser OTEL posts traces to `{API}/api/otel/v1/traces`.
- API client sends `traceparent` and `X-Session-Id`.
- Session id, `enduser.id`/`login`, clicks, navigation, WS connect actions.
- Guest catalog remains public.
- `npm test`: 88/88 pass.

## Files changed

- `src/instrumentation.ts`, `src/instrumentation-client.ts`, `src/lib/otel/**`, `src/lib/sentry.ts`, `src/api/index.tsx`, `src/auth/context/index.tsx`, WS clients, `src/app/layout.tsx`, `package.json`, `tests/otelTraceparent.test.ts`, `.github/workflows/deploy.yml`

## Not done / blocked

- Site is not redeployed; prod Grafana is not up yet.

## Notes for review / test

- Sentry tracing stays 0.
