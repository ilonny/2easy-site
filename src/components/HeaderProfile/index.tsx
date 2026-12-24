"use client";
import { SubscribeCounter } from "@/subscribe/components";
import { HeaderProfile as HeaderProfileShort } from "@/profile/components";
import { Skeleton } from "@nextui-org/react";
import { writeToLocalStorage } from "@/auth/utils";
import { usePathname } from "next/navigation";
import { useContext, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { AuthContext } from "@/auth";
import { T } from "@/i18n/T";
import Image from "next/image";
import Link from "next/link";
import FireButtonIcon from "@/assets/icons/fire_button.svg";
import { TUserAccess, useTeacherPlan } from "@/app/subscription/helpers";
import { schoolHomePath } from "@/app/school/lib/schoolTab";
import { headerCtaClassName } from "../Header/styles";
import { useOpenCreateLesson } from "./useOpenCreateLesson";

export { useOpenCreateLesson } from "./useOpenCreateLesson";

const CreateLessonModalForm = dynamic(
  () =>
    import("@/app/lessons/components/CreateLessonModalForm").then(
      (mod) => mod.CreateLessonModalForm,
    ),
  { ssr: false },
);

type TProps = {
  isStudent?: boolean;
  access?: TUserAccess;
};

export const HeaderProfile = (props: TProps) => {
  const { isStudent, access } = props;
  const { createLessonModalIsVisible, setCreateLessonModalIsVisible } =
    useContext(AuthContext);
  const openCreateLesson = useOpenCreateLesson();
  const { schoolOnly } = useTeacherPlan();
  const pathname = usePathname();
  const renderGlobalCreateModal = !pathname?.startsWith("/school");
  const [createModalReady, setCreateModalReady] = useState(false);

  useEffect(() => {
    if (createLessonModalIsVisible) setCreateModalReady(true);
  }, [createLessonModalIsVisible]);

  return (
    <div className="flex min-w-0 flex-row items-center gap-3 max-[374px]:gap-2 md:gap-[15px] lg:gap-2">
      {!isStudent && (
        <div className="hidden shrink-0 md:block">
          {access === "loading" && (
            <Skeleton className="h-10 w-[180px] rounded-[14px] md:h-[46px] lg:h-10 min-[1200px]:h-12" />
          )}
          {schoolOnly && (
            <Link href={schoolHomePath("materials")} className={headerCtaClassName}>
              <T k="hero.goToLessons" />
              <Image
                src={FireButtonIcon}
                alt=""
                aria-hidden
                className="size-8 shrink-0"
              />
            </Link>
          )}
          {!schoolOnly && access === "noSubscription" && (
            <Link href="/subscription" className={headerCtaClassName}>
              <T k="header.chooseTariff" />
              <Image
                src={FireButtonIcon}
                alt=""
                aria-hidden
                className="size-8 shrink-0"
              />
            </Link>
          )}
          {!schoolOnly && access === "subscribed" && (
            <button
              type="button"
              className={`${headerCtaClassName} !bg-primary`}
              onClick={openCreateLesson}
            >
              <T k="lessons.createLesson" />
              <Image
                src={FireButtonIcon}
                alt=""
                aria-hidden
                className="size-8 shrink-0"
              />
            </button>
          )}
          {/* <SubscribeCounter /> */}
        </div>
      )}
      <div className="min-w-0">
        <HeaderProfileShort isStudent={isStudent} />
        {renderGlobalCreateModal && createModalReady ? (
          <CreateLessonModalForm
            isVisible={createLessonModalIsVisible}
            onSuccess={() => {
              writeToLocalStorage("saved_lessons_tab", "userLessons");
              window.location.reload();
            }}
            setIsVisible={setCreateLessonModalIsVisible}
          />
        ) : null}
      </div>
    </div>
  );
};
