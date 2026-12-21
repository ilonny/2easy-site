/* eslint-disable @next/next/no-img-element */
"use client";

import { ExList } from "@/app/editor/components/view/ExList";
import { getImageUrl } from "@/app/editor/helpers";
import { EditorLessonIdProvider } from "@/app/editor/hooks/useEditorLessonId";
import { useExList } from "@/app/editor/hooks/useExList";
import { useLessons } from "@/app/lessons/hooks/useLessons";
import {
  useMarathon,
  useMarathonLessons,
  useMarathonMutations,
  useMarathonProgress,
} from "@/app/marathons/hooks/useMarathonApi";
import { marathonReviewTabPath } from "@/app/marathons/lib/paths";
import {
  marathonLessonRowId,
  marathonReviewStatusOf,
  progressRowOf,
} from "@/app/marathons/lib/settings";
import type {
  TMarathonLesson,
  TMarathonProgressRow,
} from "@/app/marathons/lib/types";
import { AuthContext } from "@/auth";
import { withLogin } from "@/auth/hooks/withLogin";
import { ContentWrapper } from "@/components";
import { T } from "@/i18n/T";
import { parseRouteId, parseRouteIdNumber } from "@/utils/parseRouteId";
import { Button, Image } from "@nextui-org/react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "react-toastify";
import Zoom from "react-medium-image-zoom";
import "react-medium-image-zoom/dist/styles.css";
import Dino from "@/assets/images/dino.gif";

const VIEW_NOOP = () => {};
const VIEW_ASYNC_NOOP = async () => {};

const statusText = (status: ReturnType<typeof marathonReviewStatusOf>) => {
  if (status === "approved") return "Принято";
  if (status === "rejected") return "Отклонено";
  if (status === "submitted") return "На проверке";
  return "Нет ответа";
};

const copyLessonIdOf = (row?: TMarathonLesson | null) =>
  Number(row?.lesson_id || 0);

export default function MarathonLessonReviewPage() {
  withLogin();
  const params = useParams() as {
    id: string;
    participantId: string;
    marathonLessonId: string;
  };
  const marathonId = parseRouteIdNumber(params.id) || 0;
  const participantId = parseRouteIdNumber(params.participantId) || 0;
  const marathonLessonId = parseRouteIdNumber(params.marathonLessonId) || 0;
  const { profile, authIsLoading } = useContext(AuthContext);
  const isTeacher =
    !profile?.isStudent &&
    (Number(profile?.role_id) === 1 || Number(profile?.role_id) === 2);
  const enabled =
    !authIsLoading &&
    isTeacher &&
    marathonId > 0 &&
    participantId > 0 &&
    marathonLessonId > 0;
  const marathonQuery = useMarathon(marathonId, enabled);
  const progressQuery = useMarathonProgress(marathonId, enabled);
  const lessonsQuery = useMarathonLessons(marathonId, enabled);
  const mutations = useMarathonMutations(marathonId);
  const { lesson, getLesson } = useLessons();
  const [acceptBusy, setAcceptBusy] = useState(false);
  const [rejectBusy, setRejectBusy] = useState(false);
  const [localProgress, setLocalProgress] = useState<TMarathonProgressRow | null>(
    null,
  );

  const backHref = marathonReviewTabPath(marathonId || params.id);

  const participant = useMemo(
    () =>
      (progressQuery.data?.participants || []).find(
        (row) => Number(row.id) === participantId,
      ) || null,
    [participantId, progressQuery.data?.participants],
  );

  const marathonLesson = useMemo(() => {
    const fromProgress = (progressQuery.data?.lessons || []).find(
      (row) => marathonLessonRowId(row) === marathonLessonId,
    );
    const fromLessons = (lessonsQuery.data || []).find(
      (row) => marathonLessonRowId(row) === marathonLessonId,
    );
    if (fromProgress && fromLessons) {
      return {
        ...fromProgress,
        ...fromLessons,
        lesson_id: copyLessonIdOf(fromProgress) || copyLessonIdOf(fromLessons),
        title: fromLessons.title || fromProgress.title,
        image_path: fromLessons.image_path || fromProgress.image_path,
      };
    }
    return fromProgress || fromLessons || null;
  }, [
    lessonsQuery.data,
    marathonLessonId,
    progressQuery.data?.lessons,
  ]);

  const copyId = copyLessonIdOf(marathonLesson);
  const copyIdText = copyId ? parseRouteId(copyId) : null;
  const { exList, getExList } = useExList(copyId || undefined);
  const studentId = Number(participant?.student_id || 0);

  const progressRow =
    localProgress ||
    (progressRowOf(
      progressQuery.data?.progress || [],
      participantId,
      marathonLessonId,
    ) as TMarathonProgressRow | null);
  const status = marathonReviewStatusOf(progressRow);

  useEffect(() => {
    setLocalProgress(null);
  }, [marathonId, marathonLessonId, participantId]);

  useEffect(() => {
    if (!enabled || !copyIdText || !studentId) return;
    void getLesson(copyIdText);
    void getExList(copyId);
  }, [copyId, copyIdText, enabled, getExList, getLesson, studentId]);

  const review = async (approved: boolean) => {
    if (!participantId || !marathonLessonId) return;
    if (status === "idle") return;
    if (approved && status === "approved") return;
    if (approved) setAcceptBusy(true);
    else setRejectBusy(true);
    try {
      const data = await mutations.reviewLesson.mutateAsync({
        participantId,
        marathonLessonId,
        approved,
      });
      const nextProgress = (data?.progress || null) as TMarathonProgressRow | null;
      if (nextProgress) {
        setLocalProgress(nextProgress);
      } else {
        setLocalProgress({
          participant_id: participantId,
          marathon_lesson_id: marathonLessonId,
          submitted_at: progressRow?.submitted_at || new Date().toISOString(),
          approved_at: approved ? new Date().toISOString() : null,
          rejected_at: approved ? null : new Date().toISOString(),
          completed: approved ? 1 : 0,
        });
      }
      toast.success(approved ? "Урок принят" : "Урок отклонён");
      void progressQuery.refetch();
    } catch {
      // checkResponse already toasted; keep the previous status.
    } finally {
      setAcceptBusy(false);
      setRejectBusy(false);
    }
  };

  const errorShell = (message: ReactNode) => (
    <main className="bg-white">
      <ContentWrapper>
        <div className="h-6" />
        <Button
          as={Link}
          href={backHref}
          variant="light"
          className="font-bold text-brand-violet"
        >
          <T k="marathons.backToReview" defaultText="К проверке" />
        </Button>
        <div className="mx-auto flex min-h-[40vh] w-full max-w-[520px] flex-col items-center justify-center gap-4 py-10 text-center">
          <p className="text-default-600">{message}</p>
          <Button as={Link} href={backHref} color="primary">
            <T k="marathons.backToReview" defaultText="К проверке" />
          </Button>
        </div>
      </ContentWrapper>
    </main>
  );

  if (
    authIsLoading ||
    (enabled &&
      (marathonQuery.isLoading ||
        progressQuery.isLoading ||
        lessonsQuery.isLoading))
  ) {
    return (
      <main className="bg-white">
        <ContentWrapper>
          <div className="flex h-[400px] items-center justify-center">
            <Image src={Dino.src} alt="" width={120} height={120} />
          </div>
        </ContentWrapper>
      </main>
    );
  }

  if (!isTeacher) {
    return errorShell(
      <T
        k="marathons.teachersOnly"
        defaultText="Раздел марафонов доступен учителю"
      />,
    );
  }

  if (!marathonId || !participantId || !marathonLessonId) {
    return errorShell(
      <T
        k="marathons.reviewInvalidRoute"
        defaultText="Некорректная ссылка проверки урока"
      />,
    );
  }

  if (!marathonQuery.data) {
    return errorShell(
      <T
        k="marathons.reviewMarathonMissing"
        defaultText="Марафон не найден или недоступен"
      />,
    );
  }

  if (!participant) {
    return errorShell(
      <T
        k="marathons.reviewParticipantMissing"
        defaultText="Участник не найден в этом марафоне"
      />,
    );
  }

  if (!studentId) {
    return errorShell(
      <T
        k="marathons.reviewStudentMissing"
        defaultText="У участника нет ученической записи. Открыть ответы нельзя."
      />,
    );
  }

  if (!marathonLesson || !copyId) {
    return errorShell(
      <T
        k="marathons.reviewLessonMissing"
        defaultText="Урок марафона не найден"
      />,
    );
  }

  const participantLabel =
    participant.email || participant.name || `#${participant.id}`;
  const isApproved = status === "approved";
  const reviewDisabled = status === "idle" || acceptBusy || rejectBusy;

  return (
    <main className="bg-white">
      <ContentWrapper>
        <div className="h-6" />
        <Button
          as={Link}
          href={backHref}
          variant="light"
          className="font-bold text-brand-violet"
        >
          <T k="marathons.backToReview" defaultText="К проверке" />
        </Button>
        <div
          className="relative mx-auto mt-4 box-border w-full max-w-[1160px] rounded-[20px] bg-white p-3 sm:p-5 md:p-8"
          id="lessonContentWrapper"
        >
          <p className="text-center text-sm text-default-500">
            {participantLabel}
            {" · "}
            <T
              k={`marathons.review.${status}`}
              defaultText={statusText(status)}
            />
          </p>
          <h1 className="break-words text-center text-[26px] font-bold text-primary sm:text-[32px]">
            {lesson?.title || marathonLesson.title}
          </h1>
          {!!lesson?.description && (
            <h2 className="mx-auto mt-3 max-w-[800px] whitespace-pre-line text-center text-base">
              {lesson.description}
            </h2>
          )}
          {!!lesson?.image_path && (
            <div className="my-8 w-full">
              <Zoom>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getImageUrl(lesson.image_path)}
                  className="mx-auto block h-auto max-h-[min(55vh,400px)] max-w-full object-contain"
                  alt=""
                />
              </Zoom>
            </div>
          )}
          <EditorLessonIdProvider lessonId={copyId}>
            <ExList
              list={exList}
              isView
              activeStudentId={studentId}
              is2easy={lesson?.user_id === 1}
              isAdmin={false}
              isPresentationMode={false}
              onPressCreate={VIEW_NOOP}
              onSuccessCreate={VIEW_NOOP}
              onPressDelete={VIEW_NOOP}
              onPressEdit={VIEW_NOOP}
              changeSortIndex={VIEW_ASYNC_NOOP}
              onChangeIsVisible={VIEW_NOOP}
            />
          </EditorLessonIdProvider>
          <div className="mt-8 flex flex-col items-center gap-3">
            {isApproved ? (
              <p className="text-sm text-default-500">
                <T k="marathons.review.approved" defaultText="Принято" />
              </p>
            ) : (
              <Button
                color="primary"
                isLoading={acceptBusy}
                isDisabled={reviewDisabled}
                onPress={() => void review(true)}
              >
                <T k="marathons.acceptLesson" defaultText="Принять урок" />
              </Button>
            )}
            <Button
              color="danger"
              variant="bordered"
              isLoading={rejectBusy}
              isDisabled={reviewDisabled || status === "rejected"}
              onPress={() => void review(false)}
            >
              <T k="marathons.reject" defaultText="Отклонить" />
            </Button>
            {status === "idle" && (
              <p className="text-sm text-default-500">
                <T
                  k="marathons.reviewIdleHint"
                  defaultText="Урок ещё не отправлен. Принять или отклонить пока нельзя."
                />
              </p>
            )}
          </div>
        </div>
        <div className="h-16" />
      </ContentWrapper>
    </main>
  );
}
