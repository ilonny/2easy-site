# marathon-ux-fixes test notes

- kind: manual
- workstream: ws1
- plan: focused UX closeout requested without a new pipeline plan

## Commands / checks run

```
npm test
browser: http://localhost:3001 against prod API
```

## Results

- pass

### Teacher

- List: seats `3 / 30` live and `0 / 60` marathon; card shows access mode, active state, participant count.
- Open-link card hides «Список email». Allowlist card shows it.
- Sequential mode hides Open/Close. Leftover «Открыт учителем» reset to «По режиму прохождения».
- Closed mode shows Open/Close and the closed-mode hint. QA marathon restored to sequential.
- Settings: cover upload, save toast «Настройки сохранены».
- Empty title toast «Укажите название марафона».
- Create «QA UX redirect» landed on `/marathons/5`.
- Delete confirm removed the temporary marathon and returned to the list.
- Tariffs: trial 5/10, S 30/60, M 60/120, L 150/300. No payment submitted.

### Guest / participant join

- `/m/{hash}` header is «Вход в марафон»; CRM «Я ученик» / «Войти» hidden.
- Open-link hint and allowlist hint both shown.
- Unlisted allowlist email: «Эта почта не в списке участников марафона».
- Wrong password: «Неверный email или пароль».
- Unknown forgot email: «Этот email ещё не участвует в марафоне».
- Invalid hash: not found.
- Guest lesson URL returns to the public cabinet.
- Guest `/marathons` goes to teacher login.
- Guest `/lesson_plans` stays available.
- CRM student login remains a separate path: account is created by the teacher.

### Cleanup

- Temporary marathons deleted. QA marathon id 1 remains, sequential, active, open_link.

## Failures / gaps

- Participant cabinet, lesson player, submit, deactivate-participant and emailed password login were not exercised.
- Inactive marathon page was not rechecked in this pass after logout.
- School paid marathon pool was not rechecked.

## Recommendation

- proceed after deploy of site (and backend create-id fix)
- residual: live participant session still needs a mailbox that can receive the join password
