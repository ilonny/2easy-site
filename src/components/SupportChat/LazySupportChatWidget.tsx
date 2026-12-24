"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { useContext } from "react";
import { AuthContext } from "@/auth";
import { getSupportUserId } from "./access";

const SupportChatWidget = dynamic(
  () =>
    import("./SupportChatWidget").then((mod) => mod.SupportChatWidget),
  { ssr: false },
);

function shouldHideOnPath(pathname: string | null) {
  return (
    !!pathname?.includes("/lessons/") ||
    !!pathname?.includes("/grammar/") ||
    !!pathname?.includes("/board/")
  );
}

/** Loads the support chat chunk only for an eligible signed-in teacher. */
export const LazySupportChatWidget = () => {
  const pathname = usePathname();
  const { profile, isAuthorized } = useContext(AuthContext);
  const supportUserId = getSupportUserId(profile);

  if (!isAuthorized) return null;
  if (profile?.isStudent || profile?.studentId) return null;
  if (!supportUserId) return null;
  if (shouldHideOnPath(pathname)) return null;

  return <SupportChatWidget />;
};
