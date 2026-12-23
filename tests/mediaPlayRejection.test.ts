import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSrc = (relativePath: string) =>
  readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

const videoPlayerSource = readSrc("src/components/VideoPlayer/index.tsx");
const mainPageInfoBlockSource = readSrc(
  "src/components/MainPageInfoBlock/index.tsx",
);

const togglePlayBlock = (() => {
  const start = videoPlayerSource.indexOf("const togglePlay");
  const end = videoPlayerSource.indexOf("const seekFromClientX");
  assert.ok(start >= 0 && end > start, "togglePlay block must be present");
  return videoPlayerSource.slice(start, end);
})();

test("VideoPlayer.togglePlay chains play() with catch and keeps paused UI", () => {
  assert.match(togglePlayBlock, /v\.play\(\)\s*\.catch\s*\(/);
  assert.doesNotMatch(togglePlayBlock, /void v\.play\(\);/);
  assert.match(togglePlayBlock, /setPlaying\(false\)/);
  assert.match(togglePlayBlock, /setShowControls\(true\)/);
  assert.doesNotMatch(togglePlayBlock, /\.catch\s*\(\s*\([^)]*\)\s*=>\s*\{[^}]*throw /);
  assert.doesNotMatch(togglePlayBlock, /\.catch\s*\([^)]*=>\s*throw /);
});

test("MainPageInfoBlock chains play() with catch and leaves the video paused", () => {
  assert.match(mainPageInfoBlockSource, /\.play\(\)\s*\?\.catch\s*\(/);
  assert.doesNotMatch(
    mainPageInfoBlockSource,
    /entry\?\.target\?\.play\(\);/,
  );
  assert.match(mainPageInfoBlockSource, /media\.pause\(\)/);
  assert.doesNotMatch(
    mainPageInfoBlockSource,
    /\.catch\s*\(\s*\([^)]*\)\s*=>\s*\{[^}]*throw /,
  );
});

test("play() catch does not hide video error events", () => {
  assert.doesNotMatch(videoPlayerSource, /onError\s*=/);
  assert.doesNotMatch(mainPageInfoBlockSource, /onError\s*=/);
  assert.match(videoPlayerSource, /onPlay=\{\(\) => \{/);
  assert.match(videoPlayerSource, /onPause=\{\(\) => \{/);
});
