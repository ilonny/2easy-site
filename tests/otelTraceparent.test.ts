import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getOrCreateSessionId } from "../src/lib/otel/session.ts";
import { setOtelUser, getOtelUser } from "../src/lib/otel/user.ts";

describe("site otel helpers", () => {
  it("stores teacher identity without a token", () => {
    setOtelUser({ id: 1169, login: "teacher" });
    assert.deepEqual(getOtelUser(), {
      id: "user:1169",
      login: "teacher",
      role: "teacher",
    });
    setOtelUser(null);
    assert.equal(getOtelUser(), null);
  });

  it("does not throw when session storage is unavailable", () => {
    assert.equal(typeof getOrCreateSessionId(), "string");
  });

  it("samples browser traces and does not trace every click", () => {
    const source = readFileSync(
      new URL("../src/lib/otel/browser.ts", import.meta.url),
      "utf8",
    );
    assert.match(source, /TraceIdRatioBasedSampler\(0\.1\)/);
    assert.doesNotMatch(source, /addEventListener\("click"/);
    assert.match(source, /traceUserAction\("navigation"/);
  });
});
