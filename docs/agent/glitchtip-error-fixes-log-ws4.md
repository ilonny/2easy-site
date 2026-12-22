# glitchtip-error-fixes log — ws4

- workstream: ws4
- plan: `docs/agent/glitchtip-error-fixes-plan.md`
- status: done

## Done

- Header now measures a wrapper around the bar and teacher menu. The `--site-header-h` spacer sits outside that wrapper. The observer watches the wrapper and the bar, not the header root whose mobile height is the spacer. `--site-header-h` / `--site-header-extra-h` are written on `requestAnimationFrame` and only when the value changed. Desktop still publishes root height (including padding); mobile still publishes bar height.
- Footer calls `setCanPin` only when the boolean changes, on the next animation frame. The observer watches the inner footer content and `.site-header-bar`, so sticky/relative pinning does not resize the observed node in the same turn. Marketing footer still pins when it fits.
- AppInstallBanner writes `--app-install-banner-h` on `requestAnimationFrame` and skips the write when the measured height is unchanged.
- MainDelivery schedules measure on `requestAnimationFrame` and skips sticky `top` / outer `height` writes when the measured size and computed values are unchanged.
- ImageDrawOverlay updates `box` / `zoomBox` on `requestAnimationFrame` and keeps the previous state object when width and height are unchanged.
- Added `tests/resizeObserverLayout.test.ts`. ResizeObserver messages are still reported; `reportClientError` and `ClientErrorListener` were not edited.
- Guest `/lesson_plans` was not changed.

## Files changed

- `src/components/Header/index.tsx`
- `src/components/Footer/index.tsx`
- `src/components/AppInstallBanner/index.tsx`
- `src/components/MainDelivery/index.tsx`
- `src/app/editor/components/view/ImageDraw/ImageDrawOverlay.tsx`
- `tests/resizeObserverLayout.test.ts`
- `docs/agent/glitchtip-error-fixes-log-ws4.md`

## Not done / blocked

- `package.json` was not edited; ws7 registers the new test file in `npm test`.
- Repo-wide `npm run lint` still reports pre-existing errors outside these owned paths. Owned files lint clean.

## Notes for review / test

- Run `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test tests/resizeObserverLayout.test.ts` until ws7 adds the file to `npm test`. Result: 7/7 pass.
- `npx next lint` on the owned source files: no warnings or errors.
- Visual checks: header still publishes `--site-header-h`; landing desktop still publishes `--site-header-extra-h`; marketing footer still uses `sticky bottom-0` when it fits; app banner spacer still uses `--app-install-banner-h`.
- If a ResizeObserver loop remains, it must still appear in client error reports.
