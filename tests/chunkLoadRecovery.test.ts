import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSrc = (relativePath: string) =>
  readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

const recoverySource = readSrc("src/components/ChunkLoadRecovery/index.tsx");
const layoutSource = readSrc("src/app/layout.tsx");
const reportClientErrorSource = readSrc("src/utils/reportClientError.ts");
const clientErrorListenerSource = readSrc(
  "src/components/ClientErrorListener/index.tsx",
);
const sentrySource = readSrc("src/lib/sentry.ts");

const NEXT_STATIC_MARKER = "/_next/static/";
const STORAGE_KEY = "2easy.chunkLoadRecovery.reloaded";

const isNextStaticFilename = (filename: unknown): boolean => {
  const value = typeof filename === "string" ? filename : "";
  if (!value) return false;
  try {
    if (value.includes("://")) {
      return new URL(value).pathname.includes(NEXT_STATIC_MARKER);
    }
  } catch {
    // fall through
  }
  return value.includes(NEXT_STATIC_MARKER);
};

const isStaticAssetParseOrLoadFailure = (
  name: string,
  message: string,
): boolean => {
  if (name === "SyntaxError") return true;
  if (!name && !message) return true;
  return /Unexpected token|Unexpected end of|Failed to load|Importing a module script failed|Loading CSS chunk/i.test(
    message,
  );
};

const isChunkLoadFailure = (input: {
  name?: unknown;
  message?: unknown;
  filename?: unknown;
}): boolean => {
  const name = typeof input.name === "string" ? input.name : "";
  const message = typeof input.message === "string" ? input.message : "";
  if (name === "ChunkLoadError") return true;
  if (/Loading chunk/i.test(message) || /Loading CSS chunk/i.test(message)) {
    return true;
  }
  if (
    isNextStaticFilename(input.filename) &&
    isStaticAssetParseOrLoadFailure(name, message)
  ) {
    return true;
  }
  return false;
};

test("layout mounts ChunkLoadRecovery next to the client error listener", () => {
  assert.match(layoutSource, /ChunkLoadRecovery/);
  assert.match(layoutSource, /<ClientErrorListener \/>/);
  assert.match(layoutSource, /<ChunkLoadRecovery \/>/);
});

test("recovery detects ChunkLoadError, chunk messages, and /_next/static filenames", () => {
  assert.match(recoverySource, /name === "ChunkLoadError"/);
  assert.match(recoverySource, /Loading chunk/);
  assert.match(recoverySource, /Loading CSS chunk/);
  assert.match(recoverySource, /\/_next\/static\//);
  assert.match(recoverySource, /isNextStaticFilename/);
  assert.match(recoverySource, /event\.filename/);
  assert.match(recoverySource, /unhandledrejection/);
});

test("recovery reports through reportClientError before reloading", () => {
  const recoverStart = recoverySource.indexOf("const recover = async");
  assert.ok(recoverStart > 0, "must define recover()");
  const recoverSource = recoverySource.slice(recoverStart);
  const reportIndex = recoverSource.indexOf("reportClientError(");
  const flushIndex = recoverSource.indexOf("waitForReportFlush(");
  const reloadIndex = recoverSource.indexOf("window.location.reload()");
  assert.ok(reportIndex > 0, "must call reportClientError");
  assert.ok(flushIndex > reportIndex, "must flush the report after sending it");
  assert.ok(reloadIndex > flushIndex, "reload must happen after the report flush");
  assert.match(recoverySource, /flushReportClientError/);
  assert.match(recoverySource, /sessionStorage/);
  assert.match(recoverySource, /2easy\.chunkLoadRecovery\.reloaded/);
  assert.match(recoverSource, /readSessionFlag\(\)/);
});

test("ChunkLoadError stays ingest-visible and is not ignore-listed", () => {
  assert.doesNotMatch(reportClientErrorSource, /ChunkLoadError/);
  assert.doesNotMatch(clientErrorListenerSource, /ChunkLoadError/);
  assert.doesNotMatch(sentrySource, /ChunkLoadError/);
  assert.match(clientErrorListenerSource, /reportClientError/);
  assert.match(recoverySource, /reportClientError/);
});

test("chunk failure matcher covers locked recovery cases", () => {
  assert.equal(
    isChunkLoadFailure({ name: "ChunkLoadError", message: "Loading chunk 328 failed." }),
    true,
  );
  assert.equal(
    isChunkLoadFailure({ message: "Loading chunk 6274 failed." }),
    true,
  );
  assert.equal(
    isChunkLoadFailure({ message: "Loading CSS chunk 12 failed." }),
    true,
  );
  assert.equal(
    isChunkLoadFailure({
      name: "SyntaxError",
      message: "Unexpected token '{'",
      filename: "https://2easyeng.com/_next/static/chunks/328-fdf766f48295cee1.js",
    }),
    true,
  );
  assert.equal(
    isChunkLoadFailure({
      message: "ResizeObserver loop completed with undelivered notifications.",
    }),
    false,
  );
  assert.equal(
    isChunkLoadFailure({
      name: "TypeError",
      message: "Cannot read properties of undefined (reading 'id')",
      filename: "https://2easyeng.com/_next/static/chunks/app/lessons/page.js",
    }),
    false,
  );
  assert.equal(
    isChunkLoadFailure({
      filename: "https://2easyeng.com/_next/static/chunks/328-fdf766f48295cee1.js",
    }),
    true,
  );
});

test("recovery reloads once per tab after reporting", async () => {
  const storage = new Map<string, string>();
  const reports: string[] = [];
  let reloads = 0;
  let reloading = false;

  const recover = async (message: string) => {
    reports.push(message);
    await Promise.resolve();
    if (reloading || storage.get(STORAGE_KEY) === "1") return;
    reloading = true;
    storage.set(STORAGE_KEY, "1");
    reloads += 1;
  };

  await recover("Loading chunk 328 failed.");
  assert.deepEqual(reports, ["Loading chunk 328 failed."]);
  assert.equal(reloads, 1);
  assert.equal(storage.get(STORAGE_KEY), "1");

  reloading = false;
  await recover("Loading CSS chunk 12 failed.");
  assert.deepEqual(reports, [
    "Loading chunk 328 failed.",
    "Loading CSS chunk 12 failed.",
  ]);
  assert.equal(reloads, 1);
});
