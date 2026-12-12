import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  NESTED_OVERLAY_Z_CLASS,
  nestedOverlayModalClassNames,
  OVERLAY_ABOVE_HEADER_Z_CLASS,
} from "../src/constants/uiLayers.ts";

const globalsCss = readFileSync(
  new URL("../src/app/globals.css", import.meta.url),
  "utf8",
);
const createStudentModalSource = readFileSync(
  new URL(
    "../src/app/student/components/CreateStudentModalForm/index.tsx",
    import.meta.url,
  ),
  "utf8",
);

test("add-student dialog stacks above the start-lesson student sheet", () => {
  assert.equal(nestedOverlayModalClassNames.backdrop, NESTED_OVERLAY_Z_CLASS);
  assert.match(
    nestedOverlayModalClassNames.wrapper,
    new RegExp(`^${NESTED_OVERLAY_Z_CLASS}\\b`),
  );
  assert.match(nestedOverlayModalClassNames.wrapper, /!items-center/);
  assert.equal(NESTED_OVERLAY_Z_CLASS, "site-nested-overlay-layer");
  assert.equal(OVERLAY_ABOVE_HEADER_Z_CLASS, "site-overlay-layer");
  assert.notEqual(NESTED_OVERLAY_Z_CLASS, OVERLAY_ABOVE_HEADER_Z_CLASS);

  const overlayZ = Number(
    globalsCss.match(/--overlay-above-header-z:\s*(\d+)/)?.[1],
  );
  const menuZ = Number(globalsCss.match(/--site-menu-z:\s*(\d+)/)?.[1]);
  assert.equal(overlayZ, 70);
  assert.ok(overlayZ + 5 > overlayZ);
  assert.ok(overlayZ + 5 < menuZ);
  assert.match(
    globalsCss,
    /\.site-nested-overlay-layer\s*\{[^}]*z-index:\s*calc\(var\(--overlay-above-header-z\)\s*\+\s*5\)\s*!important;/,
  );
});

test("CreateStudentModalForm uses the nested overlay above the student sheet", () => {
  assert.match(createStudentModalSource, /nestedOverlayModalClassNames/);
  assert.match(createStudentModalSource, /placement="center"/);
  assert.match(createStudentModalSource, /scrollBehavior="inside"/);
  assert.doesNotMatch(
    createStudentModalSource,
    /classNames=\{brandModalClassNames\}/,
  );
});
