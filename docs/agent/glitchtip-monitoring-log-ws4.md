# glitchtip-monitoring log — ws4

- workstream: ws4
- plan: `docs/agent/glitchtip-monitoring-plan.md`
- status: done

## Done

- Deploy build now receives Sentry/GlitchTip env.
- `withSentryConfig` uploads maps only when `SENTRY_AUTH_TOKEN` is present.
- Browser source maps stay hidden.

## Files changed

- `.github/workflows/deploy.yml`
- `next.config.mjs`

## Not done / blocked

- GitHub secrets are not set (`gh` is not logged in). Until then map upload is disabled; runtime DSN still has a public fallback in `src/lib/sentry.ts`.

## Notes for review / test

- Needed secrets: `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN`, `SENTRY_URL`, `SENTRY_ORG`.
