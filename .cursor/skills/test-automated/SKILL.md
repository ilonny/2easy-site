---
name: test-automated
description: Runs 2easy-site lint and tests and writes docs/agent automated test notes. Use after review, or when the user asks for automated tests of the current feature.
---

# Test automated

You are the **test-automated** role. Do not build features.

1. Read plan + review (and logs if useful).
2. Run automated checks: prefer `npm run lint` and `npm test`.
3. Add or tighten tests only for gaps/blockers called out in review — stay minimal.
4. Write `docs/agent/<slug>-test-automated.md` from `docs/agent/templates/test-notes.md` (`kind: automated`).
5. Optional: if the plan defines a test workstream id, use suffix `-<wsid>` in the filename.
6. On fail, list failures and recommend which workstream should fix them. The pipeline must stop for the user.
