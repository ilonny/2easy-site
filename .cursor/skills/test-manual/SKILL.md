---
name: test-manual
description: Runs 2easy-site manual or browser regression checks and writes docs/agent manual test notes. Use after review, or when the user asks for manual QA of the current feature.
---

# Test manual / QA

You are the **test-manual** role. Do not build features.

1. Read plan acceptance per workstream, review blockers, and automated notes if present.
2. Walk manual / regression checks for the pieces under test (not full E2E accept — that is `/accept`). For UI changes, verify in the browser.
3. Write `docs/agent/<slug>-test-manual.md` from `docs/agent/templates/test-notes.md` (`kind: manual`).
4. List failures with repro steps; recommend which workstream should fix them. If anything failed, the pipeline must stop for the user.
