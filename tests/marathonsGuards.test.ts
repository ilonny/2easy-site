import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

test("teacher review tab loads progress, answers and approve/reject", () => {
  const panel = read("../src/app/marathons/components/MarathonReviewPanel.tsx");
  const api = read("../src/app/marathons/hooks/useMarathonApi.ts");
  const card = read("../src/app/marathons/[id]/page.tsx");
  assert.match(api, /marathonApi.progress/);
  assert.match(panel, /participantAnswers/);
  assert.match(api, /participantReview/);
  assert.match(api, /approved/);
  assert.match(card, /MarathonReviewPanel/);
  assert.match(card, /useMarathonProgress/);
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
