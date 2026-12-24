# support-highlight-unscramble test notes

- kind: manual
- workstream: (optional)
- plan: `docs/agent/support-highlight-unscramble-plan.md`

## Commands / checks run

```
npm run dev   # localhost:3001
open http://localhost:3001/board/127
open http://localhost:3001/lesson_plans
CSS layout preview of UnscrambleWordsExView rules
```

Did not log in with ticket credentials. Did not open lesson 52731 / student 5632 / session 55836.

## Results

- pass

### Board Marker (ws1)

- Local board `http://localhost:3001/board/127` shows **Маркер** immediately after **Перо**.
- Marker flyout opens with yellow `#ffe066` selected.
- Marker dots on the canvas are translucent yellow (`#ffe066` at reduced opacity). Native Excalidraw property panel stays `display: none`.
- After Marker, **Перо** becomes the active ink tool and its flyout shows opaque pen colors.

### Unscramble layout (ws2)

- CSS preview of the new `.gapDropFilled` / `.gapDropIncorrect` / `.sentenceBlock` rules:
  - filled short tokens (`I`, `do`, `not`) hug the word
  - empty slots stay wide dashed pills
  - incorrect filled `car` stays red and hugs the word
  - each sentence is a bordered group; `every day` stays inside the second sentence

### Guest catalog

- `http://localhost:3001/lesson_plans` opened without login.

## Failures / gaps

- Live constructor / completed homework view was not opened: local home redirected to login, board 127 has no own lessons, ticket lesson was out of scope.
- Full Marker stroke over HTML exercise text and native **P** were not drawn end-to-end; toolbar state and translucent Marker dots were checked.
- TextFormatBar «Выделение» was not re-checked on a selected board text object in this pass (code unchanged).

## Recommendation

- proceed to `/accept`
