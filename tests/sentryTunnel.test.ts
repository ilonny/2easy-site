import assert from "node:assert/strict";
import test from "node:test";
import {
  isAllowedSentryEnvelope,
  parseSentryEnvelope,
} from "../src/lib/sentryTunnel.ts";

test("parses site envelope DSN and allows only the site project", () => {
  const body = `${JSON.stringify({
    dsn: "https://8c7681b1-428f-4f0d-871a-f239199d293b@errors.2easyeng.ru/2",
  })}\n{"type":"event"}`;
  const parsed = parseSentryEnvelope(body);
  assert.deepEqual(parsed, {
    projectId: "2",
    publicKey: "8c7681b1-428f-4f0d-871a-f239199d293b",
  });
  assert.equal(isAllowedSentryEnvelope(parsed), true);
});

test("rejects envelopes for other projects or keys", () => {
  const apiEnvelope = `${JSON.stringify({
    dsn: "https://fe2f0afc-b175-4968-b9e3-091d41ac9699@errors.2easyeng.ru/1",
  })}\n{}`;
  assert.equal(isAllowedSentryEnvelope(parseSentryEnvelope(apiEnvelope)), false);
  assert.equal(isAllowedSentryEnvelope(parseSentryEnvelope("not-json")), false);
});
