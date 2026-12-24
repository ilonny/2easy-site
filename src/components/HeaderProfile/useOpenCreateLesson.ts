"use client";

import { writeToLocalStorage } from "@/auth/utils";
import { useRouter } from "next/navigation";
import { useCallback, useContext } from "react";
import { AuthContext } from "@/auth";

export const useOpenCreateLesson = () => {
  const { setCreateLessonModalIsVisible } = useContext(AuthContext);
  const router = useRouter();

  return useCallback(() => {
    if (window.location.pathname.includes("lesson_plans")) {
      setCreateLessonModalIsVisible(true);
      return;
    }
    writeToLocalStorage("saved_lessons_tab", "userLessons");
    router.push("/lesson_plans");
  }, [router, setCreateLessonModalIsVisible]);
};
