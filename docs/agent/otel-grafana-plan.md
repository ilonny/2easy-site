# otel-grafana plan

## Goal

Instrument the Next.js site so user steps share a `trace_id` with the prod API and appear in Grafana. Browser OTLP goes to `{API}/api/otel`, not a public collector.

## Scope

- Browser + Next server OTEL
- `traceparent` on API calls
- Session id, `enduser.id` / `enduser.login`
- Guest `/lesson_plans` without login

## Out of scope

- VPS Grafana compose (backend ws1)
- Showing Grafana to teachers

## Workstreams

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws3 | Site OTEL | `src/instrumentation.ts`, `src/instrumentation-client.ts`, `src/lib/otel/**`, `src/lib/sentry.ts`, `src/sentry.server.config.ts`, `src/api/index.tsx`, WS clients, `src/auth/context/index.tsx`, `package.json`, tests | backend `/api/otel` | guest + login visible; shared trace_id |

## Feature acceptance

- [ ] Guest catalog emits a session without login
- [ ] Login sets `enduser.id`; token not exported
- [ ] Fetch sends `traceparent`; OTLP posts to `/api/otel`
- [ ] Non-regressions: guest catalog without login

## Next

Approved with backend plan. Implement after backend ingest contract.
