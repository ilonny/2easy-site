import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  glitchtipEnvelopeUrlWithQuery,
  glitchtipProductionFallbackUrl,
  glitchtipSentryAuthHeader,
  isAllowedSentryEnvelope,
  parseSentryEnvelope,
} from "../src/lib/sentryTunnel.ts";

const siteEnvelope = `${JSON.stringify({
  dsn: "https://8c7681b1428f4f0d871af239199d293b@errors.2easyeng.ru/2",
})}\n{"type":"event"}`;

test("parses site envelope DSN and allows only the site project", () => {
  const parsed = parseSentryEnvelope(siteEnvelope);
  assert.ok(parsed);
  assert.equal(parsed.projectId, "2");
  assert.ok(
    parsed.publicKey === "8c7681b1428f4f0d871af239199d293b" ||
      parsed.publicKey === "8c7681b1-428f-4f0d-871a-f239199d293b",
    "parsed envelope is missing an allowed site public key",
  );
  assert.equal(isAllowedSentryEnvelope(parsed), true);
});

test("rejects envelopes for other projects or keys", () => {
  const apiEnvelope = `${JSON.stringify({
    dsn: "https://fe2f0afc-b175-4968-b9e3-091d41ac9699@errors.2easyeng.ru/1",
  })}\n{}`;
  assert.equal(isAllowedSentryEnvelope(parseSentryEnvelope(apiEnvelope)), false);
  assert.equal(isAllowedSentryEnvelope(parseSentryEnvelope("not-json")), false);
});

test("forwarded URL and auth header include sentry_key from the allowed envelope", () => {
  const parsed = parseSentryEnvelope(siteEnvelope);
  assert.equal(isAllowedSentryEnvelope(parsed), true);
  assert.ok(parsed);

  const forwarded = new URL(
    glitchtipEnvelopeUrlWithQuery(parsed.projectId, parsed.publicKey, ""),
  );
  assert.equal(forwarded.pathname, "/api/2/envelope/");
  assert.equal(forwarded.searchParams.has("sentry_key"), true);
  assert.ok(
    forwarded.searchParams.get("sentry_key") === parsed.publicKey,
    "forwarded URL is missing the validated envelope sentry_key",
  );

  const authHeader = glitchtipSentryAuthHeader(parsed.publicKey);
  assert.ok(
    authHeader.startsWith("Sentry sentry_version=7, sentry_key="),
    "X-Sentry-Auth header is missing the Sentry prefix",
  );
  assert.ok(
    authHeader.endsWith(parsed.publicKey),
    "X-Sentry-Auth header is missing the validated envelope sentry_key",
  );
});

test("keeps other incoming query params and overwrites sentry_key with the envelope key", () => {
  const parsed = parseSentryEnvelope(siteEnvelope);
  assert.ok(parsed);
  const forwarded = new URL(
    glitchtipEnvelopeUrlWithQuery(
      parsed.projectId,
      parsed.publicKey,
      "?sentry_version=7&sentry_key=browser-query-key&foo=bar",
    ),
  );
  assert.equal(forwarded.searchParams.get("sentry_version"), "7");
  assert.equal(forwarded.searchParams.get("foo"), "bar");
  assert.ok(
    forwarded.searchParams.get("sentry_key") === parsed.publicKey,
    "incoming sentry_key was not replaced with the validated envelope key",
  );
});

test("production fallback URL keeps localhost GlitchTip host and sentry_key", () => {
  const parsed = parseSentryEnvelope(siteEnvelope);
  assert.ok(parsed);
  const fallback = new URL(
    glitchtipProductionFallbackUrl(parsed.projectId, parsed.publicKey, ""),
  );
  assert.equal(fallback.origin, "http://127.0.0.1:8000");
  assert.equal(fallback.pathname, "/api/2/envelope/");
  assert.equal(fallback.searchParams.has("sentry_key"), true);
  assert.ok(
    fallback.searchParams.get("sentry_key") === parsed.publicKey,
    "production fallback URL is missing the validated envelope sentry_key",
  );
});

test("monitoring route forwards the validated envelope key", () => {
  const route = readFileSync(
    new URL("../src/app/monitoring/route.ts", import.meta.url),
    "utf8",
  );
  assert.equal(route.includes("parsed.publicKey"), true);
  assert.equal(route.includes("X-Sentry-Auth"), true);
  assert.equal(route.includes("glitchtipEnvelopeUrlWithQuery"), true);
  assert.equal(route.includes("status: 400"), true);
});
