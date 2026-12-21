# marathons plan

**Status:** approved by user 2026-12-21

## Goal

Сайт 2easy получает марафоны: учитель создаёт поток и делится ссылкой `/m/{hash}`; участник входит по email + паролю без CRM-карточки и без прикрепления курса. Личные тарифы становятся сеткой **S / M / L** с двумя пулами мест. Текущая платная подписка читается как **S**. Гостевой просмотр каталога и поиска остаётся доступен.

## Cross-repo

Контракт API фиксируется **сначала на backend**. Этот план ссылается на:

`/Users/hq-x7qgmyk0j6/projects/2easy-backend/docs/agent/marathons-plan.md`

(файл может появиться параллельно; пути и поля брать оттуда, когда он есть).

Порядок:

1. Backend marathon API + join/login/forgot + unlock (backend ws1).
2. Backend billing: `plan_size`, `POST /payment/create` с `size`/`period`/`kind`, `GET /subscribe` additive fields, `PLAN_UPGRADE_REQUIRED`, школьные марафон-аддоны (backend ws3).
3. Site **ws2** и **ws3** после соответствующего контракта; между собой параллельно, пути не пересекаются.
4. Mobile — follow-up, в этот site-план не входит.

Публичный URL: `https://2easyeng.com/m/{hash}` (и `.ru` / локальный хост тем же путём). Префикс API: `/api/marathon/…`.

## Scope

Только **2easy-site**. Существующие поверхности, которые план опирается на них как на реальные точки входа:

| Surface | Path today |
|---------|------------|
| Guest catalog | `/lesson_plans`, `/speaking_games`, `/cards`, `/grammar` — без login |
| Teacher cabinet | `/profile`, `/lesson_plans`; nav [`HeaderMenuList`](src/components/HeaderMenuList/index.tsx) только у залогиненного учителя |
| Student login | `/login?role=student` → [`LoginForm`](src/app/login/components/LoginForm/index.tsx); forgot `POST /student-forgot-password` |
| Lesson player | [`/lessons/[id]`](src/app/lessons/[id]/page.tsx) вызывает [`withLogin()`](src/auth/hooks/withLogin.ts) |
| Guest-like player pattern | [`/shared/[id]`](src/app/shared/[id]/page.tsx) — `ExList` без teacher gate |
| Student bounce | [`BodyContainer`](src/app/BodyContainer.tsx) шлёт `isStudent` на `/student-account/{id}`, если путь не в allowlist |
| 401 | [`checkResponse`](src/api/index.tsx) при 401 ставит `pathname = "/login"` |
| Personal tariffs | [`tariffs.ts`](src/subscribe/components/SubscribeTariffs/tariffs.ts) 990 / 2490 / 8890; [`MainTariffs`](src/components/MainTariffs/index.tsx) на `/` и `/subscription`; [`SubscribeTariffs`](src/subscribe/components/SubscribeTariffs/index.tsx) на paywall [`LessonCard`](src/app/lessons/components/LessonCard/index.tsx) и `/about_us_1231312` |
| Payment | [`PaymentForm`](src/payment/components/PaymentForm/index.tsx) + [`usePayment`](src/payment/hooks/usePayment.ts) шлёт только `type` |
| Create student | [`CreateStudentModalForm`](src/app/student/components/CreateStudentModalForm/index.tsx) → `POST /student/create`; unarchive [`useStudentList`](src/app/student/hooks/useStudentList.ts) → `POST /student/archive` |
| School billing | [`/subscription`](src/app/subscription/page.tsx) tab school + [`TariffsPanel`](src/app/school/components/TariffsPanel.tsx); live 90 ₽ без изменений |

### Locked UX — teacher (ws2)

- Раздел **Марафоны** (`/marathons`), пункт у залогиненного учителя (меню профиля / teacher nav). Гостю и обычному CRM-ученику раздел не открывать.
- Create: обложка (`ImageUpload` / upload как у урока), название, язык/направление, затем настройки **Прохождение / Доступ / Дополнительно**.
- Прохождение как ProgressMe: open / closed / sequential / interval 1–7 / weekday; delayed start; teacher review; sequential unlock on submit or approve; stats/leaderboard; смена режима сбрасывает unlock, ответы сохраняются (backend).
- Доступ: `open_link` или `email_allowlist`. Trial: без `open_link`.
- Карточка марафона: уроки (из своих / создать новый — reuse существующих lesson flows через import, без правки чужих lesson-файлов кроме необходимости показать picker внутри `src/app/marathons/**`), участники, activate/deactivate, allowlist, copy link.
- Уроки в марафоне — существующие `lesson` / `ex`. Учитель **не** создаёт CRM-ученика и **не** делает `course_relation`.

### Locked UX — participant (ws2)

- Публичный `/m/[hash]`: email → «пароль отправлен» → форма email+пароль; «Забыли пароль».
- Сообщения: почта не в списке; набор закрыт / seats full; марафон неактивен; доступ отключён учителем.
- После login: кабинет марафона + плеер урока **без** teacher `withLogin` gate. Не редиректить shadow-участника в CRM `/student-account`.
- Повторный вход тем же email восстанавливает прогресс.
- Login только в контуре `/m/{hash}`. Обычный student login и `lesson_share` не менять (кроме allowlist путей для marathon session).

### Locked UX / billing (ws3)

Личная сетка **S/M/L × месяц / 3 месяца / год**:

| Size | Live | Marathon seats | Month | 3 months | Year |
|------|------|----------------|-------|----------|------|
| S | 30 | 60 | 990 | 2490 | 8890 |
| M | 60 | 120 | 1690 | 4290 | 15190 |
| L | 150 | 300 | 3490 | 8790 | 31290 |

- Карточка: цена, live cap, marathon seats.
- Текущий размер, `N / limit` живых и марафонных, кнопка **Upgrade**.
- `CreateStudentModalForm` (и unarchive) при 403 `PLAN_UPGRADE_REQUIRED`: модалка с апгрейдом, не общий toast. Если `N > 150` — нужен школьный тариф.
- Школьная вкладка `/subscription`: марафонный пул (250 в платном тарифе) и аддоны **+100 / +690**, **+200 / +990**, **+500 / +1990** ₽/мес. Live school S/M/L/XL и 90 ₽ без изменений.
- `PaymentForm` шлёт `size`, `period`, `kind` (`subscribe` \| `plan_upgrade`). Старые клиенты без `size` по-прежнему покупают S на backend; новый сайт всегда шлёт `size`.
- Экран апгрейда до списания: `unusedDays`, формула, surcharge.
  - Тот же период: `round((newPrice − currentPrice) × unusedDays / periodDays)`; `dateEnd` тот же. Пример: S month, 15 days → M = 350.
  - Смена периода: `newPrice − currentPrice × unusedDays / periodDays`; `dateEnd` = now + new period. Пример: S month 15 days → M year = 14695.
- Промокоды / рулетка / рефералка: без `size` — скидка от S; с выбранным M/L — от цены этого размера. [`PrizeApplyModal`](src/app/get-your-prize/components/PrizeApplyModal.tsx) продолжает открывать `PaymentForm`; передать `size=s`, если size не выбран.
- Trial: 5 live + 10 marathon (цифры с `GET /subscribe`).
- FAQ landing сейчас пишет «безлимит учеников» — обновить под новые лимиты.

Цены и лимиты на сайте — отображение контракта; источник истины — backend `GET /subscribe` и заказ платежа.

## Out of scope

- Mobile client
- Backend schema, webhooks, emails (делает backend-план)
- Оплата марафона самими учениками
- Шеринг марафона между учителями
- Ломать гостевой каталог / поиск / фильтры уровня
- Менять школьные live-тарифы 90 ₽
- Переписывать `/lessons/[id]` в универсальный marathon player (отдельные маршруты `/m/[hash]/…`)

## Risks

- Shadow login возвращает `isStudent` / `studentId`. [`BodyContainer`](src/app/BodyContainer.tsx) сейчас уводит такого пользователя на `/student-account/{id}`. Нужен allowlist `/m`.
- [`checkResponse`](src/api/index.tsx) на 401 ведёт на `/login` (teacher/student tabs). Публичный `/m/[hash]` должен остаться на своей форме входа.
- [`withLogin`](src/auth/hooks/withLogin.ts) на `/lessons/[id]` отправит гостя на `/login`. Плеер марафона — отдельные страницы под `/m/[hash]`, reuse `ExList`.
- [`PaymentForm`](src/payment/components/PaymentForm/index.tsx) сейчас берёт цену только из периода. После сетки S/M/L цена = size × period; recurrent CloudPayments amount тоже.
- Параллельный ws2/ws3: `src/app/subscription/page.tsx` и тарифные файлы принадлежат **ws3**. ws2 на `/subscription` не заходит (отдельный stub не нужен).
- `src/i18n/locales/*.json` — общие. Владеет **ws3**. ws2 пишет новые строки через `T` + `defaultText`.
- `package.json` script `test` перечисляет файлы явно. Владеет **ws3**; в логе ws2 указать новые test-файлы, ws3 добавляет их в `npm test`.
- Create student school path (`/school/{id}/students`) — школьный live cap, не личный S/M/L. Не смешивать с `PLAN_UPGRADE_REQUIRED` личного пула.

## API the site consumes

Имена полей — как в backend-плане. Минимум для сайта:

**Teacher marathon:** create/update/list; lessons order; settings; allowlist CRUD; copy public hash; participants + activate/deactivate.

**Public:** `GET /api/marathon/public/:hash` (title, cover, access_mode, seats available; без контента уроков); `POST …/join`; `POST …/login`; `POST …/forgot-password`; `GET …/lessons` с lock flags; open lesson / answers под participant token.

**Billing:** `GET /subscribe` additive `plan_size`, `liveCount`, `liveLimit`, `marathonCount`, `marathonLimit`, `upgradeTo`. `POST /payment/create` с `size`, `period` (или текущий `type`), `kind`. Upgrade quote: unusedDays + formula inputs + surcharge (точный path — backend-план). Student create/unarchive: 403 + `PLAN_UPGRADE_REQUIRED` + N / limit / recommended size. School subscription payload: marathon pool + addon offers.

## Workstreams

Сайт: **ws2** и **ws3**. Backend **ws1** живёт в backend-репозитории.

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws2 | Teacher Marathons UI + public `/m/[hash]` join/login/cabinet/player | `src/app/marathons/**`, `src/app/m/**`, `src/components/HeaderMenuList/index.tsx`, `src/profile/components/HeaderProfile/index.tsx`, `src/app/BodyContainer.tsx`, `src/api/index.tsx`, `src/components/Footer/index.tsx`, `tests/marathons*.test.ts`, `docs/agent/marathons-log-ws2.md` | Backend marathon API (`docs/agent/marathons-plan.md` backend) | Учитель создаёт марафон, копирует ссылку, ведёт allowlist и activate/deactivate. Участник на `/m/[hash]` проходит email → пароль → кабинет → урок без teacher login. Сообщения not-in-list / seats full / inactive. Guest catalog открывается. |
| ws3 | S/M/L grid, PaymentForm size/period/kind, upgrade quote, CreateStudent upgrade modal, `/subscription` N/limit + school marathon addons | `src/subscribe/components/SubscribeTariffs/**`, `src/subscribe/types/**`, `src/subscribe/context/**`, `src/components/MainTariffs/**`, `src/components/MainFaq/**`, `src/payment/**`, `src/app/subscription/**`, `src/app/school/components/TariffsPanel.tsx`, `src/app/student/components/CreateStudentModalForm/**`, `src/app/student/components/StudentList/**`, `src/app/student/hooks/useStudentList.ts`, `src/app/get-your-prize/components/PrizeApplyModal.tsx`, `src/i18n/locales/ru.json`, `src/i18n/locales/en.json`, `package.json`, `tests/tariffs*.test.ts`, `tests/createStudentUpgrade*.test.ts`, `tests/createStudentModalClassNames.test.ts`, `docs/agent/marathons-log-ws3.md` | Backend billing API | Главная и `/subscription` показывают S/M/L с ценой и двумя пулами. PaymentForm шлёт size/period/kind. Апгрейд показывает unusedDays, формулу, surcharge. Create/unarchive показывает PLAN_UPGRADE_REQUIRED. Школьная вкладка: пул 250 и аддоны. Guest catalog открывается. |

Не пересекать:

- ws2 **не** трогает tariff grid, `PaymentForm`, `CreateStudentModalForm`, `/subscription`, locales, `package.json`.
- ws3 **не** трогает `/marathons`, `/m/**`, HeaderMenuList, BodyContainer, `src/api/index.tsx`.
- `/lessons/[id]`, `/shared/[id]`, `/login`, guest `/lesson_plans` — без смены поведения; marathon player живёт в `src/app/m/**`.

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`):

- [ ] Учитель открывает раздел «Марафоны», создаёт марафон с обложкой, названием, языком/направлением и настройками Прохождение / Доступ / Дополнительно
- [ ] На карточке марафона есть уроки, участники, activate/deactivate, allowlist и копирование ссылки `/m/{hash}`
- [ ] `open_link`: любой email на `/m/[hash]` получает «пароль отправлен», входит email+паролем; «Забыли пароль» высылает пароль снова
- [ ] `email_allowlist`: чужая почта видит сообщение «не в списке»; почта из списка получает пароль
- [ ] Полный марафонный пул: сообщение что набор закрыт / seats full
- [ ] Неактивный марафон и деактивированный участник: отдельные сообщения, вход закрыт
- [ ] Участник после входа видит кабинет марафона и открывает доступный урок в плеере без teacher login gate
- [ ] Заблокированный урок показывает lock; после unlock урок открывается; повторный вход тем же email сохраняет прогресс
- [ ] Главная `/` и `/subscription`: сетка S/M/L × месяц/3месяца/год с ценами S 990/2490/8890, M 1690/4290/15190, L 3490/8790/31290; на карточке цена, live cap, marathon seats
- [ ] У оплаченного учителя на `/subscription` видны текущий размер, live `N/limit`, marathon `N/limit` и Upgrade
- [ ] Upgrade checkout показывает unusedDays, формулу и surcharge до списания (пример S month 15 дней → M = 350 ₽ при том же периоде)
- [ ] `PaymentForm` / `POST /payment/create` уходит с `size`, `period`, `kind`; покупка без size на backend по-прежнему даёт S (старый клиент)
- [ ] Create student при полном live-пуле: модалка `PLAN_UPGRADE_REQUIRED` и CTA апгрейда; при N > 150 — школьный тариф. Unarchive — то же сообщение
- [ ] Школьная вкладка `/subscription`: марафонный пул 250 и аддоны +100/+690, +200/+990, +500/+1990; live school оплата 90 ₽ как раньше
- [ ] Non-regressions: гость открывает Lesson plans / поиск / фильтры уровня без логина; обычный student login и `/student-account` работают; учительский `/lessons/[id]` и `/shared/[id]` работают; промокод/рулетка по-прежнему открывают оплату

## Next

План утверждён пользователем 2026-12-21. Не ждать повторного approve.

- `/implement ws2` и `/implement ws3` параллельно после соответствующего backend-контракта (пути не пересекаются)
- `/feature-review`
- `/test-automated` + `/test-manual`
- Stop on blockers
- `/accept`
