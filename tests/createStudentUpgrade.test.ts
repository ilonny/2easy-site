import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { parsePlanUpgradeRequired } from "../src/app/student/components/CreateStudentModalForm/planUpgrade.ts";

const createSource = readFileSync(
  new URL(
    "../src/app/student/components/CreateStudentModalForm/index.tsx",
    import.meta.url,
  ),
  "utf8",
);
const listSource = readFileSync(
  new URL("../src/app/student/components/StudentList/index.tsx", import.meta.url),
  "utf8",
);
const prizeSource = readFileSync(
  new URL(
    "../src/app/get-your-prize/components/PrizeApplyModal.tsx",
    import.meta.url,
  ),
  "utf8",
);
const paymentSource = readFileSync(
  new URL("../src/payment/hooks/usePayment.ts", import.meta.url),
  "utf8",
);
const paymentFormSource = readFileSync(
  new URL("../src/payment/components/PaymentForm/index.tsx", import.meta.url),
  "utf8",
);
const faqRu = JSON.parse(
  readFileSync(new URL("../src/i18n/locales/ru.json", import.meta.url), "utf8"),
);
const faqEn = JSON.parse(
  readFileSync(new URL("../src/i18n/locales/en.json", import.meta.url), "utf8"),
);

test("PLAN_UPGRADE_REQUIRED payload is parsed for create and unarchive", () => {
  const parsed = parsePlanUpgradeRequired({
    success: false,
    status: 403,
    code: "PLAN_UPGRADE_REQUIRED",
    liveCount: 30,
    liveLimit: 30,
    recommendedSize: "m",
  });
  assert.ok(parsed);
  assert.equal(parsed?.liveCount, 30);
  assert.equal(parsed?.liveLimit, 30);
  assert.equal(parsed?.recommendedSize, "m");
  assert.equal(parsed?.needsSchool, false);
});

test("N>150 asks for a school tariff", () => {
  const parsed = parsePlanUpgradeRequired({
    code: "PLAN_UPGRADE_REQUIRED",
    live_count: 151,
    live_limit: 150,
  });
  assert.equal(parsed?.needsSchool, true);
  assert.equal(parsed?.recommendedSize, "school");
});

test("create and unarchive UI open the upgrade modal instead of a generic toast", () => {
  assert.match(createSource, /parsePlanUpgradeRequired/);
  assert.match(createSource, /PlanUpgradeRequiredModal/);
  assert.match(listSource, /parsePlanUpgradeRequired/);
  assert.match(listSource, /PlanUpgradeRequiredModal/);
});

test("PaymentForm checkout sends size, period and kind", () => {
  assert.match(paymentSource, /size,/);
  assert.match(paymentSource, /period,/);
  assert.match(paymentSource, /kind,/);
  assert.match(paymentFormSource, /plan_upgrade/);
});

test("prize checkout defaults missing size to S", () => {
  assert.match(prizeSource, /size="s"/);
});

test("FAQ no longer claims unlimited students", () => {
  assert.doesNotMatch(faqRu.faq.limitsA, /не ограничено|безлимит/i);
  assert.doesNotMatch(faqEn.faq.limitsA, /unlimited/i);
  assert.match(faqRu.faq.limitsA, /30/);
  assert.match(faqEn.faq.limitsA, /30/);
});
