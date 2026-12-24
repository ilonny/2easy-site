# site-first-load log — ws2

- workstream: ws2
- plan: `docs/agent/site-first-load-plan.md`
- status: done

## Done

- `I18nProvider` now renders page children immediately inside `I18nextProvider`. Bundled `ru` / `en` dictionaries from `src/i18n/config.ts` are already on the i18n instance, so first paint does not wait for `/translations`.
- Removed the full-page `I18nLoadingSkeleton`, `ready` gate, and `REMOTE_TRANSLATIONS_WAIT_MS` (3.5 s) race. High-latency / VPN `/translations` no longer holds the UI.
- Remote translations still load in a mount `useEffect` via `loadRemoteTranslationsIntoI18n()`. When the API responds, `src/i18n/remote.ts` still `deepMerge`s local then remote (backend wins) and emits `languageChanged`.
- Language detection (`i18nextLng`, default `ru`), `LangAttribute`, and `LanguageSwitcher` `changeLanguage` are unchanged.
- Added `tests/siteFirstLoadI18n.test.ts` (node test + source assertions). Direct run: 6/6 pass.

## Files changed

- `src/i18n/I18nProvider.tsx`
- `tests/siteFirstLoadI18n.test.ts`
- `docs/agent/site-first-load-log-ws2.md`

## Not done / blocked

- Integration: `package.json` `scripts.test` lists test files explicitly and does not include `tests/siteFirstLoadI18n.test.ts`. ws2 owned paths do not include `package.json`, so `npm test` will skip this file until the orchestrator (or another stream) adds it. Direct command that passed: `node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON --experimental-strip-types --test tests/siteFirstLoadI18n.test.ts`.
- Did not edit `src/app/layout.tsx`, locale JSON, `src/i18n/remote.ts`, `src/i18n/config.ts`, or backend APIs.

## Notes for review / test

- First paint uses bundled dictionaries; remote overrides still apply after the background fetch. If `/translations` fails, bundled copy stays.
- Guest browse is unchanged: `I18nProvider` still wraps the same layout children and does not gate on auth.
- Manual check: cold open of `/` should show landing content without the i18n skeleton, including with a slow `/translations` response; after the API returns, any backend string overrides should appear.
- `npm test` currently omits this new file until `package.json` is updated.
