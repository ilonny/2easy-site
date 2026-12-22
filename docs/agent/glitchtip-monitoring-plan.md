# glitchtip-monitoring plan

## Goal

Wire `@sentry/nextjs@10` to self-hosted GlitchTip at `https://errors.2easyeng.ru`.

## Scope

- ws3: site runtime
- ws4: CI source maps

## Out of scope

Guest catalog changes, Sentry Cloud, replay/tracing.

## Workstreams

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws3 | Site SDK | `package.json`, lockfile, `next.config.mjs`, instrumentation/sentry configs, error UI, AuthContext, api client, privacy policy | DSN optional | UI/5xx captured; guests still browse |
| ws4 | Site maps | `.github/workflows/deploy.yml` | ws3 | maps uploaded, not publicly served |

## Feature acceptance

- [ ] Site test error appears in `2easy-site`
- [ ] Guest `/lesson_plans` and `/m/*` still work
- [ ] 401/toasts not sent as errors

## Next

Implement after backend contract (DSN host + tags).
