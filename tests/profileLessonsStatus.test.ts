import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const profileLessonsSource = readFileSync(
  new URL(
    "../src/app/lessons/components/ProfileLessons/index.tsx",
    import.meta.url,
  ),
  "utf8",
);
const lessonsListSource = readFileSync(
  new URL(
    "../src/app/lessons/components/LessonsList/index.tsx",
    import.meta.url,
  ),
  "utf8",
);
const studentAccountSource = readFileSync(
  new URL("../src/app/student-account/[id]/page.tsx", import.meta.url),
  "utf8",
);
const lessonPlansSource = readFileSync(
  new URL("../src/app/lesson_plans/page.tsx", import.meta.url),
  "utf8",
);

const loadHasRenderableLessonId = (source: string) => {
  const match = source.match(
    /export function hasRenderableLessonId[\s\S]*?return ([^;]+);/,
  );
  assert.ok(match, "hasRenderableLessonId is missing from source");
  return new Function("row", `return ${match[1]};`) as (
    row: { id?: unknown } | null | undefined,
  ) => boolean;
};

const changeLessonStatusBlock = (() => {
  const start = profileLessonsSource.indexOf("changeLessonStatus={");
  const end = profileLessonsSource.indexOf("hideDeleteLessonButton=", start);
  assert.ok(start >= 0 && end > start, "changeLessonStatus block is missing");
  return profileLessonsSource.slice(start, end);
})();

test("student-account status refresh calls getLessons when currentCourse is undefined", () => {
  assert.match(changeLessonStatusBlock, /currentCourse\s*\?/);
  assert.match(
    changeLessonStatusBlock,
    /getCourseLessons\(currentCourse\.id, studentId\)/,
  );

  const defaultBranchMatch = changeLessonStatusBlock.match(
    /: \(relation_id, status, lesson_id, s_id\) => \{\s*changeLessonStatus\(relation_id, status, lesson_id, s_id\)\.then\(\(\) => \{\s*([\s\S]*?)\s*\}\);/,
  );
  assert.ok(defaultBranchMatch, "default changeLessonStatus branch is missing");
  const defaultRefresh = defaultBranchMatch[1];
  assert.match(defaultRefresh, /getLessons\(\)/);
  assert.doesNotMatch(defaultRefresh, /currentCourse\.id/);
  assert.doesNotMatch(defaultRefresh, /getCourseLessons/);

  const currentCourse = undefined as { id: number } | undefined;
  const calls: string[] = [];
  const getLessons = () => {
    calls.push("getLessons");
  };
  const getCourseLessons = (courseId: number) => {
    calls.push(`getCourseLessons:${courseId}`);
  };

  const refresh = () => {
    if (currentCourse) {
      getCourseLessons(currentCourse.id);
      return;
    }
    getLessons();
  };

  assert.doesNotThrow(refresh);
  assert.deepEqual(calls, ["getLessons"]);
});

test("course status refresh still reloads getCourseLessons with currentCourse.id", () => {
  const courseBranchMatch = changeLessonStatusBlock.match(
    /currentCourse\s*\?\s*\(relation_id, status, lesson_id, s_id\) => \{\s*changeLessonStatus\(relation_id, status, lesson_id, s_id\)\.then\(\(\) => \{\s*([\s\S]*?)\s*\}\);/,
  );
  assert.ok(courseBranchMatch, "currentCourse changeLessonStatus branch is missing");
  assert.match(
    courseBranchMatch[1],
    /getCourseLessons\(currentCourse\.id, studentId\)/,
  );
  assert.doesNotMatch(courseBranchMatch[1], /getLessons\(\)/);
});

test("student-account page still mounts ProfileLessons without a currentCourse", () => {
  assert.match(studentAccountSource, /<ProfileLessons/);
  assert.match(studentAccountSource, /studentId=\{studentId\}/);
  assert.match(studentAccountSource, /showChangeStatusButton/);
  assert.doesNotMatch(studentAccountSource, /currentCourse=/);
});

test("null lesson rows and rows without id are skipped; valid guest rows stay", () => {
  const helpers = [
    loadHasRenderableLessonId(profileLessonsSource),
    loadHasRenderableLessonId(lessonsListSource),
  ];
  type TRow = { id?: unknown; title?: string; user_id?: number };
  const rows: Array<TRow | null | undefined> = [
    null,
    undefined,
    { title: "missing id" },
    { id: "", title: "empty id" },
    { id: 11, title: "A1 guest lesson", user_id: 1 },
    { id: 12, title: "A2 guest lesson", user_id: 1 },
  ];

  for (const hasRenderableLessonId of helpers) {
    const kept = rows.filter(
      (row): row is TRow & { id: number; title: string } =>
        hasRenderableLessonId(row),
    );
    assert.deepEqual(
      kept.map((row) => row.id),
      [11, 12],
    );
    assert.deepEqual(
      kept.map((row) => row.title),
      ["A1 guest lesson", "A2 guest lesson"],
    );
  }

  assert.match(profileLessonsSource, /\.filter\(hasRenderableLessonId\)/);
  assert.match(lessonsListSource, /\.filter\(hasRenderableLessonId\)/);
  assert.match(
    lessonsListSource,
    /if \(!hasRenderableLessonId\(lesson\)\) return null;/,
  );
  assert.doesNotMatch(lessonsListSource, /lessons\.map\(\(l\) => l\.id\)/);
});

test("guest /lesson_plans still renders ProfileLessons without a login wall", () => {
  assert.match(lessonPlansSource, /<ProfileLessons \/>/);
  assert.doesNotMatch(lessonPlansSource, /withLogin/);
  assert.match(
    profileLessonsSource,
    /return lessonRows\.filter\(\(l\) => l\.user_id === 1\);/,
  );
});
