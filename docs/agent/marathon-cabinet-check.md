# marathon cabinet check

- date: 2026-12-21
- kind: manual
- site: `http://localhost:3001` against prod public marathon API
- payment: not submitted
- credentials: not stored

## How the cabinet was opened

Join, invite, and forgot-password all email a generated password. Teacher password reveal refuses marathon-origin students. The live cabinet was opened in the browser with a participant session mock. Public marathon metadata for `QA prod check 2026-12-21` came from prod. Lessons, stats, leaderboard, lesson player, submit, lock reasons, inactive/allowlist/seats overlays, and join error paths were mocked in the same tab.

## Commands / checks run

Browser walk on `/m/6872cda83b1696fb73e113c6866c084a`:

- guest join page, cover placeholder, open-link hint, marathon header
- wrong password, allowlist rejection, unknown recovery email, password-sent step
- mock login into cabinet
- covers, progress, sequential lock, stats, leaderboard, logout
- open lesson, exercise player, submit error toast, submit success, already-submitted note
- direct URL to a locked lesson
- all lock-reason labels
- profile menu stays on the marathon cabinet
- leaving `/m` bounces back while the marathon session is active
- guest lesson URL redirects to join
- inactive, allowlist hint, seats-full
- guest `/lesson_plans` after logout
- follow-up after cabinet notes: post-submit status, seats-full login path, inactive cover, richer locked lesson, rejected/completed player states

## Results

- pass

Checked and working:

- Cabinet opens after login and shows cover placeholder, lesson rows, progress, stats, leaderboard, logout.
- Sequential lock copy is `Сначала пройдите предыдущий урок`. After submit, the first lesson is `Отправлен` and the next lesson opens.
- Other lock reasons render the dedicated copy: delayed start, interval, weekday, closed, override closed, inactive, no access.
- Direct locked URL shows cover placeholder, marathon title, lesson title, lock reason, and `К списку уроков`.
- Submit error: `Не удалось отправить урок`. Success with teacher review: `Урок отправлен на проверку`. After success the primary `Отправить урок` is replaced by `Урок уже отправлен` and secondary `Отправить снова`.
- Rejected lesson row is `Отклонено`. Player shows `Работа отклонена. Можно отправить снова` and primary submit.
- Completed lesson shows `Урок пройден` and hides submit.
- Header menu shows participant name/email and logout, without CRM student cabinet.
- Guest header stays `Вход в марафон`. Inactive: cover placeholder plus `Марафон сейчас неактивен`. Allowlist hint and `Эта почта не в списке участников марафона`. Recovery: `Этот email ещё не участвует в марафоне`. Seats full: `Набор закрыт: свободных мест нет`, hint that existing participants can sign in, no new-join form, login still available.
- Guest catalog remains available after logout.

## Failures / gaps

- Real emailed password join against prod was not used; cabinet APIs after login were mocked.
- Teacher review of a real submitted lesson was not opened in this pass.
- Live prod public lessons still omit `rejected` until the backend field is deployed.
- Prod site deploy for `/marathons` and `/m/{hash}` is still pending.

## Recommendation

- proceed; cabinet UX notes from the first live mock walk are closed
