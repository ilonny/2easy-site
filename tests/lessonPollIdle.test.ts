import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSrc = (relativePath: string) =>
  readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

const answerHook = readSrc("src/app/editor/hooks/useExAnswer.ts");
const mediaSync = readSrc("src/app/lessons/mediaSync/useLessonMediaSync.ts");
const lessonPage = readSrc("src/app/lessons/[id]/page.tsx");

test("answer poll keeps live 5s/7s intervals and skips hidden tabs", () => {
  assert.match(answerHook, /DEFAULT_TEACHER_POLL_MS = 5000/);
  assert.match(answerHook, /DEFAULT_STUDENT_POLL_MS = 7000/);
  assert.match(answerHook, /visibilityState !== "hidden"/);
  assert.match(answerHook, /poller\.visible && isPageVisible\(\)/);
  assert.match(answerHook, /visibilitychange/);
});

test("lesson-focus HTTP poll is fallback while lesson websocket is open", () => {
  assert.match(mediaSync, /lessonMediaSyncClient\.isOpen\(\)/);
  assert.match(mediaSync, /WS_FALLBACK_POLL_MS = 1200/);
  assert.match(mediaSync, /!didInitialFetch \|\| !wsOpen \|\| catchUpOnVisible/);
  assert.match(mediaSync, /visibilitychange/);
  assert.doesNotMatch(mediaSync, /isOpen\(\) \? 4000 : 1200/);
});

test("student lesson page skips focus and exercise list polls on a hidden tab", () => {
  assert.match(lessonPage, /document\.visibilityState === "hidden"/);
  assert.match(lessonPage, /visibilitychange/);
  assert.match(lessonPage, /\/lesson-focus\?lesson_id=/);
  assert.match(lessonPage, /\/ex\/list\?lesson_id=/);
});
