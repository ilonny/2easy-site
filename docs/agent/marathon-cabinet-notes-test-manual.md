# marathon-cabinet-notes test notes

- kind: manual
- workstream: ws1
- plan: tiny UX follow-up from `docs/agent/marathon-cabinet-check.md`

## Commands / checks run

Browser walk on `http://localhost:3001/m/6872cda83b1696fb73e113c6866c084a` with a participant session mock. Public marathon metadata came from prod. Payment was not submitted.

- mock login into cabinet
- open lesson A, submit, confirm status replaces primary submit
- return to cabinet: A `Отправлен`, B opens
- direct locked URL for B: cover, marathon title, lesson title, sequential reason, back
- rejected overlay: cabinet `Отклонено`, player resubmit copy and primary submit
- completed overlay: `Урок пройден`, no submit button
- logout, seats-full overlay: join form hidden, existing-password login available
- inactive overlay: cover placeholder and inactive message
- live join form after clearing overlays
- guest `/lesson_plans`

## Results

- pass

## Failures / gaps

- Real emailed password join was not used.
- Prod public lessons payload does not yet include `rejected`.

## Recommendation

- proceed
