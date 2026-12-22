# frontend-error-log test notes

- kind: manual
- workstream: (optional)
- plan: `docs/agent/frontend-error-log-plan.md`

## Commands / checks run

```
browser: http://localhost:3001 against prod API (NEXT_PUBLIC_BASE_URL)
GET /lesson_plans, GET /login
guest: clear localStorage token/profile, reload catalog, open Уроки 2EASY, search
DevTools: Promise.reject(...) and setTimeout throw on /lesson_plans
Network spy: POST https://api.2easyeng.com/api/client-errors
repeat identical rejection within 5s (dedupe)
logged-in: restore token, reject once, inspect Authorization presence
guest catalog + /login after ingest failures
source/HEAD copy check for error.tsx, global-error.tsx, ErrorBoundary
```

Repo: `/Users/hq-x7qgmyk0j6/projects/2easy-site`  
Date: 2026-12-22  
Review: `docs/agent/frontend-error-log-review.md` (`ready_for_test`, blockers none)  
Automated: `docs/agent/frontend-error-log-test-automated.md` (`pass`)  
No product code changed. No crash route committed. `.env` untouched.

## Results

- pass

### Guest catalog and login

- `/lesson_plans` as guest loaded. Header showed «Войти» / «Попробовать бесплатно». Public tab «Уроки 2EASY» listed catalog cards (A VERY NYC WINTER, GLOW UP IN 2027, FAMILY DINNER, …) with level filters and search.
- Search `FAMILY DINNER` and later `GLOW UP` filtered to the matching lesson.
- `/login` loaded («Вход», «Я учитель» / «Я ученик»). Teacher form opened with E-mail, Пароль, «Войти».
- After ingest failures, guest `/lesson_plans` still opened the public catalog without login, and `/login` still loaded.

### Client error POST (no committed throw)

Triggered from DevTools on guest `/lesson_plans` without editing source:

| trigger | source | guest Authorization | keepalive | url | prod status |
|---------|--------|---------------------|-----------|-----|-------------|
| `Promise.reject(new Error("qa-manual-frontend-error-log-rejection"))` | `unhandledrejection` | omitted | true | `http://localhost:3001/lesson_plans` | 401 |
| `setTimeout(() => { throw new Error("qa-manual-frontend-error-log-window") })` | `window-error` | omitted | true | `http://localhost:3001/lesson_plans` | 401 |
| identical `qa-manual-frontend-error-log-dedupe` rejection twice within 5s | `unhandledrejection` | omitted | true | same | 401, **one** POST |
| logged-in `qa-manual-frontend-error-log-logged-in` | `unhandledrejection` | `Bearer` present | true | same | 404 |

POST bodies included `message`, `stack`, `name`, `source`, and `url`. Target was `{prod}/api/client-errors` via the live site helper, not a hardcoded second host.

Guest prod response was **401** (`Ошибка авторизации, пожалуйста, авторизуйтесь заново`). Logged-in prod response was **404**. Both mean ingest is not publicly available on the API host yet (route missing / catch-all Bearer). Treated as expected until backend deploy, same as a 404, because the reporter swallowed them.

### Swallow failed ingest

- After guest 401 and logged-in 404: page stayed on `/lesson_plans`, catalog remained visible, no redirect to `/login`, no auth toast, no blank screen, no second crash from the ingest request.
- Next.js **dev** overlay (`Hide Errors` / error badge) appeared for the intentional throw/rejection. That is the local `next dev` overlay, not a reporter failure. Catalog stayed usable after dismissing it.
- Identical crash within 5s did not flood a second POST.

### Error UI copy

- Window `error` / `unhandledrejection` do not mount `error.tsx`, `global-error.tsx`, or `ErrorBoundary` fallback, so those screens were not reached in the browser without a crash route.
- Visible copy in source matches HEAD: «Что-то пошло не так», «Попробовать снова», and the existing explanatory paragraphs / «Обновить страницу» on `ErrorBoundary`. Diff vs HEAD is wiring only (`useEffect` / `componentDidCatch` report calls).

## Failures / gaps

- None that fail this manual pass.
- Live `error.tsx` / `global-error.tsx` / `ErrorBoundary` fallback was not shown in the browser (no committed crash route; DevTools window errors do not trip those boundaries). Copy checked in source vs HEAD.
- Prod ingest is not live: guest 401, logged-in 404. Not a site bug while swallowed. A real `error_logs` row was not expected.
- `app-error` / `global-error` / `error-boundary` sources were not observed live; window sources were.

## Recommendation

- proceed to `/accept`
