import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const viewSource = readFileSync(
  new URL(
    "../src/app/editor/components/view/MatchWordWordExView/index.tsx",
    import.meta.url,
  ),
  "utf8",
);

/** Remaining columns keep stored subsequence after dropping a matched id. */
const remainingIdsKeepingOrder = (
  storedOrder: string[],
  matchedIds: Iterable<string>,
) => {
  const matched = new Set(matchedIds);
  return storedOrder.filter((id) => !matched.has(id));
};

const assertRelativeOrderPreserved = (
  storedOrder: string[],
  remaining: string[],
) => {
  let cursor = 0;
  for (const id of remaining) {
    while (cursor < storedOrder.length && storedOrder[cursor] !== id) {
      cursor += 1;
    }
    assert.ok(
      cursor < storedOrder.length,
      `remaining id ${id} left the stored relative order`,
    );
    cursor += 1;
  }
};

const unpackStoredOrder =
  "const { leftOrder, rightOrder } = sortOrderRef.current;";

const initialOrderBlock = () => {
  const start = viewSource.indexOf("const sortOrderRef");
  const end = viewSource.indexOf(unpackStoredOrder);
  assert.ok(start >= 0, "sortOrderRef is missing from MatchWordWordExView");
  assert.ok(end > start, "stored sortOrderRef unpack is missing");
  return viewSource.slice(start, end);
};

const remainingColumnBlock = () => {
  const start = viewSource.indexOf(unpackStoredOrder);
  assert.ok(start >= 0, "stored sortOrderRef unpack is missing");
  const afterUnpack = viewSource.slice(start);
  const memoEnd = afterUnpack.indexOf("}, [data.matches");
  assert.ok(memoEnd > 0, "sortedMatches memo end is missing");
  return afterUnpack.slice(0, memoEnd);
};

test("remaining ids keep relative order after filtering a matched id", () => {
  const leftOrder = ["w1", "w2", "w3", "w4"];
  const rightOrder = ["w3", "w1", "w4", "w2"];

  const remainingLeft = remainingIdsKeepingOrder(leftOrder, ["w2"]);
  const remainingRight = remainingIdsKeepingOrder(rightOrder, ["w2"]);

  assert.deepEqual(remainingLeft, ["w1", "w3", "w4"]);
  assert.deepEqual(remainingRight, ["w3", "w1", "w4"]);
  assertRelativeOrderPreserved(leftOrder, remainingLeft);
  assertRelativeOrderPreserved(rightOrder, remainingRight);
});

test("further correct matches keep remaining ids as stored-order subsequences", () => {
  const leftOrder = ["w1", "w2", "w3", "w4", "w5"];
  const rightOrder = ["w4", "w1", "w5", "w2", "w3"];

  const remainingLeft = remainingIdsKeepingOrder(leftOrder, ["w2", "w5"]);
  const remainingRight = remainingIdsKeepingOrder(rightOrder, ["w2", "w5"]);

  assert.deepEqual(remainingLeft, ["w1", "w3", "w4"]);
  assert.deepEqual(remainingRight, ["w4", "w1", "w3"]);
  assertRelativeOrderPreserved(leftOrder, remainingLeft);
  assertRelativeOrderPreserved(rightOrder, remainingRight);
});

test("initial derangeAgainst still runs when sortOrderRef is built", () => {
  assert.match(viewSource, /function derangeAgainst/);
  const initial = initialOrderBlock();
  assert.match(initial, /rightOrder = derangeAgainst\(/);
  assert.match(initial, /sortOrderRef\.current = \{ leftOrder, rightOrder, exerciseKey \}/);
});

test("remaining-column construction filters stored order without re-deranging", () => {
  const remaining = remainingColumnBlock();
  assert.match(remaining, /leftOrder\.filter\(\(id\) => restIdsSet\.has\(id\)\)/);
  assert.match(remaining, /rightOrder\.filter\(\(id\) => restIdsSet\.has\(id\)\)/);
  assert.doesNotMatch(remaining, /derangeAgainst\s*\(/);
});
