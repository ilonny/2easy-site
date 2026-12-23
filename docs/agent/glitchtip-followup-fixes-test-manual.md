# glitchtip-followup-fixes test notes

- kind: manual
- plan: `docs/agent/glitchtip-followup-fixes-plan.md`

## Commands / checks run

```
local next dev http://127.0.0.1:3004
GET / /lesson_plans /subscription /lessons/52848
POST /monitoring allowed envelope and foreign project
browser: guest /lesson_plans and /
```

## Results

- pass
- Guest `/lesson_plans` rendered catalog cards without login. Header published `--site-header-h: 113px`. `scrollbar-gutter` is `stable`.
- `/` rendered the landing hero. Landing videos were present; some were playing.
- `/`, `/lesson_plans`, `/subscription`, `/lessons/52848` returned 200 with `Cache-Control: no-store, must-revalidate` on the local dev server.
- POST `/monitoring` with a site envelope and no query returned 200 `{"id":"..."}`. Foreign project returned 400.
- Browser SDK POSTs to `/monitoring` on local pages returned 200.

## Failures / gaps

- Production HTML `s-maxage=31536000` stays until site deploy.
- Live iPad `play()` and production ChunkLoadError were not rechecked on prod.
- `/subscription` and `/lessons/52848` were HTTP-checked; full logged-in lesson walk was not completed.

## Recommendation

- proceed to `/accept`
