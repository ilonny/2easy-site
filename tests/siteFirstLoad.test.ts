import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSrc = (relativePath: string) =>
  readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

const headerSource = readSrc("src/components/Header/index.tsx");
const headerProfileSource = readSrc("src/components/HeaderProfile/index.tsx");
const openCreateLessonSource = readSrc(
  "src/components/HeaderProfile/useOpenCreateLesson.ts",
);
const sidebarSource = readSrc("src/components/SIdeBar/index.tsx");
const layoutSource = readSrc("src/app/layout.tsx");
const lazyChatSource = readSrc(
  "src/components/SupportChat/LazySupportChatWidget.tsx",
);
const lazyVideoSource = readSrc(
  "src/components/VideoCall/LazyGlobalVideoCallShell.tsx",
);
const videoShellSource = readSrc(
  "src/components/VideoCall/GlobalVideoCallShell.tsx",
);
const jitsiSource = readSrc("src/components/VideoCall/jitsiSession.ts");

test("guest header keeps Login / Try free and does not statically import HeaderProfile", () => {
  assert.match(headerSource, /header\.login/);
  assert.match(headerSource, /header\.tryFree/);
  assert.match(headerSource, /next\/dynamic/);
  assert.match(
    headerSource,
    /import\("\.\.\/HeaderProfile"\)\.then\(\(mod\) => mod\.HeaderProfile\)/,
  );
  assert.doesNotMatch(
    headerSource,
    /import \{ HeaderProfile \} from "\.\.\/HeaderProfile"/,
  );
});

test("sidebar create-lesson hook is extracted from the HeaderProfile editor graph", () => {
  assert.match(
    sidebarSource,
    /from "\.\.\/HeaderProfile\/useOpenCreateLesson"/,
  );
  assert.doesNotMatch(sidebarSource, /from "\.\.\/HeaderProfile"/);
  assert.doesNotMatch(openCreateLessonSource, /CreateLessonModalForm/);
  assert.doesNotMatch(openCreateLessonSource, /CreateLessonWithAiModal/);
  assert.doesNotMatch(openCreateLessonSource, /AiLessonConstructorPreview/);
  assert.doesNotMatch(openCreateLessonSource, /ExList/);
});

test("HeaderProfile lazy-loads create-lesson UI instead of the editor graph", () => {
  assert.match(headerProfileSource, /next\/dynamic/);
  assert.match(
    headerProfileSource,
    /import\("@\/app\/lessons\/components\/CreateLessonModalForm"\)/,
  );
  assert.doesNotMatch(
    headerProfileSource,
    /import \{ CreateLessonModalForm \} from/,
  );
  assert.match(headerProfileSource, /lessons\.createLesson/);
  assert.match(headerProfileSource, /openCreateLesson/);
});

test("root layout lazy-loads chat and video shell and skips the components barrel", () => {
  assert.match(layoutSource, /from "@\/components\/Header"/);
  assert.doesNotMatch(layoutSource, /from "@\/components"/);
  assert.match(
    layoutSource,
    /from "@\/components\/SupportChat\/LazySupportChatWidget"/,
  );
  assert.match(
    layoutSource,
    /from "@\/components\/VideoCall\/LazyGlobalVideoCallShell"/,
  );
  assert.match(
    layoutSource,
    /from "@\/components\/VideoCall\/VideoCallContext"/,
  );
  assert.doesNotMatch(
    layoutSource,
    /import \{ SupportChatWidget \} from "@\/components\/SupportChat"/,
  );
  assert.doesNotMatch(layoutSource, /GlobalVideoCallShell,/);
  assert.match(layoutSource, /<LazySupportChatWidget \/>/);
  assert.match(layoutSource, /<LazyGlobalVideoCallShell \/>/);
  assert.match(layoutSource, /<VideoCallProvider>/);
});

test("chat and video loaders defer the heavy widgets until they are needed", () => {
  assert.match(lazyChatSource, /next\/dynamic/);
  assert.match(lazyChatSource, /import\("\.\/SupportChatWidget"\)/);
  assert.match(lazyChatSource, /if \(!isAuthorized\) return null/);
  assert.match(lazyVideoSource, /next\/dynamic/);
  assert.match(lazyVideoSource, /import\("\.\/GlobalVideoCallShell"\)/);
  assert.match(lazyVideoSource, /if \(!isOpen\) return null/);
  assert.match(videoShellSource, /parkJitsiHost/);
  assert.match(jitsiSource, /2easy-jitsi-persistent-host/);
});

test("document head does not preload Yandex or Mail.ru pixels", () => {
  assert.doesNotMatch(layoutSource, /^\s*<img/m);
  assert.match(layoutSource, /dangerouslySetInnerHTML/);
  assert.match(layoutSource, /mc\.yandex\.ru\/watch\/103955671/);
  assert.match(layoutSource, /top-fwz1\.mail\.ru\/counter\?id=3710431/);
  assert.match(layoutSource, /mc\.yandex\.ru\/metrika\/tag\.js/);
  assert.match(layoutSource, /strategy="lazyOnload"/);
  assert.doesNotMatch(layoutSource, /<link[^>]*rel="preload"/);
});

test("root layout still forces dynamic HTML documents", () => {
  assert.match(layoutSource, /export const dynamic = "force-dynamic"/);
  assert.match(layoutSource, /export const revalidate = 0/);
});
