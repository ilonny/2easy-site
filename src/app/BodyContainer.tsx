"use client";
import { AuthContext } from "@/auth";
import { usePathname, useRouter } from "next/navigation";
import { FC, useCallback, useContext, useEffect, useState } from "react";
import {
  Button,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
} from "@nextui-org/react";
import { readFromLocalStorage, writeToLocalStorage } from "@/auth/utils";
import Close from "@/assets/icons/close.svg";
import Image from "next/image";
import { T } from "@/i18n/T";
import { OVERLAY_ABOVE_HEADER_Z_CLASS } from "@/constants/uiLayers";
import { fetchPostJson } from "@/api";
import {
  isMarathonPublicPath,
  isMarathonSessionProfile,
} from "@/app/marathons/lib/paths";
import { readMarathonHash } from "@/app/m/lib/session";

/** Dismissed ProgressMe/Edvibe transfer hint. Separate from the old survey key. */
const PM_TRANSFER_HINT_KEY = "pmTransferHintDismissed";
/** Dismissed prize-wheel promo hint. */
const PRIZE_WHEEL_HINT_KEY = "prizeWheelHintDismissed";

const isLoggedInTeacher = (profile: {
  role_id?: number | string;
  isStudent?: boolean;
  studentId?: number;
  login?: string;
  email?: string;
} | null | undefined) => {
  if (!profile || profile.isStudent || profile.studentId) return false;
  if (!profile.login && !profile.email) return false;
  const roleId = Number(profile.role_id);
  return roleId === 1 || roleId === 2;
};

const HintCloseButton: FC<{ onClose: () => void }> = ({ onClose }) => (
  <Image
    onClick={(e) => {
      e.stopPropagation();
      onClose();
    }}
    priority={false}
    src={Close}
    alt="close"
    style={{
      flexShrink: 0,
      position: "absolute",
      right: -10,
      top: -10,
      cursor: "pointer",
    }}
  />
);

export const BodyContainer: FC<any> = ({ children }) => {
  const { profile } = useContext(AuthContext);
  const router = useRouter();
  const pathname = usePathname();
  const [pmHintDismissed, setPmHintDismissed] = useState(true);
  const [prizeHintDismissed, setPrizeHintDismissed] = useState(true);
  const [transferModal, setTransferModal] = useState(false);

  useEffect(() => {
    setPmHintDismissed(readFromLocalStorage(PM_TRANSFER_HINT_KEY) === "1");
    setPrizeHintDismissed(readFromLocalStorage(PRIZE_WHEEL_HINT_KEY) === "1");
  }, []);

  const trackPmHintEvent = useCallback((event: "open" | "dismiss") => {
    void fetchPostJson({
      path: "/pm-transfer-hint",
      isSecure: true,
      data: { event },
    }).catch(() => {});
  }, []);

  const dismissPmHint = useCallback(() => {
    writeToLocalStorage(PM_TRANSFER_HINT_KEY, "1");
    setPmHintDismissed(true);
    trackPmHintEvent("dismiss");
  }, [trackPmHintEvent]);

  const openTransferHint = useCallback(() => {
    writeToLocalStorage(PM_TRANSFER_HINT_KEY, "1");
    setPmHintDismissed(true);
    setTransferModal(true);
    trackPmHintEvent("open");
  }, [trackPmHintEvent]);

  const dismissPrizeHint = useCallback(() => {
    writeToLocalStorage(PRIZE_WHEEL_HINT_KEY, "1");
    setPrizeHintDismissed(true);
  }, []);

  const openPrizeHint = useCallback(() => {
    writeToLocalStorage(PRIZE_WHEEL_HINT_KEY, "1");
    setPrizeHintDismissed(true);
    router.push("/get-your-prize");
  }, [router]);

  const isTeacher = isLoggedInTeacher(profile);
  const showTransferHint = isTeacher && !pmHintDismissed;
  const showPrizeHint =
    isTeacher &&
    !prizeHintDismissed &&
    pathname !== "/get-your-prize";
  const showHints = showTransferHint || showPrizeHint;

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

  return (
    <>
      {children}
      {showHints && (
        <div className="fixed bottom-4 left-4 right-auto z-[4] flex max-w-[min(320px,calc(100vw-2rem))] flex-col gap-3 sm:bottom-6 sm:left-6 lg:bottom-[30px] lg:left-[30px]">
          {showPrizeHint && (
            <div className="relative">
              <div className="flex flex-col gap-2 rounded-xl bg-primary px-4 py-3 text-primary-foreground shadow-md">
                <p className="text-sm font-semibold leading-snug">
                  <T
                    k="body.prizeWheelHint"
                    defaultText="Раздаем подарки, просто покрути колесо"
                  />
                </p>
                <Button
                  onPress={openPrizeHint}
                  size="sm"
                  className="h-9 bg-white font-semibold text-primary"
                >
                  <T k="body.prizeWheelSpin" defaultText="Крутить" />
                </Button>
              </div>
              <HintCloseButton onClose={dismissPrizeHint} />
            </div>
          )}
          {showTransferHint && (
            <div className="relative">
              <Button
                onPress={openTransferHint}
                color="primary"
                className="h-auto min-h-10 w-full whitespace-normal px-4 py-3 text-left text-sm font-semibold leading-snug"
              >
                <T
                  k="body.pmTransferHint"
                  defaultText="Псс... перенесём ваши материалы с ProgressMe/Edvibe к нам"
                />
              </Button>
              <HintCloseButton onClose={dismissPmHint} />
            </div>
          )}
        </div>
      )}
      <Modal
        size="lg"
        isOpen={transferModal}
        onClose={() => setTransferModal(false)}
        scrollBehavior="inside"
        classNames={{ wrapper: OVERLAY_ABOVE_HEADER_Z_CLASS }}
      >
        <ModalContent>
          <ModalHeader>
            <p>
              <T
                k="body.pmTransferTitle"
                defaultText="Перенесём материалы из ProgressMe и Edvibe"
              />
            </p>
          </ModalHeader>
          <ModalBody className="gap-4 pb-6 text-sm">
            <p>
              <T
                k="body.pmTransferLead"
                defaultText="Это можно сделать в разделе Lesson plans. Нажмите «Действия»."
              />
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <T
                  k="body.pmTransferLesson"
                  defaultText="Отдельные уроки — «Создать урок», затем «Импортировать архив»."
                />
              </li>
              <li>
                <T
                  k="body.pmTransferCourse"
                  defaultText="Целый учебник — «Создать курс», затем «Импортировать архив»."
                />
              </li>
            </ul>
            <p>
              <T
                k="body.pmTransferHelp"
                defaultText="Подробная инструкция доступна по кнопке «?» на странице создания."
              />
            </p>
            <Button
              color="primary"
              className="w-full"
              onPress={() => {
                setTransferModal(false);
                router.push("/lesson_plans");
              }}
            >
              <T
                k="body.pmTransferOpen"
                defaultText="Открыть Lesson plans"
              />
            </Button>
          </ModalBody>
        </ModalContent>
      </Modal>
    </>
  );
};
