import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  hydrateTrueFalseStudentValue,
  isTrueFalseAllowNotStated,
  isTrueFalseSentenceValid,
  normalizeTrueFalseAnswer,
  resetNotStatedAnswers,
  toStoredTrueFalseAnswer,
  trueFalseAnswersEqual,
} from "../src/app/editor/components/editor/TrueFalse/types.ts";

const readSrc = (relativePath: string) =>
  readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

const editorSource = readSrc(
  "src/app/editor/components/editor/TrueFalse/index.tsx",
);
const saveSource = readSrc(
  "src/app/editor/components/editor/hooks/useUploadTrueFalseEx.ts",
);
const viewSource = readSrc(
  "src/app/editor/components/view/TrueFalseExView/index.tsx",
);
const en = JSON.parse(readSrc("src/i18n/locales/en.json"));
const ru = JSON.parse(readSrc("src/i18n/locales/ru.json"));

test("normalize True/False/Not stated using the locked read rules", () => {
  assert.equal(normalizeTrueFalseAnswer(true), true);
  assert.equal(normalizeTrueFalseAnswer("true"), true);
  assert.equal(normalizeTrueFalseAnswer(" T "), true);
  assert.equal(normalizeTrueFalseAnswer("1"), true);
  assert.equal(normalizeTrueFalseAnswer(false), false);
  assert.equal(normalizeTrueFalseAnswer("false"), false);
  assert.equal(normalizeTrueFalseAnswer("F"), false);
  assert.equal(normalizeTrueFalseAnswer("0"), false);
  assert.equal(normalizeTrueFalseAnswer("not_stated"), "not_stated");
  assert.equal(normalizeTrueFalseAnswer("not stated"), "not_stated");
  assert.equal(normalizeTrueFalseAnswer("Not Stated"), "not_stated");
  assert.equal(normalizeTrueFalseAnswer("не указано"), "not_stated");
  assert.equal(normalizeTrueFalseAnswer("unknown"), true);
  assert.equal(normalizeTrueFalseAnswer(undefined), true);
});

test("allowNotStated is on only for explicit true", () => {
  assert.equal(isTrueFalseAllowNotStated(true), true);
  assert.equal(isTrueFalseAllowNotStated(false), false);
  assert.equal(isTrueFalseAllowNotStated(undefined), false);
  assert.equal(isTrueFalseAllowNotStated("true"), false);
});

test("legacy boolean sentences stay playable without allowNotStated", () => {
  assert.equal(
    isTrueFalseSentenceValid({ text: "The sun rises.", answer: true }),
    true,
  );
  assert.equal(
    isTrueFalseSentenceValid({ text: "The sun rises.", answer: false }, false),
    true,
  );
  assert.equal(
    isTrueFalseSentenceValid({ text: "The sun rises.", answer: "false" }),
    true,
  );
});

test("Not stated sentences play only when allowNotStated is on", () => {
  const sentence = { text: "The author mentions cats.", answer: "not_stated" };
  assert.equal(isTrueFalseSentenceValid(sentence, true), true);
  assert.equal(isTrueFalseSentenceValid(sentence, false), false);
  assert.equal(isTrueFalseSentenceValid(sentence), false);
  assert.equal(
    isTrueFalseSentenceValid({ text: "  ", answer: "not_stated" }, true),
    false,
  );
});

test("checking compares normalized student value to normalized key", () => {
  assert.equal(trueFalseAnswersEqual("not stated", "not_stated"), true);
  assert.equal(trueFalseAnswersEqual(true, "true"), true);
  assert.equal(trueFalseAnswersEqual(false, "not_stated"), false);
  assert.equal(trueFalseAnswersEqual("not_stated", true), false);
});

test("student hydrate keeps not_stated and legacy booleans", () => {
  assert.equal(hydrateTrueFalseStudentValue(true), true);
  assert.equal(hydrateTrueFalseStudentValue(false), false);
  assert.equal(hydrateTrueFalseStudentValue("not_stated"), "not_stated");
  assert.equal(hydrateTrueFalseStudentValue("not stated"), "not_stated");
  assert.equal(hydrateTrueFalseStudentValue(undefined), undefined);
  assert.equal(hydrateTrueFalseStudentValue("maybe"), undefined);
});

test("uncheck resets Not stated keys to True and save writes booleans only", () => {
  const reset = resetNotStatedAnswers([
    { id: "a", text: "One", answer: "not_stated" },
    { id: "b", text: "Two", answer: false },
  ]);
  assert.deepEqual(reset, [
    { id: "a", text: "One", answer: true },
    { id: "b", text: "Two", answer: false },
  ]);
  assert.equal(toStoredTrueFalseAnswer("not_stated", true), "not_stated");
  assert.equal(toStoredTrueFalseAnswer("not_stated", false), true);
  assert.equal(toStoredTrueFalseAnswer(false, false), false);
  assert.equal(toStoredTrueFalseAnswer("false", true), false);
});

test("editor checkbox, third choice, uncheck reset, and save persist allowNotStated", () => {
  assert.match(editorSource, /editor\.trueFalseAllowNotStated/);
  assert.match(editorSource, /onAllowNotStatedChange/);
  assert.match(editorSource, /resetNotStatedAnswers/);
  assert.match(editorSource, /answer: "not_stated"/);
  assert.match(editorSource, /trueFalseHowHintNotStated/);
  assert.match(editorSource, /trueFalseHowStepsNotStated/);
  assert.match(saveSource, /allowNotStated: isTrueFalseAllowNotStated/);
  assert.match(saveSource, /toStoredTrueFalseAnswer/);
});

test("player shows Not stated, hydrates it, and scores with normalized equality", () => {
  assert.match(viewSource, /allowNotStated &&/);
  assert.match(viewSource, /onChoose\(sentence\.id, "not_stated"\)/);
  assert.match(viewSource, /hydrateTrueFalseStudentValue\(v\.value\)/);
  assert.match(viewSource, /trueFalseAnswersEqual\(sentence\.answer, value\)/);
  assert.doesNotMatch(viewSource, /typeof v\.value === "boolean"/);
});

test("locked i18n labels ship in RU and EN", () => {
  assert.equal(ru.editor.trueFalseAllowNotStated, 'Добавить опцию "Not stated"');
  assert.equal(en.editor.trueFalseAllowNotStated, 'Add "Not stated" option');
  assert.equal(ru.editor.trueFalseNotStated, "Not stated");
  assert.equal(en.editor.trueFalseNotStated, "Not stated");
  assert.match(en.editor.trueFalseHowHintNotStated, /Not stated/);
  assert.match(ru.editor.trueFalseHowHintNotStated, /Not stated/);
  assert.match(en.editor.trueFalseHowStepsNotStated, /Not stated/);
  assert.match(ru.editor.trueFalseHowStepsNotStated, /Not stated/);
});
