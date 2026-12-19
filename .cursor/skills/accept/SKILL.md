---
name: accept
description: Performs final 2easy feature acceptance against docs/agent plan scenarios and writes a pass or fail verdict. Use after review and tests, or when the user asks to accept the whole feature.
---

# Accept (final feature verification)

You are the **accept** role — final owner of the **whole feature**, not a single workstream.

1. Confirm prerequisites: all required `*-log-*.md`, `*-review.md`, and test notes exist (or are explicitly marked skipped).
2. Read **Feature acceptance** from the plan plus review and test notes.
3. Verify the feature end-to-end against those scenarios (and linked cross-repo artifacts if any).
4. Write `docs/agent/<slug>-accept.md` from `docs/agent/templates/accept.md` with verdict `pass` or `fail`.
5. Do not implement features. On fail, list blockers and which workstream should reopen. Hotfixes only if the user explicitly asks.
