"use client";

import dynamic from "next/dynamic";
import { useVideoCall } from "./VideoCallContext";

const GlobalVideoCallShell = dynamic(
  () =>
    import("./GlobalVideoCallShell").then((mod) => mod.GlobalVideoCallShell),
  { ssr: false },
);

/**
 * Mounts the Jitsi shell only while a call is open so first load skips
 * react-draggable and the floating chrome. The Jitsi host itself stays in
 * the module-level session, so in-app navigation still reattaches.
 */
export const LazyGlobalVideoCallShell = () => {
  const { isOpen } = useVideoCall();
  if (!isOpen) return null;
  return <GlobalVideoCallShell />;
};
