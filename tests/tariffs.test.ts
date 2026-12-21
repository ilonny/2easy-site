import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  PLAN_LIMITS,
  PLAN_PRICES,
  SCHOOL_MARATHON_ADDONS,
  SCHOOL_MARATHON_POOL,
  calcUpgradeQuote,
  getPlanPrice,
  isShorterPeriod,
  normalizePlanSize,
  readPlanSize,
  readSeatSnapshot,
  resolveUpgradePeriod,
} from "../src/subscribe/components/SubscribeTariffs/tariffs.ts";

test("personal S/M/L grid has locked prices and seat caps", () => {
  assert.equal(PLAN_PRICES.s.month.price, 990);
  assert.equal(PLAN_PRICES.s["3month"].price, 2490);
  assert.equal(PLAN_PRICES.s.year.price, 8890);
  assert.equal(PLAN_PRICES.m.month.price, 1690);
  assert.equal(PLAN_PRICES.m["3month"].price, 4290);
  assert.equal(PLAN_PRICES.m.year.price, 15190);
  assert.equal(PLAN_PRICES.l.month.price, 3490);
  assert.equal(PLAN_PRICES.l["3month"].price, 8790);
  assert.equal(PLAN_PRICES.l.year.price, 31290);
  assert.deepEqual(PLAN_LIMITS.s, { live: 30, marathon: 60 });
  assert.deepEqual(PLAN_LIMITS.m, { live: 60, marathon: 120 });
  assert.deepEqual(PLAN_LIMITS.l, { live: 150, marathon: 300 });
  assert.equal(getPlanPrice("m", "month"), 1690);
});

test("missing plan_size is treated as S", () => {
  assert.equal(normalizePlanSize(undefined), "s");
  assert.equal(normalizePlanSize(""), "s");
  assert.equal(readPlanSize({ success: true, subscribe_type_id: 2 }), "s");
  const seats = readSeatSnapshot({
    success: true,
    subscribe_type_id: 2,
  });
  assert.equal(seats.planSize, "s");
  assert.equal(seats.liveLimit, 30);
  assert.equal(seats.marathonLimit, 60);
  assert.deepEqual(seats.upgradeTo, ["m", "l"]);
});

test("mid-period upgrade keeps current period unless selected is longer", () => {
  assert.equal(resolveUpgradePeriod("year", "month"), "year");
  assert.equal(resolveUpgradePeriod("year", "3month"), "year");
  assert.equal(resolveUpgradePeriod("year", "year"), "year");
  assert.equal(resolveUpgradePeriod("3month", "month"), "3month");
  assert.equal(resolveUpgradePeriod("3month", "3month"), "3month");
  assert.equal(resolveUpgradePeriod("3month", "year"), "year");
  assert.equal(resolveUpgradePeriod("month", "month"), "month");
  assert.equal(resolveUpgradePeriod("month", "3month"), "3month");
  assert.equal(resolveUpgradePeriod("month", "year"), "year");
  assert.equal(isShorterPeriod("month", "year"), true);
  assert.equal(isShorterPeriod("3month", "year"), true);
  assert.equal(isShorterPeriod("year", "month"), false);

  const keptYear = calcUpgradeQuote({
    currentSize: "s",
    currentPeriod: "year",
    newSize: "m",
    newPeriod: resolveUpgradePeriod("year", "month"),
    unusedDays: 15,
  });
  assert.equal(keptYear.newPeriod, "year");
  assert.equal(keptYear.samePeriod, true);

  const lengthened = calcUpgradeQuote({
    currentSize: "s",
    currentPeriod: "month",
    newSize: "m",
    newPeriod: resolveUpgradePeriod("month", "year"),
    unusedDays: 15,
  });
  assert.equal(lengthened.newPeriod, "year");
  assert.equal(lengthened.surcharge, 14695);
});

test("upgrade checkout sources resolve period before sending plan_upgrade", () => {
  const grid = readFileSync(
    new URL(
      "../src/subscribe/components/SubscribeTariffs/index.tsx",
      import.meta.url,
    ),
    "utf8",
  );
  const landing = readFileSync(
    new URL("../src/components/MainTariffs/index.tsx", import.meta.url),
    "utf8",
  );
  const payment = readFileSync(
    new URL("../src/payment/components/PaymentForm/index.tsx", import.meta.url),
    "utf8",
  );
  assert.match(grid, /resolveUpgradePeriod/);
  assert.match(grid, /kind === "plan_upgrade"/);
  assert.match(grid, /sizeChoice \?\? \(hasTariff \? seats\.planSize : "s"\)/);
  assert.match(grid, /!isShorterPeriod\(card\.type, currentPeriod\)/);
  assert.match(grid, /isShorterPeriod\(currentPeriod, card\.type\)/);
  assert.match(landing, /resolveUpgradePeriod/);
  assert.match(landing, /checkoutPeriod/);
  assert.match(
    landing,
    /sizeChoice \?\? \(seats\.isPaid \? seats\.planSize : "s"\)/,
  );
  assert.match(
    landing,
    /periodChoice \?\? \(seats\.isPaid \? currentPeriod : "month"\)/,
  );
  assert.match(landing, /isShorterPeriod\(item\.type, currentPeriod\)/);
  assert.match(landing, /disabled=\{periodLocked\}/);
  assert.match(landing, /isShorterPeriod\("month", currentPeriod\)/);
  assert.match(payment, /resolveUpgradePeriod\(currentPeriod, requestedType\)/);
});

test("upgrade quote matches locked examples", () => {
  const samePeriod = calcUpgradeQuote({
    currentSize: "s",
    currentPeriod: "month",
    newSize: "m",
    newPeriod: "month",
    unusedDays: 15,
  });
  assert.equal(samePeriod.surcharge, 350);
  assert.equal(samePeriod.samePeriod, true);
  assert.match(samePeriod.formula, /15/);

  const periodChange = calcUpgradeQuote({
    currentSize: "s",
    currentPeriod: "month",
    newSize: "m",
    newPeriod: "year",
    unusedDays: 15,
  });
  assert.equal(periodChange.surcharge, 14695);
  assert.equal(periodChange.samePeriod, false);
});

test("school marathon pool and addons stay on the locked contract", () => {
  assert.equal(SCHOOL_MARATHON_POOL, 250);
  assert.deepEqual(
    SCHOOL_MARATHON_ADDONS.map((item) => [item.seats, item.amount]),
    [
      [100, 690],
      [200, 990],
      [500, 1990],
    ],
  );
});
