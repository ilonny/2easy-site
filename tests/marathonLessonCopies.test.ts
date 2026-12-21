import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  classifyMarathonAdd,
  constructorLessonIdOf,
  hasOriginalAttachRows,
  marathonAddErrorMessage,
  marathonAddPayload,
  marathonConstructorReturnTo,
  mineCatalogLessons,
  reorderRowIds,
  sourceAlreadyHasCopy,
  twoEasyCatalogLessons,
  TWOEASY_ADD_UNAVAILABLE,
  wouldDeleteCopiesIfWantedSources,
} from "../src/app/marathons/lib/lessonCopies.ts";
import { withReturnTo } from "../src/app/editor/lib/editorBack.ts";
import { marathonLessonRowId } from "../src/app/marathons/lib/settings.ts";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

test("add payload sends only the new source id for copy and old prod", () => {
  assert.deepEqual(marathonAddPayload(77), {
    source_lesson_ids: [77],
    lesson_ids: [77],
  });
});

test("copy API is detected from copied, added copy id, or is_marathon_copy", () => {
  const before = [{ id: 1, marathon_lesson_id: 1, lesson_id: 10 }];
  const afterCopy = [
    ...before,
    {
      id: 2,
      marathon_lesson_id: 2,
      lesson_id: 9001,
      source_lesson_id: 77,
      is_marathon_copy: 1,
    },
  ];
  assert.equal(
    classifyMarathonAdd({
      sourceId: 77,
      postData: {
        success: true,
        copied: true,
        added: [{ source_lesson_id: 77, lesson_id: 9001, marathon_lesson_id: 2 }],
      },
      lessonsBefore: before,
      lessonsAfter: afterCopy,
    }).kind,
    "copy",
  );
  assert.equal(
    classifyMarathonAdd({
      sourceId: 77,
      postData: {
        success: true,
        added: [{ source_lesson_id: 77, lesson_id: 9001, marathon_lesson_id: 2 }],
      },
      lessonsBefore: before,
      lessonsAfter: afterCopy,
    }).attachedLessonId,
    9001,
  );
  assert.equal(
    classifyMarathonAdd({
      sourceId: 77,
      postData: { success: true },
      lessonsBefore: before,
      lessonsAfter: afterCopy,
    }).kind,
    "copy",
  );
});

test("original-attach is not treated as copy success", () => {
  const result = classifyMarathonAdd({
    sourceId: 45408,
    postData: { success: true },
    lessonsBefore: [],
    lessonsAfter: [{ id: 9, marathon_lesson_id: 9, lesson_id: 45408 }],
  });
  assert.equal(result.kind, "original-attach");
  assert.equal(result.attachedLessonId, 45408);
});

test("repeat add of the same source is allowed and does not use wanted-set delete", () => {
  const attached = [
    {
      id: 2,
      marathon_lesson_id: 2,
      lesson_id: 9001,
      source_lesson_id: 77,
      is_marathon_copy: 1,
    },
    {
      id: 3,
      marathon_lesson_id: 3,
      lesson_id: 9002,
      source_lesson_id: 77,
      is_marathon_copy: 1,
    },
  ];
  assert.equal(sourceAlreadyHasCopy(attached, 77), true);
  assert.equal(wouldDeleteCopiesIfWantedSources(attached, [77]), true);
  assert.equal(
    classifyMarathonAdd({
      sourceId: 77,
      postData: {
        success: true,
        copied: true,
        added: [{ source_lesson_id: 77, lesson_id: 9002, marathon_lesson_id: 3 }],
      },
      lessonsBefore: [attached[0]],
      lessonsAfter: attached,
    }).kind,
    "copy",
  );
});

test("remove and reorder use marathon row ids, constructor uses copy lesson_id", () => {
  const row = {
    id: 55,
    marathon_lesson_id: 55,
    lesson_id: 9001,
    source_lesson_id: 77,
    is_marathon_copy: 1,
  };
  assert.equal(marathonLessonRowId(row), 55);
  assert.equal(constructorLessonIdOf(row), 9001);
  assert.equal(marathonConstructorReturnTo(12), "/marathons/12");
  assert.equal(
    withReturnTo("/editor/9001", marathonConstructorReturnTo(12)),
    "/editor/9001?returnTo=%2Fmarathons%2F12",
  );
  assert.deepEqual(
    reorderRowIds(
      [
        { id: 1, marathon_lesson_id: 1, lesson_id: 10 },
        { id: 2, marathon_lesson_id: 2, lesson_id: 20 },
      ],
      0,
      1,
    ),
    [2, 1],
  );
});

test("legacy originals show banner and 2easy 403/404 stays explicit", () => {
  assert.equal(
    hasOriginalAttachRows([
      { id: 1, lesson_id: 45408, is_marathon_copy: 0, source_lesson_id: null },
    ]),
    true,
  );
  assert.equal(
    hasOriginalAttachRows([
      { id: 2, lesson_id: 9001, is_marathon_copy: 1, source_lesson_id: 77 },
    ]),
    false,
  );
  assert.equal(
    marathonAddErrorMessage({ is2easy: true, status: 403, serverMessage: "Нет доступа" }),
    TWOEASY_ADD_UNAVAILABLE,
  );
  assert.equal(
    marathonAddErrorMessage({ is2easy: true, status: 404 }),
    TWOEASY_ADD_UNAVAILABLE,
  );
});

test("picker catalogs keep covers and do not mix sources", () => {
  const mine = mineCatalogLessons([
    { type: "folder", id: 1, title: "Папка" },
    { type: "lesson", id: 10, title: "Мой", image_path: "a.png" },
    { type: "lesson", id: 11, title: "Копия", is_marathon_copy: 1 },
  ]);
  assert.deepEqual(mine, [
    { id: 10, title: "Мой", image_path: "a.png", source: "mine" },
  ]);
  const guest = twoEasyCatalogLessons([
    { id: 80, title: "2easy", image_path: "b.png" },
  ]);
  assert.equal(guest[0]?.source, "2easy");
  assert.equal(guest[0]?.image_path, "b.png");
});

test("client add/remove/reorder no longer replace-all deletes copies", () => {
  const api = read("../src/app/marathons/hooks/useMarathonApi.ts");
  const picker = read("../src/app/marathons/components/MarathonLessonPicker.tsx");
  const card = read("../src/app/marathons/[id]/page.tsx");
  assert.doesNotMatch(api, /saveLessons/);
  assert.doesNotMatch(api, /wanted\.has/);
  assert.match(api, /marathonAddPayload\(sourceId\)/);
  assert.match(api, /data: marathonAddPayload/);
  assert.match(api, /marathonApi.lessonItem/);
  assert.match(api, /marathon_lesson_ids/);
  assert.doesNotMatch(picker, /useLessons/);
  assert.doesNotMatch(picker, /include_course_lessons/);
  assert.match(picker, /\/v2\/catalog/);
  assert.match(picker, /\/main-page-lessons\?disable_limit=1/);
  assert.match(picker, /withReturnTo|marathonConstructorPath/);
  assert.match(picker, /CreateLessonModalForm/);
  assert.doesNotMatch(picker, /onChange\(lessonIds\)/);
  assert.doesNotMatch(card, /onChange=\{\(lessonIds\)/);
  assert.doesNotMatch(card, /saveLessons/);
  assert.match(card, /onAddSource/);
  assert.match(card, /onRemove/);
  assert.match(card, /onReorder/);
});
