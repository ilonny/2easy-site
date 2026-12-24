import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const readSrc = (relativePath: string) =>
  readFileSync(new URL(`../${relativePath}`, import.meta.url), "utf8");

const providerSource = readSrc("src/i18n/I18nProvider.tsx");
const configSource = readSrc("src/i18n/config.ts");
const remoteSource = readSrc("src/i18n/remote.ts");
const languageSwitcherSource = readSrc(
  "src/components/LanguageSwitcher/index.tsx",
);

test("I18nProvider renders page children immediately from bundled dictionaries", () => {
  assert.match(providerSource, /<I18nextProvider i18n=\{i18n\}>/);
  assert.match(providerSource, /\{children\}/);
  assert.doesNotMatch(providerSource, /ready \? children/);
  assert.doesNotMatch(providerSource, /I18nLoadingSkeleton/);
  assert.doesNotMatch(providerSource, /useState/);
  assert.doesNotMatch(providerSource, /from "@nextui-org\/react"/);
});

test("first paint does not wait for /translations or a 3.5s skeleton gate", () => {
  assert.doesNotMatch(providerSource, /REMOTE_TRANSLATIONS_WAIT_MS/);
  assert.doesNotMatch(providerSource, /3500/);
  assert.doesNotMatch(providerSource, /Promise\.race/);
  assert.doesNotMatch(providerSource, /Skeleton/);
  assert.doesNotMatch(providerSource, /setReady/);
});

test("remote translations still load in the background after first paint", () => {
  assert.match(providerSource, /loadRemoteTranslationsIntoI18n/);
  assert.match(providerSource, /useEffect/);
  assert.match(providerSource, /detectAndSetLanguage\(\)/);
});

test("bundled ru and en dictionaries ship in the i18n config", () => {
  assert.match(configSource, /from "\.\/locales\/ru\.json"/);
  assert.match(configSource, /from "\.\/locales\/en\.json"/);
  assert.match(configSource, /ru: \{ translation: ru \}/);
  assert.match(configSource, /en: \{ translation: en \}/);
});

test("remote translations merge over bundled dictionaries with backend winning", () => {
  assert.match(remoteSource, /function deepMerge/);
  assert.match(remoteSource, /deepMerge\(localRu, remoteRu\)/);
  assert.match(remoteSource, /deepMerge\(localEn, remoteEn\)/);
  assert.match(remoteSource, /apiGetTranslations/);
  assert.match(remoteSource, /addResourceBundle\("ru", "translation", mergedRu/);
  assert.match(remoteSource, /addResourceBundle\("en", "translation", mergedEn/);
  assert.match(remoteSource, /i18n\.emit\("languageChanged", i18n\.language\)/);
});

test("language switching still uses stored i18nextLng and changeLanguage", () => {
  assert.match(providerSource, /i18nextLng/);
  assert.match(providerSource, /i18n\.changeLanguage\(resolved\)/);
  assert.match(languageSwitcherSource, /i18n\.changeLanguage/);
  assert.match(languageSwitcherSource, /i18nextLng/);
});
