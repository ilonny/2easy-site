import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSrc = (relativePath: string) =>
  readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

const headerSource = readSrc("src/components/Header/index.tsx");
const footerSource = readSrc("src/components/Footer/index.tsx");
const bannerSource = readSrc("src/components/AppInstallBanner/index.tsx");
const deliverySource = readSrc("src/components/MainDelivery/index.tsx");
const imageDrawSource = readSrc(
  "src/app/editor/components/view/ImageDraw/ImageDrawOverlay.tsx",
);
const reportClientErrorSource = readSrc("src/utils/reportClientError.ts");
const clientErrorListenerSource = readSrc(
  "src/components/ClientErrorListener/index.tsx",
);

const layoutSources = [
  headerSource,
  footerSource,
  bannerSource,
  deliverySource,
  imageDrawSource,
];

test("layout observers apply writes on the next animation frame", () => {
  for (const source of layoutSources) {
    assert.match(source, /requestAnimationFrame/);
    assert.match(source, /cancelAnimationFrame/);
  }
});

test("header observes measured content and still publishes --site-header-h", () => {
  assert.match(headerSource, /resizeObserver\.observe\(measureEl\)/);
  assert.match(headerSource, /resizeObserver\.observe\(bar\)/);
  assert.doesNotMatch(headerSource, /resizeObserver\.observe\(root\)/);
  assert.match(headerSource, /setProperty\("--site-header-h"/);
  assert.match(headerSource, /h-\[var\(--site-header-h\)\] lg:hidden/);
  assert.match(headerSource, /ref=\{measureRef\}/);

  const spacerIndex = headerSource.indexOf(
    'className="h-[var(--site-header-h)] lg:hidden"',
  );
  const measureCloseIndex = headerSource.lastIndexOf("</div>", spacerIndex);
  assert.ok(spacerIndex > 0);
  assert.ok(measureCloseIndex > 0);
  assert.ok(
    headerSource.indexOf("ref={measureRef}") < spacerIndex,
    "spacer must sit outside the measured header content",
  );
});

test("header writes CSS variables only when the measured value changed", () => {
  assert.match(headerSource, /if \(lastHeaderH === value\) return/);
  assert.match(headerSource, /if \(lastExtraH === value\) return/);
});

test("footer pins only when the boolean changes and does not observe the pinned footer", () => {
  assert.match(footerSource, /if \(lastCanPin === nextCanPin\) return/);
  assert.match(footerSource, /setCanPin\(nextCanPin\)/);
  assert.match(footerSource, /observer\.observe\(pinMeasure\)/);
  assert.doesNotMatch(footerSource, /observer\.observe\(footer\)/);
  assert.match(footerSource, /canPin \? "sticky bottom-0" : "relative"/);
  assert.match(footerSource, /querySelector\("\.site-header-bar"\)/);
});

test("banner, landing measure, and image draw skip unchanged sizes", () => {
  assert.match(bannerSource, /if \(lastHeight === nextHeight\) return/);
  assert.match(bannerSource, /setProperty\("--app-install-banner-h"/);
  assert.match(deliverySource, /height === lastStickyHeight/);
  assert.match(deliverySource, /distance === lastDistance/);
  assert.match(deliverySource, /sticky\.style\.top = nextStickyTop/);
  assert.match(deliverySource, /outer\.style\.height = nextOuterHeight/);
  assert.match(
    imageDrawSource,
    /prev\.w === w && prev\.h === h \? prev : \{ w, h \}/,
  );
});

test("resize observer loop messages stay reportable", () => {
  assert.doesNotMatch(reportClientErrorSource, /ResizeObserver/);
  assert.doesNotMatch(clientErrorListenerSource, /ResizeObserver/);
  assert.match(clientErrorListenerSource, /reportClientError/);
});

test("deferred writes do not run in the observer turn and skip repeats", () => {
  const writes: string[] = [];
  let queued: FrameRequestCallback | null = null;
  const raf = (callback: FrameRequestCallback) => {
    queued = callback;
    return 1;
  };

  let lastHeight = "";
  const apply = () => {
    queued = null;
    const nextHeight = "96px";
    if (lastHeight === nextHeight) return;
    lastHeight = nextHeight;
    writes.push(nextHeight);
  };
  const schedule = () => {
    if (!queued) raf(apply);
  };

  schedule();
  assert.deepEqual(writes, []);
  queued?.(0);
  assert.deepEqual(writes, ["96px"]);

  schedule();
  queued?.(0);
  assert.deepEqual(writes, ["96px"]);
});
