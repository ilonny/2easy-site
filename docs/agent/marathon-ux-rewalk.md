# marathon UX rewalk

- date: 2026-12-21
- site: `http://localhost:3001` against prod API
- payment: not submitted
- credentials: not stored

## Closed from the previous review

1. Seat usage is visible on the teacher list and participants tab.
2. Wrong password and unknown recovery email have specific copy.
3. Join form explains open-link vs allowlist. Guest marathon header is separate from CRM login.
4. Cabinet stats/leaderboard are readable; lock reasons replace a bare «Закрыт».
5. Lesson rows have covers and progress. Submit feedback is implemented.
6. Teacher list cards no longer show the raw hash.
7. Allowlist tab is hidden for open_link.
8. Open/Close are closed-mode only. Leftover override on QA lesson «А» was reset.
9. Cover can be changed in settings. Delete is on the card.
10. Empty title and settings save give feedback. Create opens the new card.

## Role walk

| Role | Result |
|---|---|
| Teacher S | List, card, seats, create, delete, closed/sequential overrides |
| Guest on `/m` | Join copy, header, password/recovery errors |
| Allowlist | Hint + unlisted email rejection, no password email sent |
| Guest catalog | `/lesson_plans` available |
| CRM student | Separate login; marathon join does not send people there |
| Tariff | S/M/L limits match 30/60, 60/120, 150/300 |

## Still open

- Real emailed password join against prod. Cabinet/player was later opened with a browser mock: `docs/agent/marathon-cabinet-check.md`.
- Paid school pool.
- Prod site deploy for `/marathons` and `/m/{hash}`.
- Prod backend deploy for create `id` and list counts. Site fallbacks cover both until then.
