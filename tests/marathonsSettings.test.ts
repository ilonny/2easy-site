import assert from "node:assert/strict";
import test from "node:test";
import {
  canUseOpenLink,
  accessOverrideOf,
  isLessonLocked,
  marathonCoverOf,
  marathonReviewStatusOf,
  normalizeMarathon,
  parseAllowlistEmails,
  patchMarathonSettings,
  lessonProgressLabel,
  settingsFromMarathon,
  settingsPayload,
  weekdayFromMarathon,
  DEFAULT_MARATHON_SETTINGS,
} from "../src/app/marathons/lib/settings.ts";

test("trial cannot keep open_link access", () => {
  assert.equal(canUseOpenLink({ subscribe_type_id: 1 }), false);
  assert.equal(canUseOpenLink({ subscribe_type_id: 2 }), true);
  const payload = settingsPayload(
    { ...DEFAULT_MARATHON_SETTINGS, access_mode: "open_link" },
    { allowOpenLink: false },
  );
  assert.equal(payload.access_mode, "email_allowlist");
});

test("interval days stay in 1..7 and allowlist emails are unique", () => {
  const payload = settingsPayload({
    ...DEFAULT_MARATHON_SETTINGS,
    progress_mode: "interval",
    interval_days: 12,
  });
  assert.equal(payload.interval_days, 7);
  assert.deepEqual(parseAllowlistEmails("A@Mail.com, a@mail.com; b@x.ru"), [
    "a@mail.com",
    "b@x.ru",
  ]);
});

test("live marathon payload maps cover, hash and weekdays", () => {
  const marathon = normalizeMarathon({
    id: 4,
    title: "Flow",
    cover: "uploads/cover.png",
    hash: "abc123",
    public_path: "/m/abc123",
    weekdays: "[3]",
  });
  assert.equal(marathonCoverOf(marathon), "uploads/cover.png");
  assert.equal(marathon?.image_path, "uploads/cover.png");
  assert.equal(marathon?.hash, "abc123");
  assert.equal(weekdayFromMarathon(marathon), 3);
  assert.equal(settingsFromMarathon(marathon).weekday, 3);
  const payload = settingsPayload({
    ...DEFAULT_MARATHON_SETTINGS,
    progress_mode: "weekday",
    weekday: 5,
  });
  assert.equal(payload.weekday, 5);
  assert.deepEqual(payload.weekdays, [5]);
});

test("locked lessons stay closed until unlock flags allow them", () => {
  assert.equal(isLessonLocked({ locked: true }), true);
  assert.equal(isLessonLocked({ allowed: false }), true);
  assert.equal(isLessonLocked({ allowed: true, locked: true }), false);
  assert.equal(isLessonLocked({}), false);
});

test("closed mode stays locked until teacher override opens the lesson", () => {
  assert.equal(accessOverrideOf({ access_override: "open" }), "open");
  assert.equal(accessOverrideOf({ access_override: "closed" }), "closed");
  assert.equal(accessOverrideOf({ access_override: null }), null);
  assert.equal(isLessonLocked({ locked: true, lock_reason: "closed" }), true);
  assert.equal(isLessonLocked({ locked: false, allowed: true }), false);
});

test("changing progress mode keeps the typed title", () => {
  const typed = patchMarathonSettings(DEFAULT_MARATHON_SETTINGS, {
    title: "Весенний поток",
  });
  const next = patchMarathonSettings(typed, { progress_mode: "closed" });
  assert.equal(next.title, "Весенний поток");
  assert.equal(next.progress_mode, "closed");
});

test("rejected lesson progress is distinct from submitted", () => {
  assert.equal(lessonProgressLabel({ submitted: true }).text, "Отправлен");
  assert.equal(
    lessonProgressLabel({ submitted: true, rejected: true }).text,
    "Отклонено",
  );
  assert.equal(
    lessonProgressLabel({ submitted: true, completed: 1, rejected: true }).text,
    "Пройден",
  );
});

test("review status tracks submit, approve and reject", () => {
  assert.equal(marathonReviewStatusOf(null), "idle");
  assert.equal(
    marathonReviewStatusOf({ submitted_at: "2026-12-21T10:00:00Z" }),
    "submitted",
  );
  assert.equal(
    marathonReviewStatusOf({
      submitted_at: "2026-12-21T10:00:00Z",
      approved_at: "2026-12-21T11:00:00Z",
      completed: 1,
    }),
    "approved",
  );
  assert.equal(
    marathonReviewStatusOf({
      submitted_at: "2026-12-21T10:00:00Z",
      rejected_at: "2026-12-21T11:00:00Z",
      completed: 0,
    }),
    "rejected",
  );
});
