import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  parsePlanUpgradeRequired,
  planUpgradeFromSubscription,
} from "../src/app/student/components/CreateStudentModalForm/planUpgrade.ts";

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

test("create is blocked locally when live seats are full", () => {
  const blocked = planUpgradeFromSubscription({
    success: true,
    subscribe_type_id: 2,
    plan_size: "s",
    liveCount: 30,
    liveLimit: 30,
    upgradeTo: ["m", "l"],
  });
  assert.ok(blocked);
  assert.equal(blocked?.liveCount, 30);
  assert.equal(blocked?.liveLimit, 30);
  assert.equal(blocked?.recommendedSize, "m");
  assert.equal(blocked?.needsSchool, false);

  const open = planUpgradeFromSubscription({
    success: true,
    subscribe_type_id: 2,
    plan_size: "s",
    liveCount: 3,
    liveLimit: 30,
    upgradeTo: ["m", "l"],
  });
  assert.equal(open, null);

  const school = planUpgradeFromSubscription(
    {
      success: true,
      subscribe_type_id: 2,
      isSchoolSubscription: true,
      liveCount: 30,
      liveLimit: 30,
    },
    { isSchool: true },
  );
  assert.equal(school, null);

  const fromList = planUpgradeFromSubscription(
    { success: true, subscribe_type_id: 2, plan_size: "s" },
    { liveCountFallback: 30 },
  );
  assert.equal(fromList?.liveCount, 30);
});

test("create and unarchive UI open the upgrade modal instead of a generic toast", () => {
  assert.match(createSource, /parsePlanUpgradeRequired/);
  assert.match(createSource, /planUpgradeFromSubscription/);
  assert.match(createSource, /PlanUpgradeRequiredModal/);
  assert.match(listSource, /parsePlanUpgradeRequired/);
  assert.match(listSource, /planUpgradeFromSubscription/);
  assert.match(listSource, /PlanUpgradeRequiredModal/);
  const submitStart = createSource.indexOf("const onSubmit");
  const createSubmit = createSource.slice(
    submitStart,
    createSource.indexOf("fetchPostJson", submitStart),
  );
  assert.match(createSubmit, /planUpgradeFromSubscription/);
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
