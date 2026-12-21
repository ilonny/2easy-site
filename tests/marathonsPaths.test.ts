import assert from "node:assert/strict";
import test from "node:test";
import {
  isMarathonPublicPath,
  isMarathonSessionProfile,
  marathonHashFromPathname,
  marathonHashFromProfile,
  marathonLessonPath,
  marathonReviewLessonPath,
  marathonReviewTabPath,
  publicMarathonUrl,
  unauthorizedRedirectPath,
} from "../src/app/marathons/lib/paths.ts";
import { marathonApi } from "../src/app/marathons/lib/apiPaths.ts";

test("public marathon paths stay under /m", () => {
  assert.equal(isMarathonPublicPath("/m/abc"), true);
  assert.equal(isMarathonPublicPath("/m/abc/lessons/12"), true);
  assert.equal(isMarathonPublicPath("/marathons"), false);
  assert.equal(isMarathonPublicPath("/login"), false);
  assert.equal(marathonHashFromPathname("/m/flow-1/lessons/9"), "flow-1");
  assert.equal(marathonLessonPath("flow-1", 9), "/m/flow-1/lessons/9");
  assert.equal(publicMarathonUrl("flow-1", "https://2easyeng.com"), "https://2easyeng.com/m/flow-1");
});

test("401 on marathon pages returns to marathon login, not /login", () => {
  assert.equal(unauthorizedRedirectPath("/login"), null);
  assert.equal(unauthorizedRedirectPath("/m/flow-1"), null);
  assert.equal(unauthorizedRedirectPath("/m/flow-1/lessons/3"), "/m/flow-1");
  assert.equal(unauthorizedRedirectPath("/profile"), "/login");
  assert.equal(unauthorizedRedirectPath("/lesson_plans"), "/login");
});

test("marathon session is profile hash or origin, not leftover storage", () => {
  assert.equal(isMarathonSessionProfile({ isStudent: true, studentId: 9 }), false);
  assert.equal(marathonHashFromProfile({ isStudent: true, studentId: 9 }), "");
  assert.equal(isMarathonSessionProfile({ marathonHash: "flow-1" }), true);
  assert.equal(marathonHashFromProfile({ marathonHash: "flow-1" }), "flow-1");
  assert.equal(isMarathonSessionProfile({ origin: "marathon" }), true);
  assert.equal(isMarathonSessionProfile({ origin: "crm" }), false);
});

test("teacher review lesson path and return tab stay on the marathon card", () => {
  assert.equal(marathonReviewTabPath(6), "/marathons/6?tab=review");
  assert.equal(marathonReviewLessonPath(6, 1, 2), "/marathons/6/review/1/2");
});

test("teacher open/close and review routes match live API", () => {
  assert.equal(marathonApi.lessonOpen(4, 11), "/marathon/4/lessons/11/open");
  assert.equal(marathonApi.lessonClose(4, 11), "/marathon/4/lessons/11/close");
  assert.equal(marathonApi.progress(4), "/marathon/4/progress");
  assert.equal(
    marathonApi.participantAnswers(4, 8, 11),
    "/marathon/4/participants/8/lessons/11/answers",
  );
  assert.equal(
    marathonApi.participantReview(4, 8, 11),
    "/marathon/4/participants/8/lessons/11/review",
  );
});

test("marathon dictionary API paths stay under public hash", () => {
  assert.equal(
    marathonApi.dictionary("flow-1"),
    "/marathon/public/flow-1/dictionary",
  );
  assert.equal(
    marathonApi.dictionaryLearned("flow-1"),
    "/marathon/public/flow-1/dictionary/learned",
  );
  assert.equal(
    marathonApi.dictionary("a/b"),
    "/marathon/public/a%2Fb/dictionary",
  );
  assert.doesNotMatch(marathonApi.dictionary("flow-1"), /\/dictionary\/\d/);
});
