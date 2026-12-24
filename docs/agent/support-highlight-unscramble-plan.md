# support-highlight-unscramble plan

**Slug:** `support-highlight-unscramble`

**Repo:** `2easy-site`

**Source:** teacher support ticket #14 (two issues). Site only.

**Cross-repo:** site only. Backend API does not change. Mobile `UnscrambleWordsExView` also keeps a large `minWidth: 88` on every slot, including filled ones — same class of wide-capsule look, **out of scope**. No mobile workstream.

Support named private lesson **52731**, student **5632**, session **55836**. Do not log in, do not use credentials, and do not open that lesson, student, or session.

## Goal

1. Restore a discoverable **transparent highlight** on the lesson board: a Marker tool whose ink is semi-transparent so HTML lesson/exercise text under the transparent canvas stays readable.
2. After `UNSCRAMBLE_WORDS` is completed, assembled sentences should read as content-sized word pills, not equal-width mint capsules.
3. Each unscramble sentence is visually separated, so a wrapped leftover like `every day` or `a couch` stays inside its own sentence.

Keep existing board text-object highlight, native Excalidraw chrome hidden, answer JSON, hydration, guest catalog browse.

## Verified current behavior

Checked in this repo and the support screenshot (do not treat the ticket wording as source of truth). Do not log in.

### Issue 1 — board highlight

- Lesson board is Excalidraw **0.18** (`@excalidraw/excalidraw` `^0.18.1`) with Holst-like chrome (`BoardLeftToolbar`).
- Board **text-object** highlight still exists. `src/app/board/components/TextFormatBar/index.tsx` button `aria-label="Выделение"` writes `customData.marker`. Canvas paint is the postinstall patch in `scripts/patch-excalidraw-min-zoom.mjs` (`globalAlpha` 0.72). That paints a marker behind a **board text element**, not ink over lesson HTML.
- Native Excalidraw property panel is hidden: `src/app/board/components/BoardEditor/boardEditor.module.css` `.selected-shape-actions { display: none !important; }`. The old opacity slider is gone with that chrome.
- Left toolbar `BoardLeftToolbar.tsx` has Pen (`freedraw`) with opaque `PEN_COLORS` and widths 1 / 2 / 4. There is no Marker/Highlighter tool. `pickPen` sets stroke color/width and never `currentItemOpacity`. `boardEditorDefaults.ts` `BOARD_GRID_APP_STATE` does not set opacity. Excalidraw 0.18 supports `currentItemOpacity`.
- Canvas background is transparent (`BOARD_CANVAS_BG_COLOR = "transparent"`) so HTML lesson/exercise text sits **under** ink. Opaque pen covers words. Semi-transparent marker over lesson text is the missing «прозрачное выделение» that used to be reachable via native opacity.
- Board wrap has `user-select: none` (`.editorWrap` in `boardEditor.module.css`), so selecting HTML lesson text on the board is blocked. That is not this fix.
- Pen and Marker would both use Excalidraw tool `freedraw`. Today the Pen button is active whenever `activeTool === "freedraw"`. A second ink tool needs a local ink mode, or both buttons light up.
- `mergeBoardEditorAppState` spreads saved `appState` then `BOARD_GRID_APP_STATE`, which does not include `currentItemOpacity`. If a scene later saves marker opacity, a reload could leave the next stroke translucent until a tool resets it.
- Excalidraw still owns the native **P** shortcut for `freedraw`. Toolbar `pickPen` is not the only way to activate ink. After Marker, **P** (or any path that does not reset opacity) can leave later “pen” strokes translucent.
- Left rail already scrolls (`overflow-y: auto`); one extra 40px button is acceptable.

### Issue 2 — unscramble completed UI

Screenshot `/tmp/support-screenshot.png`: lesson page with participants, **Сбросить ответы**, title LET'S PRACTICE / PUT THE WORDS AND PHRASES IN ORDER TO MAKE SENTENCES. After completion the shuffled pool is gone. Each sentence is a row of mint-green pills in correct order (`I | do | not | deny | your | arguments`, `Does | this | car | belong | to | him | ?`, …). Short tokens (`I`, `A`, `His`) are stretched into wide capsules.

This matches site `UNSCRAMBLE_WORDS` completed UI in `src/app/editor/components/view/UnscrambleWordsExView/`:

- After a correct placement, used pool chips hide (`available = pool.filter((i) => !i.used)`).
- Slots use `.gapDrop` with `min-width: min(96px, 29vw)` and `@media (min-width: 640px) { min-width: 112px }`.
- Filled correct slots add `.gapDropFilled { background: #a7f3d0 }`. Incorrect slots add `.gapDropIncorrect`. Filled/incorrect classes do **not** change `min-width`, so the empty-target width stays after the word is placed. That is the screenshot.
- Teacher view hydrates answers from `useExAnswer`. Screenshot shows completed answers, participants, and Reset answers. Treat this as a layout bug, not a missing-answers bug, unless implementation later proves hydration is broken.
- Sentence groups on the site view are only `.sentenceBlock { margin-bottom: 18px }`. After completion the shuffled pools hide, so rows of mint pills sit in one white card. Wide slot min-width wraps long sentences: the screenshot shows `The daughter … dishes` then `every day`, and `The father … on` then `a couch`. Those wrap rows use the same 18px gap as the next sentence, so sentence boundaries disappear.
- Constructor editor already groups each sentence in `.sentenceCard` (border + padding). Student/teacher view does not. Constructor preview reuses `UnscrambleWordsExView`, so a view separator shows in preview too.
- True/False view groups each sentence in a white bordered `.sentenceBlock`. That is the closest existing site pattern.
- Mobile unscramble already wraps each sentence in `styles.block` (white card, padding, gap). Mobile separators stay out of scope.
- `FillGapsNewExView` has similar `.gapDrop` min-width (160px). Ticket and screenshot are unscramble sentences. Fill-gaps stays out of scope.
- Mobile `src/features/lesson-player/ui/views/UnscrambleWordsExView.tsx` `slot.minWidth: 88` on every slot. Mentioned, not planned.
- Site tests are `node:test` in `tests/*.test.ts`, listed explicitly in `package.json` `npm test`. Existing tests may read source/CSS as text (`matchWordWordKeepOrder.test.ts` pattern).

## Scope

Site only:

- Add Marker / Highlighter next to Pen on the lesson board toolbar (`aria-label` / tooltip **Маркер**).
- Marker = `freedraw` + `currentItemOpacity` about 35–45 (use **40**) + thicker stroke than default pen + default yellow.
- Switching back to Pen or any other toolbar tool resets `currentItemOpacity` to **100** so later ink is opaque.
- Default board app state includes `currentItemOpacity: 100`.
- Distinguish Pen vs Marker while both use `freedraw`.
- Keep TextFormatBar «Выделение» for board text objects.
- `UNSCRAMBLE_WORDS`: after a slot is filled (correct or incorrect), size the pill to its content (drop the large min-width on filled/incorrect slots). Empty drop targets stay wide enough to drop onto.
- `UNSCRAMBLE_WORDS`: visually separate each sentence (pool + slots) so wrap stays inside that sentence. Use a light bordered group per sentence, matching True/False / constructor cards. A single-sentence exercise still looks like one group, not a stack of empty dividers.
- Keep mint correct / red incorrect colors, pool hide-on-used, answer JSON shape, teacher/student hydration.
- Focused site test for the filled-slot CSS contract and the sentence separator; register it in `package.json` `npm test`.
- `npm run lint` and `npm test`.

## Out of scope

- Backend / API / saved-answer shape.
- Mobile app (including mobile unscramble `minWidth: 88`).
- Re-enabling native Excalidraw property panel, opacity slider, or full native chrome.
- Removing or restyling TextFormatBar «Выделение» / `customData.marker` patch.
- Enabling HTML `user-select` on the board wrap.
- Drawing-over-HTML as a new canvas layer; Marker is still Excalidraw freedraw.
- `FillGapsNewExView` slot min-width.
- Changing unscramble drag, scoring, shuffle, pool hide, or hydration.
- Numbered «Предложение N» labels in the student/teacher view (constructor already has those).
- Mobile unscramble sentence cards.
- Opening private lesson 52731 / student 5632 / session 55836; login; credentials.
- Guest catalog / login wall.
- `.env*`, secrets, `node_modules`.
- Drive-by refactors.

## Chosen fix

### ws1 — Marker tool

On the Holst left rail, add a Marker button immediately after Pen.

On Marker pick:

- `api.updateScene({ appState: { currentItemOpacity: 40, currentItemStrokeWidth: <thicker, at least 4>, currentItemStrokeColor: <default yellow, e.g. #ffe066 or TextFormatBar yellow #fff3bf> } })`
- `setActiveTool({ type: "freedraw" })`
- Local ink mode `marker` so only Marker shows active while drawing.

On Pen pick, Pen width/color changes, and every other `pickTool` / place-arm path that leaves Marker:

- set `currentItemOpacity: 100`
- Local ink mode `pen` when the active tool is still `freedraw` via Pen.

Native **P** / any `onChange` that activates `freedraw` without Marker selected must reset to opaque Pen. Reloaded scenes must start from opacity 100 via `BOARD_GRID_APP_STATE`.

Optional small Marker flyout (thickness/color) is allowed if it stays Holst chrome. Do not re-enable `.selected-shape-actions`.

Keep TextFormatBar highlight unchanged.

Manual check: Marker stroke over a lesson/exercise HTML word on the board; the word stays readable. Then Pen writes opaque ink.

### ws2 — filled unscramble pills and sentence separators

In `UnscrambleWordsExView/styles.module.css`:

- Keep `.gapDrop` empty-target `min-width` (96px / 112px).
- On `.gapDropFilled` and `.gapDropIncorrect`, drop that min-width (`min-width: 0` or `auto`) so the pill hugs the word plus existing padding. Keep current mint `#a7f3d0` and incorrect red.
- Turn each `.sentenceBlock` into a visual group: light border, radius, padding, small gap between groups. Pool + slots of one sentence stay inside that group. Last group has no extra outer gap.
- Prefer CSS on the existing `.sentenceBlock`. Change `index.tsx` only if the view needs an extra class or separator node.

Add `tests/unscrambleFilledSlotWidth.test.ts` (name may vary) that reads the CSS/view as text and asserts:

- empty `.gapDrop` still has the large min-width rules
- filled and incorrect rules no longer inherit that large min-width as the only width
- fill colors unchanged
- view still applies `gapDropFilled` / `gapDropIncorrect`
- `.sentenceBlock` (or the chosen separator class) has a visible border or equivalent group chrome, and the view still wraps each sentence in that block

Register the file in `package.json` `npm test`.

## Risks

- Marker and Pen share `freedraw`. If ink mode is not tracked, both rail buttons look active and Pen may keep Marker opacity.
- Native **P**, `boardLineTool` briefly toggling `freedraw`, or saved `currentItemOpacity` can leak translucency into later strokes. Reset on Pen and on non-Marker tools; default opacity 100 on load.
- `currentItemOpacity` 40 plus a pale yellow must stay visible on white exercise cards and still leave black HTML text readable. If 40 is too faint or too heavy, stay inside 35–45.
- Marker thickness that is too thin will look like a tinted pen; too thick will hide a line of text. Prefer clearly thicker than default pen width 1.
- Existing Marker strokes keep the opacity they were drawn with when the user later switches to Pen. That is correct; only **new** strokes reset.
- Unscramble: shrinking filled pills must not shrink **empty** drop targets, or drops become harder, especially on a narrow viewport.
- Incorrect filled slots should also hug content; only empty slots stay wide.
- Long tokens (`T-shirt`, `promise mother`) already wrap via padding; content-sized width must still allow wrap (`max-width: 100%` on `.gapDrop`).
- Teacher hint overlay uses `absolute inset-0` on the slot; content-sized pills still work if the overlay stays on the filled span.
- Sentence groups must keep sticky pool chips working (`overflow: visible` on `.card` / `.root`). A heavy nested card shadow is unnecessary; a light border is enough.
- Manual QA uses a locally available board and a local/constructor `UNSCRAMBLE_WORDS` preview or a non-private lesson. Guest catalog browse is untouched.

## Workstreams

Owned paths do not overlap. Implement after this plan is approved. `ws1` and `ws2` may run in parallel. `package.json` is owned only by `ws2`. `ws1` must not add tests or edit `package.json`.

| id | Goal | Owned paths | Depends on | Acceptance |
|----|------|-------------|------------|------------|
| ws1 | Add board Marker with translucent freedraw; reset opacity on other tools | `src/app/board/components/holst/BoardLeftToolbar.tsx`, `src/app/board/components/holst/BoardToolIcons.tsx`, `src/app/board/components/holst/boardHolst.module.css`, `src/app/board/utils/boardEditorDefaults.ts` | — | Marker sits next to Pen; tooltip/aria **Маркер**; Marker sets `currentItemOpacity` ~35–45, thicker stroke, default yellow; Pen and other tools reset opacity to 100; Pen vs Marker active states are distinct; TextFormatBar «Выделение» unchanged; native `.selected-shape-actions` stays hidden |
| ws2 | Content-sized filled unscramble slots, sentence separators, + test | `src/app/editor/components/view/UnscrambleWordsExView/**`, `tests/unscrambleFilledSlotWidth.test.ts`, `package.json` | — | Empty slots keep drop min-width; filled/incorrect pills size to content; mint/red colors stay; each sentence is a visible group; wrap stays inside that group; pool hide, JSON, hydration unchanged; new test is listed in `npm test` |

If ws1 needs a tiny helper under `src/app/board/utils/` (ink-mode / opacity reset), that path is owned by **ws1 only**. Do not put board files in ws2.

## Feature acceptance

End-to-end checks for the **whole** feature (used by `/accept`):

- [ ] Lesson board toolbar shows **Маркер** next to **Перо**. Native Excalidraw property panel stays hidden.
- [ ] Marker draws semi-transparent ink; HTML lesson/exercise text under the transparent canvas stays readable.
- [ ] After Marker, switching to Pen (button or native P) draws opaque ink. Other tools also leave later ink opaque.
- [ ] Board text object **Выделение** in TextFormatBar still highlights board text.
- [ ] Completed `UNSCRAMBLE_WORDS` sentence reads as content-sized mint pills (short tokens like `I` / `A` / `His` are not wide equal capsules). Pool chips for used correct tokens stay hidden.
- [ ] Empty unscramble slots remain wide enough to drop onto. Incorrect filled slots stay red and hug the word.
- [ ] Each unscramble sentence is visually separated. A wrapped leftover (`every day`, `a couch`) stays inside its sentence group, including after completion when pools are hidden.
- [ ] Constructor preview of unscramble shows the same sentence groups.
- [ ] Teacher view of a completed unscramble (existing session, not the named private IDs) still shows hydrated answers; Reset answers still clears.
- [ ] `npm run lint` and `npm test` pass.
- [ ] Non-regressions: Pen colors/widths still work; eraser still erases marker ink; guest catalog browse is unchanged; fill-gaps drop targets unchanged; mobile app unchanged.

## Next

- Wait for user approval of this plan
- Then continue in the same Agent chat: `/implement <wsid>` (parallel if paths do not overlap)
- `/feature-review`
- `/test-automated` + `/test-manual`
- Stop on blockers
- `/accept`
