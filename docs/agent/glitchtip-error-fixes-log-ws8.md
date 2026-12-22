# glitchtip-error-fixes log — ws8

- workstream: ws8
- plan: `docs/agent/glitchtip-error-fixes-plan.md`
- status: done

## Done

- Kept `rsync --delete` for the app tree in `.github/workflows/deploy.yml`, and excluded `.next/static` from that delete sync so the previous deploy's hashed `/_next/static` chunks stay on the server.
- Added a second `rsync` of `./.next/static/` without `--delete`, so new hashed static files still upload and old chunk URLs remain fetchable by open tabs.
- Left `node_modules` sync, checksum rsync, excludes, and `pm2 restart` unchanged.
- Did not add a reload-only ChunkLoadError recovery path, and did not add an ingest ignore list.

## Files changed

- `.github/workflows/deploy.yml`
- `docs/agent/glitchtip-error-fixes-log-ws8.md`

## Not done / blocked

- none
- No prune of retained `.next/static` hashes (plan: this task does not add an immediate `--delete` of `.next/static`).
- Did not deploy or commit.

## Notes for review / test

- After a production deploy, `GET /_next/static/...` for a chunk filename from the previous build should still return 200, while the new build's hashed files are present.
- The first rsync still uses `--delete` for everything except `.next/static` (and the existing excludes). Confirm stale non-static files are still removed.
- Disk use of `.next/static` will grow across deploys until a later prune that keeps at least the previous deploy's hashes.
- This stream did not change client error reporting. ChunkLoadError, if it still happens, remains reportable.
