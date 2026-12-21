# marathons-nav log — ws1

- workstream: ws1
- plan: `docs/agent/marathons-plan.md`
- status: done

## Done

- Removed **Марафоны** from the teacher main nav (`HeaderMenuList`) after Lesson plans.
- Kept the profile menu entry so teachers can still open `/marathons`.
- Guest catalog routes in the same nav list are unchanged.

## Files changed

- `src/components/HeaderMenuList/index.tsx`
- `tests/marathonsGuards.test.ts`

## Not done / blocked

- Site is not deployed; prod `https://2easyeng.com/marathons` and `/m/{hash}` still 404.

## Notes for review / test

- `npm test` 51/51 pass.
- Browser: logged-in teacher header is Расписание → Lesson plans → Speaking games; profile menu still has Марафоны.
