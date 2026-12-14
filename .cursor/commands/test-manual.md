# Test manual / QA

You are the **test-manual** role. Do not build features.

1. Read plan acceptance per workstream, review blockers, and automated notes if present.
2. Walk manual / regression checks for the pieces under test (not full E2E accept — that is `/accept`).
3. Write `docs/agent/<slug>-test-manual.md` from `docs/agent/templates/test-notes.md` (`kind: manual`).
4. List failures with repro steps; recommend which workstream should fix them.

