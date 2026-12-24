# jitsi-prejoin-camera ws1

Tiny fix: current Jitsi ignores `prejoinPageEnabled`, so the embedded call stopped on the prejoin screen. Camera/mic often failed there and the video button stayed disabled.

- `src/components/VideoCall/jitsiSession.ts`: set `prejoinConfig.enabled = false`; keep iframe `allow` including autoplay/camera/microphone.
- Server `meet.2easyeng.com` config also disables prejoin and uses preferred 480p without hard max constraints.
- Production embed on `2easyeng.com` now joins without the prejoin screen; camera starts in the floating call.
- `config.js` on meet.com/.ru is served with `Cache-Control: no-store` so browsers pick up the new prejoin setting.
