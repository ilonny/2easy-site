import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const read = (relative: string) =>
  readFileSync(new URL(relative, import.meta.url), "utf8");

test("BodyContainer keeps marathon sessions on /m", () => {
  const source = read("../src/app/BodyContainer.tsx");
  assert.match(source, /isMarathonPublicPath/);
  assert.match(source, /isMarathonSessionProfile/);
  assert.match(source, /readMarathonHash/);
  assert.match(source, /\/m\/\$\{marathonHash\}/);
});

test("readMarathonHash ignores leftover localStorage without a marathon profile", () => {
  const source = read("../src/app/m/lib/session.ts");
  assert.match(source, /marathonHashFromProfile/);
  assert.match(source, /origin/);
  assert.doesNotMatch(
    source,
    /if \(fromProfile\) return fromProfile;\s*return String\(readFromLocalStorage/,
  );
});

test("ordinary login and registration clear leftover marathonHash", () => {
  const login = read("../src/app/login/components/LoginForm/index.tsx");
  const registration = read(
    "../src/app/registration/components/RegistrationForm/index.tsx",
  );
  assert.match(login, /clearMarathonSession/);
  assert.match(registration, /clearMarathonSession/);
});

test("HeaderProfile sends CRM students to student-account unless marathon session", () => {
  const source = read("../src/profile/components/HeaderProfile/index.tsx");
  assert.match(source, /isMarathonSessionProfile/);
  assert.match(source, /\/student-account\/\$\{profile.studentId\}/);
});

test("teacher lessons tab calls live open/close and shows access_override", () => {
  const picker = read("../src/app/marathons/components/MarathonLessonPicker.tsx");
  const api = read("../src/app/marathons/hooks/useMarathonApi.ts");
  const card = read("../src/app/marathons/[id]/page.tsx");
  assert.match(picker, /accessOverrideOf/);
  assert.match(picker, /onOpenLesson/);
  assert.match(picker, /onCloseLesson/);
  assert.match(api, /marathonApi.lessonOpen/);
  assert.match(api, /marathonApi.lessonClose/);
  assert.match(card, /setLessonOverride/);
});

test("teacher marathon add copies a source and guest catalog stays public", () => {
  const picker = read("../src/app/marathons/components/MarathonLessonPicker.tsx");
  const header = read("../src/components/HeaderMenuList/index.tsx");
  assert.match(picker, /marathons.addLesson/);
  assert.match(picker, /marathons.createLesson/);
  assert.doesNotMatch(picker, /Добавить свой урок/);
  assert.match(header, /href: "\/lesson_plans"/);
  assert.match(header, /href: "\/speaking_games"/);
  assert.match(header, /href: "\/cards"/);
  assert.match(header, /href: "\/grammar"/);
});

test("teacher review tab loads progress, review route and throw on failed review", () => {
  const panel = read("../src/app/marathons/components/MarathonReviewPanel.tsx");
  const api = read("../src/app/marathons/hooks/useMarathonApi.ts");
  const card = read("../src/app/marathons/[id]/page.tsx");
  const review = read(
    "../src/app/marathons/[id]/review/[participantId]/[marathonLessonId]/page.tsx",
  );
  const paths = read("../src/app/marathons/lib/paths.ts");
  assert.match(api, /marathonApi.progress/);
  assert.match(paths, /marathonReviewLessonPath/);
  assert.match(paths, /tab=review/);
  assert.doesNotMatch(panel, /participantAnswers/);
  assert.match(panel, /Accordion/);
  assert.match(panel, /AccordionItem/);
  assert.match(panel, /selectionMode="multiple"/);
  assert.match(panel, /marathonReviewLessonPath/);
  assert.match(api, /participantReview/);
  assert.match(api, /approved/);
  assert.match(api, /data\?\.success !== true/);
  assert.match(api, /throw new Error/);
  assert.match(card, /MarathonReviewPanel/);
  assert.match(card, /useMarathonProgress/);
  assert.match(card, /searchParams\.get\("tab"\)/);
  assert.match(card, /tab === "review"/);
  assert.match(review, /withLogin/);
  assert.match(review, /EditorLessonIdProvider/);
  assert.match(review, /activeStudentId=\{studentId\}/);
  assert.match(review, /marathonReviewTabPath/);
  assert.match(review, /marathons\.acceptLesson/);
  assert.doesNotMatch(review, /participantAnswers/);
});

test("checkResponse does not send /m 401 to /login", () => {
  const source = read("../src/api/index.tsx");
  assert.match(source, /unauthorizedRedirectPath/);
  assert.doesNotMatch(
    source,
    /res\?\.status === 401 && window\.location\.pathname !== "\/login"/,
  );
});

test("main nav skips marathons after lesson plans and guest catalog routes stay listed", () => {
  const source = read("../src/components/HeaderMenuList/index.tsx");
  const profile = read("../src/profile/components/HeaderProfile/index.tsx");
  assert.doesNotMatch(source, /href: "\/marathons"/);
  assert.match(source, /href: "\/lesson_plans"/);
  assert.match(source, /href: "\/speaking_games"/);
  assert.match(source, /href: "\/cards"/);
  assert.match(source, /href: "\/grammar"/);
  assert.match(profile, /router\.push\("\/marathons"\)/);
});

test("marathon player reuses ExList and skips teacher withLogin", () => {
  const source = read("../src/app/m/[hash]/lessons/[lessonId]/page.tsx");
  assert.match(source, /from "@\/app\/editor\/components\/view\/ExList"/);
  assert.doesNotMatch(source, /withLogin/);
});

test("marathon player pins exercise answers to the route lessonId", () => {
  const player = read("../src/app/m/[hash]/lessons/[lessonId]/page.tsx");
  const hook = read("../src/app/editor/hooks/useEditorLessonId.ts");
  const answers = read("../src/app/editor/hooks/useExAnswer.ts");
  assert.match(player, /EditorLessonIdProvider/);
  assert.match(player, /lessonId=\{lessonIdNum \?\? lessonId\}/);
  assert.match(hook, /params\?\.id \?\? params\?\.lessonId/);
  assert.match(answers, /if \(!lessonIdNum \|\| !exIdNum\)/);
});

const collectFiles = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    return entry.isDirectory() ? collectFiles(full) : [full];
  });

test("marathon /m pages never call CRM dictionary paths", () => {
  const root = fileURLToPath(new URL("../src/app/m", import.meta.url));
  for (const file of collectFiles(root)) {
    const source = readFileSync(file, "utf8");
    assert.doesNotMatch(source, /['"`]\/dictionary\//, file);
    assert.doesNotMatch(source, /\/dictionary\/\$\{/, file);
    assert.doesNotMatch(source, /useDictionary/, file);
    assert.doesNotMatch(source, /\/lessons\/[^"'`]+\/dictionary/, file);
  }
});

test("marathon cabinet opens participant dictionary only after login", () => {
  const cabinet = read("../src/app/m/[hash]/page.tsx");
  const loggedStart = cabinet.indexOf("if (loggedIntoThis)");
  const guestStart = cabinet.lastIndexOf("return (\n    <CatalogPageShell title={title}>");
  assert.ok(loggedStart > 0 && guestStart > loggedStart);
  const loggedSection = cabinet.slice(loggedStart, guestStart);
  const guestSection = cabinet.slice(guestStart);
  assert.match(loggedSection, /DictionaryModal/);
  assert.match(loggedSection, /source=\{\{ kind: "marathon", hash \}\}/);
  assert.match(loggedSection, /dictionary\.tab/);
  assert.match(loggedSection, /Словарь/);
  assert.doesNotMatch(loggedSection, /profile\.studentId/);
  assert.doesNotMatch(guestSection, /DictionaryModal/);
  assert.doesNotMatch(guestSection, /dictionary\.tab/);
  assert.doesNotMatch(guestSection, /Словарь/);
  assert.doesNotMatch(cabinet, /withLogin/);
  assert.doesNotMatch(cabinet, /\/login/);
});

test("marathon player reuses dictionary UI with copy lessonId and no CRM dictionary", () => {
  const player = read("../src/app/m/[hash]/lessons/[lessonId]/page.tsx");
  const api = read("../src/app/marathons/lib/apiPaths.ts");
  assert.match(player, /id="lessonContentWrapper"/);
  assert.match(player, /DictionarySelectionWidget/);
  assert.match(player, /wrapperId="lessonContentWrapper"/);
  assert.match(player, /LessonDictionaryButton/);
  assert.match(player, /LessonDictionaryLayer/);
  assert.match(player, /source=\{\{ kind: "marathon", hash \}\}/);
  assert.match(player, /lessonId=\{playableCopyId\}/);
  assert.match(player, /playableCopyId = lessonIdNum/);
  assert.match(player, /openAddWord\(selection\)/);
  assert.match(player, /openDictionary\(\)/);
  assert.doesNotMatch(player, /['"`]\/dictionary\//);
  assert.doesNotMatch(player, /useDictionary/);
  assert.doesNotMatch(player, /defaultAddWordStudentId/);
  assert.doesNotMatch(player, /openDictionary\(Number\(profile/);
  assert.doesNotMatch(player, /withLogin/);
  assert.doesNotMatch(player, /\/login/);
  assert.match(api, /dictionary:/);
  assert.match(api, /dictionaryLearned:/);
  assert.match(api, /\/marathon\/public\/\$\{encodeURIComponent\(hash\)\}\/dictionary/);
});

test("settings form patches from latest state so title is not wiped", () => {
  const form = read("../src/app/marathons/components/MarathonSettingsForm.tsx");
  const create = read("../src/app/marathons/new/page.tsx");
  const card = read("../src/app/marathons/[id]/page.tsx");
  assert.match(form, /onChange\(\(prev\) => patchMarathonSettings\(prev, partial\)\)/);
  assert.doesNotMatch(form, /onChange\(\{ \.\.\.value, \.\.\.partial \}\)/);
  assert.match(create, /onChange=\{setSettings\}/);
  assert.match(card, /onChange=\{setSettings\}/);
  assert.match(form, /marathon-delayed-start/);
  assert.doesNotMatch(form, /labelPlacement="outside"/);
  assert.match(form, /MarathonFieldHelp/);
  assert.match(form, /marathons\.help\.teacherReview/);
  assert.match(form, /marathons\.help\.delayedStart/);
});
