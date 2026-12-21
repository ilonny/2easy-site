import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { joinMessageKind } from "../src/app/m/lib/joinErrors.ts";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

test("join maps allowlist, seats, inactive and participant errors", () => {
  assert.equal(joinMessageKind({ success: true }), "password_sent");
  assert.equal(joinMessageKind({ code: "EMAIL_NOT_IN_LIST" }), "not_in_list");
  assert.equal(joinMessageKind({ code: "EMAIL_NOT_ALLOWED" }), "not_in_list");
  assert.equal(joinMessageKind({ code: "SEATS_FULL" }), "seats_full");
  assert.equal(joinMessageKind({ code: "MARATHON_INACTIVE" }), "inactive");
  assert.equal(
    joinMessageKind({ code: "PARTICIPANT_INACTIVE" }),
    "participant_inactive",
  );
  assert.equal(joinMessageKind({ code: "ALREADY_JOINED" }), "already_joined");
  assert.equal(
    joinMessageKind({ code: "SUBSCRIPTION_REQUIRED" }),
    "subscription_required",
  );
  assert.equal(
    joinMessageKind({ code: "TRIAL_OPEN_LINK_FORBIDDEN" }),
    "trial_open_link",
  );
  assert.equal(joinMessageKind({ message: "почта не в списке" }), "not_in_list");
  assert.equal(joinMessageKind({ message: "набор закрыт" }), "seats_full");
  assert.equal(
    joinMessageKind({ message: "Неверный логин или пароль" }),
    "wrong_password",
  );
  assert.equal(
    joinMessageKind({ code: "PARTICIPANT_NOT_FOUND" }),
    "participant_not_found",
  );
});

test("marathon login writes hash and origin onto the participant profile", () => {
  const source = read("../src/app/m/[hash]/page.tsx");
  assert.match(source, /writeMarathonHash\(hash\)/);
  assert.match(source, /marathonHash: String\(data\.marathon_hash \|\| hash\)/);
  assert.match(source, /origin: "marathon"/);
});
