import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSrc = (relativePath: string) =>
  readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

const layoutSource = readSrc("src/app/layout.tsx");
const nextConfigSource = readSrc("next.config.mjs");
const deploySource = readSrc(".github/workflows/deploy.yml");
const homePageSource = readSrc("src/app/page.tsx");
const lessonPlansPageSource = readSrc("src/app/lesson_plans/page.tsx");

const DOCUMENT_CACHE_CONTROL =
  "private, no-cache, no-store, max-age=0, must-revalidate";

test("root layout forces dynamic document rendering", () => {
  assert.match(layoutSource, /export const dynamic = "force-dynamic"/);
  assert.match(layoutSource, /export const revalidate = 0/);
});

test("document routes send no-store Cache-Control and hashed static does not", () => {
  assert.match(nextConfigSource, new RegExp(DOCUMENT_CACHE_CONTROL));
  assert.match(nextConfigSource, /source: "\/"/);
  assert.match(nextConfigSource, /_next\/static/);
  assert.match(
    nextConfigSource,
    /\(\?!api\/\|_next\/static\|_next\/image\|monitoring\)/,
  );
  assert.doesNotMatch(
    nextConfigSource,
    /source:\s*"\/_next\/static/,
  );
  assert.doesNotMatch(
    nextConfigSource,
    /source:\s*"\/_next\/static\/:path\*"[\s\S]*no-store/,
  );
});

test("hashed /_next/static matcher is excluded from document no-store headers", () => {
  const staticHeaderBlock = nextConfigSource.match(
    /source:\s*"\/_next\/static[^"]*"[\s\S]*?headers:\s*\[[\s\S]*?\]/,
  );
  assert.equal(staticHeaderBlock, null);

  const documentMatcher = nextConfigSource.match(
    /\/:path\(\(\?!api\/\|_next\/static\|_next\/image\|monitoring\)\.\*\)\*/,
  );
  assert.ok(documentMatcher, "document Cache-Control matcher must exclude /_next/static");
});

test("deploy keeps previous hashed .next/static files", () => {
  assert.match(deploySource, /rsync -azc --delete --stats/);
  assert.match(deploySource, /--exclude '\.next\/static'/);
  assert.match(
    deploySource,
    /rsync -azc --stats[\s\S]*\.\/\.next\/static\/ "\$DEST\/\.next\/static\/"/,
  );
  assert.doesNotMatch(
    deploySource,
    /rsync[^\n]*--delete[^\n]*\.next\/static/,
  );
  assert.doesNotMatch(deploySource, /rm -rf[^\n]*\.next\/static/);
  assert.doesNotMatch(deploySource, /find[^\n]*\.next\/static[^\n]*-delete/);
});

test("guest home and lesson plans pages stay client catalog routes", () => {
  assert.match(homePageSource, /"use client"/);
  assert.match(lessonPlansPageSource, /"use client"/);
  assert.doesNotMatch(homePageSource, /withLogin/);
  assert.doesNotMatch(lessonPlansPageSource, /withLogin/);
  assert.doesNotMatch(layoutSource, /withLogin/);
});
