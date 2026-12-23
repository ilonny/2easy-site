# api-otel-hotpath log — ws2

- workstream: ws2
- plan: `/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/api-otel-hotpath-plan.md`
- status: done

## Done

- Browser tracer samples root traces at 10%.
- Click listener removed. Navigation, document load, and fetch tracing stay.

## Files changed

- `src/lib/otel/browser.ts`
- `tests/otelTraceparent.test.ts`
- `docs/agent/api-otel-hotpath-log-ws2.md`

## Not done / blocked

- Not deployed.

## Notes for review / test

- Unsampled browser requests send `traceparent` with sampled flag off, so the API parent-based sampler can drop them.
