"use client";

export { VideoCallProvider, useVideoCall } from "./VideoCallContext";
export { GlobalVideoCallShell } from "./GlobalVideoCallShell";
export { LazyGlobalVideoCallShell } from "./LazyGlobalVideoCallShell";
export { VideoCallTrigger } from "./VideoCallTrigger";
/** @deprecated Prefer VideoCallTrigger — kept for existing imports. */
export { VideoCallTrigger as VideoCall } from "./VideoCallTrigger";
