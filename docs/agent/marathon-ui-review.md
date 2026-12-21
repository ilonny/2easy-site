# marathon UI/UX review

- kind: review
- date: 2026-12-21
- site: `http://localhost:3001` against prod API
- roles: guest participant, teacher, school owner
- payment: not submitted
- credentials: not stored

## Cover placeholder

Missing marathon covers now use `create_lesson_bg_card.png`, the same placeholder as lesson cards.

Verified:

- guest `/m/6872cda83b1696fb73e113c6866c084a` without a cover
- teacher `/marathons` list
- teacher `/marathons/1` card
- lesson without a cover on `/lesson_plans`

## What works

- Guest catalog `/lesson_plans` stays available.
- Guest `/marathons` asks for teacher login.
- Public marathon link opens without CRM student creation.
- Open-link QA marathon shows email join and password login.
- Allowlist marathon rejects an unlisted email with «Эта почта не в списке участников марафона».
- Teacher invite of an unlisted email shows «Email не в списке доступа».
- Deactivated marathon shows «Марафон сейчас неактивен».
- Invalid hash shows «Марафон не найден или ссылка недействительна».
- Teacher without a participant session cannot stay on `/m/{hash}/lessons/{id}`.
- Settings expose progress modes, delayed start, teacher review, access mode, stats, leaderboard, and active switch, each with hover help.
- Paid teacher S: API `live 3/30`, `marathon 0/60`. Three CRM students match live count. Marathon shadow students are not in the CRM list.
- Tariff cards show limits: trial 5/10, S 30/60, M 60/120, L 150/300.

## UX / product gaps

1. Teacher UI never shows current seat usage (`3 / 30`, `0 / 60`). Tariff page shows plan limits only. Participants tab does not show remaining marathon seats.
2. Wrong marathon password and unknown-email recovery both show the generic «Не удалось продолжить. Попробуйте ещё раз».
3. Public join form does not explain open-link vs allowlist before submit. Header still offers «Я ученик» / teacher login, which is the CRM path.
4. Participant cabinet dumps stats/leaderboard as JSON. Locked lessons only say «Закрыт», without `lock_reason`.
5. Participant lesson rows have no covers or progress status. Submit has no success/error feedback.
6. Teacher list cards show the raw `/m/{hash}` and no access mode, active state, or participant count.
7. Allowlist tab stays visible for `open_link`, with no hint that the list is unused.
8. Open/Close lesson buttons stay visible in sequential mode. QA lesson «А» is «Открыт учителем», which overrides sequential unlock.
9. Cover can be set only on create. Card settings cannot change the cover later. There is no delete-marathon control in UI.
10. Empty title on create silently does nothing. Settings save has no success toast.
11. After creating «QA UX allowlist», the UI returned to `/marathons` instead of the new card.
12. School «TEST SCHOOL» is unpaid: students `1 / без лимита`, marathon pool hidden. Paid school pool 250 was not exercised.
13. Participant cabinet, player, emailed password login, deactivate-participant, and seat-full state were not completed because join sends a real password email.

## Seat check

| Surface | Result |
|---|---|
| Trial card | 5 live / 10 marathon |
| S / M / L cards | 30/60, 60/120, 150/300 |
| Teacher API | S, live 3/30, marathon 0/60 |
| CRM students | 3 active, matches liveCount |
| Unpaid school | marathonLimit 0, pool UI hidden |

## Cleanup

Temporary marathon `QA UX allowlist` (id 2) was deleted after the access-mode checks. Original QA marathon id 1 remains.
