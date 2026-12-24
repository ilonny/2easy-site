import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const cssSource = readFileSync(
  new URL(
    "../src/app/editor/components/view/UnscrambleWordsExView/styles.module.css",
    import.meta.url,
  ),
  "utf8",
);

const viewSource = readFileSync(
  new URL(
    "../src/app/editor/components/view/UnscrambleWordsExView/index.tsx",
    import.meta.url,
  ),
  "utf8",
);

/** Collect every rule body for a CSS-module class, including media queries. */
const classRuleBodies = (css: string, className: string): string[] => {
  const re = new RegExp(`\\.${className}(?![\\w-])\\s*\\{([^}]*)\\}`, "g");
  const bodies: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = re.exec(css))) {
    bodies.push(match[1]);
  }
  return bodies;
};

const joinedRules = (className: string) => {
  const bodies = classRuleBodies(cssSource, className);
  assert.ok(bodies.length > 0, `.${className} rules are missing`);
  return bodies.join("\n");
};

test("empty gapDrop keeps the large drop-target min-width", () => {
  const empty = joinedRules("gapDrop");
  assert.match(empty, /min-width:\s*min\(96px,\s*29vw\)/);
  assert.match(cssSource, /@media\s*\(min-width:\s*640px\)\s*\{[\s\S]*?\.gapDrop\s*\{[^}]*min-width:\s*112px/);
  assert.match(empty, /max-width:\s*100%/);
});

test("filled and incorrect gapDrop rules drop the large empty-slot min-width", () => {
  const filled = joinedRules("gapDropFilled");
  const incorrect = joinedRules("gapDropIncorrect");

  for (const [name, body] of [
    ["gapDropFilled", filled],
    ["gapDropIncorrect", incorrect],
  ] as const) {
    assert.match(
      body,
      /min-width:\s*(0|auto)/,
      `.${name} must reset min-width so the pill hugs content`,
    );
    assert.doesNotMatch(
      body,
      /min-width:\s*(min\(96px|112px)/,
      `.${name} must not keep the empty-slot drop min-width`,
    );
  }
});

test("filled and incorrect fill colors stay mint and red", () => {
  assert.match(joinedRules("gapDropFilled"), /background:\s*#a7f3d0/);
  assert.match(joinedRules("gapDropIncorrect"), /background:\s*#fee2e2/);
});

test("view still applies gapDropFilled and gapDropIncorrect", () => {
  assert.match(viewSource, /styles\.gapDropFilled/);
  assert.match(viewSource, /styles\.gapDropIncorrect/);
  assert.match(
    viewSource,
    /status === "incorrect"\s*\?\s*styles\.gapDropIncorrect\s*:\s*current\s*\?\s*styles\.gapDropFilled/,
  );
});

test("sentenceBlock has visible group chrome and overflow stays visible", () => {
  const block = joinedRules("sentenceBlock");
  assert.match(block, /border:\s*1px solid/);
  assert.match(block, /border-radius:\s*\d+px/);
  assert.match(block, /padding:/);
  assert.match(block, /overflow:\s*visible/);
  assert.match(cssSource, /\.sentenceBlock:last-child\s*\{[^}]*margin-bottom:\s*0/);
});

test("view still wraps each sentence in sentenceBlock", () => {
  assert.match(
    viewSource,
    /<div key=\{sentence\.id\} className=\{styles\.sentenceBlock\}>/,
  );
  assert.match(viewSource, /styles\.pool/);
  assert.match(viewSource, /styles\.slots/);
});

test("view numbers each sentence", () => {
  assert.match(viewSource, /styles\.sentenceLabel/);
  assert.match(viewSource, /editor\.unscrambleSentenceN/);
  assert.match(viewSource, /n:\s*index \+ 1/);
  assert.match(joinedRules("sentenceLabel"), /font-weight:\s*700/);
});
