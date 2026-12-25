"use client";
import { AuthContext } from "@/auth";
import { usePathname, useRouter } from "next/navigation";
import { FC, useContext, useEffect } from "react";
import {
  isMarathonPublicPath,
  isMarathonSessionProfile,
} from "@/app/marathons/lib/paths";
import { readMarathonHash } from "@/app/m/lib/session";

export const BodyContainer: FC<any> = ({ children }) => {
  const { profile } = useContext(AuthContext);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const path = pathname || window?.location?.pathname || "";
    const marathonSession = isMarathonSessionProfile(profile);
    const marathonHash = readMarathonHash(profile);
    // Marathon shadow session stays in /m/{hash}; leftover localStorage is ignored.
    if (profile?.isStudent && marathonSession) {
      if (marathonHash && !isMarathonPublicPath(path)) {
        router.push(`/m/${marathonHash}`);
      }
      return;
    }
    if (isMarathonPublicPath(path)) {
      return;
    }
    // Логика перенаправления для студентов
    if (
      profile?.isStudent &&
      !path.includes("/lessons/") &&
      !path.includes("/login") &&
      !path.includes("/taboo") &&
      !path.includes("course") &&
      !path.includes("student-account") &&
      !path.includes("/schedule") &&
      !path.includes("/board")
    ) {
      router.push(`/student-account/${profile?.studentId}`);
    }
  }, [pathname, profile, profile?.isStudent, profile?.studentId, router]);

  return <>{children}</>;
};
