import { describe, it } from "node:test";
import assert from "node:assert/strict";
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
});
