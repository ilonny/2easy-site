# glitchtip-followup-fixes log — ws6

- workstream: ws6
- plan: `docs/agent/glitchtip-followup-fixes-plan.md`
- status: done

## Done

- Remaining `/lessons/...` loop: unpinned Header still observed `measureEl` / `bar` while writing `--site-header-h: 0px`. Lesson sticky nodes consume that variable, so the measure write could retrigger observers. Unpinned lesson/editor Header now publishes `0px` and does not attach `ResizeObserver`. Opening the mobile menu sets `headerScrollsAway` false and re-runs the pinned measure path.
- Remaining `/subscription` loop: Header + AppInstallBanner measurement can toggle the page scrollbar and change viewport width. `html { scrollbar-gutter: stable; }` keeps width stable. Banner and pinned Header heights are rounded to whole pixels and still skip unchanged writes.
- CSS variables `--site-header-h` / `--app-install-banner-h` and pin behavior stay. Loop messages remain reportable.
- Updated `tests/resizeObserverLayout.test.ts`.

## Files changed

- `src/components/Header/index.tsx`
- `src/components/AppInstallBanner/index.tsx`
- `src/app/globals.css`
- `tests/resizeObserverLayout.test.ts`
- `docs/agent/glitchtip-followup-fixes-log-ws6.md`

## Not done / blocked

- Local Next on 3001 did not respond during this stream (`next-server` was busy / hung), so live lesson/subscription repro was not available. The write path was inspected in source.
- Footer, MainDelivery, ImageDrawOverlay, lesson page, StartLessonButton, subscription page, and `uiLayers.ts` were inspected and left unchanged.

## Notes for review / test

- Previous Header rule stays: do not observe the root node whose height includes the `--site-header-h` spacer.
- `reportClientError` / `ClientErrorListener` still have no ResizeObserver ignore list.
- After deploy, `/lessons/<id>` and `/subscription` should stop emitting the loop; any remaining loop must still POST `/api/client-errors`.
