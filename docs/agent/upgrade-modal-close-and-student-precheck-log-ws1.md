# upgrade-modal-close-and-student-precheck log — ws1

- workstream: ws1
- plan: tiny bugfix, skip pipeline
- status: done

## Done

- Stopped the upgrade payment modal from reopening after close when `/subscription?upgrade=` is in the URL.
- Opening add-student now shows the plan-upgrade modal before `/student/create` when live seats are full.

## Files changed

- `src/components/MainTariffs/index.tsx`
- `src/app/student/components/CreateStudentModalForm/index.tsx`
- `src/app/student/components/CreateStudentModalForm/planUpgrade.ts`
- `src/app/student/components/StudentList/index.tsx`
- `tests/createStudentUpgrade.test.ts`

## Not done / blocked

-

## Notes for review / test

- `?upgrade=m` opens checkout once; Close keeps it closed and drops the query.
- Under the live-student limit, Add student still opens the create form.
- With seats mocked full (30/30), Add student showed «Нужен больший тариф» and did not call `/student/create`.
- `npm test` passed.
