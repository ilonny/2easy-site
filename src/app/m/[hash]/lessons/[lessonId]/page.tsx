"use client";

import { fetchGet, fetchPostJson } from "@/api";
import { LessonDictionaryButton } from "@/app/dictionary/components/DictionaryButtons";
import { DictionarySelectionWidget } from "@/app/dictionary/components/DictionarySelectionWidget";
import {
  LessonDictionaryHandle,
  LessonDictionaryLayer,
} from "@/app/dictionary/components/LessonDictionaryLayer";
import { ExList } from "@/app/editor/components/view/ExList";
import { getImageUrl } from "@/app/editor/helpers";
import { EditorLessonIdProvider } from "@/app/editor/hooks/useEditorLessonId";
import { useExList } from "@/app/editor/hooks/useExList";
import { LessonFloatingTools } from "@/app/lessons/components/LessonFloatingTools";
import { useLessons } from "@/app/lessons/hooks/useLessons";
import { MarathonCover } from "@/app/marathons/components/MarathonCover";
import { marathonApi } from "@/app/marathons/lib/apiPaths";
import { marathonCabinetPath } from "@/app/marathons/lib/paths";
import {
  isLessonLocked,
  lessonIdOf,
  lockReasonText,
  marathonLessonRowId,
  unwrapList,
  unwrapMarathon,
} from "@/app/marathons/lib/settings";
import type { TMarathonLesson } from "@/app/marathons/lib/types";
import { AuthContext } from "@/auth";
import { ContentWrapper } from "@/components";
import { T } from "@/i18n/T";
import { parseRouteId, parseRouteIdNumber } from "@/utils/parseRouteId";
import { Button } from "@nextui-org/react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import Zoom from "react-medium-image-zoom";
import "react-medium-image-zoom/dist/styles.css";
import { isMarathonSessionProfile, readMarathonHash } from "../../../lib/session";

const VIEW_NOOP = () => {};
const VIEW_ASYNC_NOOP = async () => {};

export default function MarathonLessonPlayerPage() {
  const params = useParams() as { hash: string; lessonId: string };
  const hash = decodeURIComponent(String(params.hash || ""));
  const lessonId = parseRouteId(params.lessonId);
  const lessonIdNum = parseRouteIdNumber(params.lessonId);
  const router = useRouter();
  const { profile, authIsLoading } = useContext(AuthContext);
  const sessionHash = readMarathonHash(profile as { marathonHash?: string });
  const loggedIntoThis =
    Boolean(profile?.isStudent) &&
    isMarathonSessionProfile(profile) &&
    sessionHash === hash &&
    Boolean(hash);
  const { lesson, getLesson } = useLessons();
  const { exList, getExList } = useExList(lessonIdNum ?? undefined);
  const dictionaryRef = useRef<LessonDictionaryHandle>(null);
  const playableCopyId = lessonIdNum ?? undefined;
  const [locked, setLocked] = useState(false);
  const [lockReason, setLockReason] = useState("");
  const [marathonLessonId, setMarathonLessonId] = useState(0);
  const [submitBusy, setSubmitBusy] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [rowTitle, setRowTitle] = useState("");
  const [rowCover, setRowCover] = useState("");
  const [marathonTitle, setMarathonTitle] = useState("");
  const [marathonCover, setMarathonCover] = useState("");

  useEffect(() => {
    if (authIsLoading) return;
    if (!loggedIntoThis) {
      router.replace(marathonCabinetPath(hash));
    }
  }, [authIsLoading, hash, loggedIntoThis, router]);

  const handleAddWordSelection = useCallback((selection: string) => {
    dictionaryRef.current?.openAddWord(selection);
  }, []);

  const handleOpenDictionary = useCallback(() => {
    dictionaryRef.current?.openDictionary();
  }, []);

  useEffect(() => {
    if (!hash || !lessonIdNum) return;
    let cancelled = false;
    void (async () => {
      const res = await fetchGet({
        path: marathonApi.publicLessons(hash),
        isSecure: true,
      });
      const data = await res.json();
      const lessons = unwrapList<TMarathonLesson>(data, [
        "lessons",
        "list",
        "data",
      ]);
      const row = lessons.find((item) => lessonIdOf(item) === lessonIdNum);
      if (!cancelled) {
        setLocked(row ? isLessonLocked(row) : false);
        setLockReason(String(row?.lock_reason || ""));
        setMarathonLessonId(row ? marathonLessonRowId(row) : 0);
        setSubmitted(Boolean(row?.submitted));
        setCompleted(
          row?.completed === true ||
            Number(row?.completed) === 1 ||
            Boolean(row?.approved),
        );
        setRejected(Boolean(row?.rejected));
        setRowTitle(String(row?.title || ""));
        setRowCover(String(row?.image_path || ""));
      }
      const publicRes = await fetchGet({ path: marathonApi.public(hash) });
      const publicData = await publicRes.json();
      const marathon = unwrapMarathon(publicData) || publicData;
      if (!cancelled) {
        setMarathonTitle(String(marathon?.title || ""));
        setMarathonCover(String(marathon?.cover || marathon?.image_path || ""));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hash, lessonIdNum]);

  useEffect(() => {
    if (!lessonId || locked) return;
    void getLesson(lessonId, profile?.studentId);
    void getExList();
  }, [getExList, getLesson, lessonId, locked, profile?.studentId]);

  const submitLesson = async () => {
    const submitId = marathonLessonId || lessonIdNum;
    if (!submitId) return;
    setSubmitBusy(true);
    try {
      const res = await fetchPostJson({
        path: marathonApi.publicLessonSubmit(hash, submitId),
        isSecure: true,
        data: {},
      });
      const data = await res.json();
      if (data?.success) {
        setSubmitted(true);
        setRejected(false);
        setCompleted(!data?.teacher_review);
        toast.success(
          data?.teacher_review
            ? "Урок отправлен на проверку"
            : "Урок засчитан",
        );
      } else {
        toast.error(data?.message || "Не удалось отправить урок");
        if (data?.lock_reason) {
          setLocked(true);
          setLockReason(String(data.lock_reason));
        }
      }
    } catch {
      toast.error("Не удалось отправить урок");
    } finally {
      setSubmitBusy(false);
    }
  };

  if (locked) {
    return (
      <main className="bg-white">
        <ContentWrapper>
          <div className="mx-auto flex min-h-[50vh] w-full max-w-[520px] flex-col items-center justify-center gap-4 py-10 text-center">
            <MarathonCover
              src={rowCover || marathonCover}
              className="h-[160px] w-full rounded-[20px] object-cover"
            />
            {!!marathonTitle && (
              <p className="text-sm text-default-500">{marathonTitle}</p>
            )}
            <h1 className="text-2xl font-bold">
              {rowTitle || (
                <T
                  k="marathons.lockedLessonTitle"
                  defaultText="Урок пока закрыт"
                />
              )}
            </h1>
            <p className="text-default-600">
              <T
                k={`marathons.lock.${lockReason || "closed"}`}
                defaultText={lockReasonText(lockReason) || "Этот урок пока закрыт"}
              />
            </p>
            <Button as={Link} href={marathonCabinetPath(hash)} color="primary">
              <T k="marathons.backToCabinet" defaultText="К списку уроков" />
            </Button>
          </div>
        </ContentWrapper>
      </main>
    );
  }

  return (
    <main className="bg-white">
      <ContentWrapper>
        <div className="h-6" />
        <Button
          as={Link}
          href={marathonCabinetPath(hash)}
          variant="light"
          className="font-bold text-brand-violet"
        >
          <T k="marathons.backToCabinet" defaultText="К списку уроков" />
        </Button>
        <div
          className="relative mx-auto mt-4 box-border w-full max-w-[1160px] rounded-[20px] bg-white p-3 sm:p-5 md:p-8"
          id="lessonContentWrapper"
        >
          <h1 className="break-words text-center text-[26px] font-bold text-primary sm:text-[32px]">
            {lesson?.title}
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
          <EditorLessonIdProvider lessonId={lessonIdNum ?? lessonId}>
            <ExList
              list={exList}
              isView
              activeStudentId={Number(profile?.studentId || 0)}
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
          {loggedIntoThis && (
            <DictionarySelectionWidget
              wrapperId="lessonContentWrapper"
              onAddSelection={handleAddWordSelection}
            />
          )}
          <div className="mt-8 flex flex-col items-center gap-3">
            {completed && (
              <p className="text-sm text-default-500">
                <T k="marathons.lessonCompleted" defaultText="Урок пройден" />
              </p>
            )}
            {!completed && submitted && !rejected && (
              <p className="text-sm text-default-500">
                <T
                  k="marathons.alreadySubmitted"
                  defaultText="Урок уже отправлен"
                />
              </p>
            )}
            {rejected && !completed && (
              <p className="text-sm text-danger">
                <T
                  k="marathons.lessonRejected"
                  defaultText="Работа отклонена. Можно отправить снова"
                />
              </p>
            )}
            {!completed && (!submitted || rejected) && (
              <Button
                color="primary"
                isLoading={submitBusy}
                onPress={() => void submitLesson()}
              >
                <T k="marathons.submitLesson" defaultText="Отправить урок" />
              </Button>
            )}
            {!completed && submitted && !rejected && (
              <Button
                variant="bordered"
                isLoading={submitBusy}
                onPress={() => void submitLesson()}
              >
                <T k="marathons.submitAgain" defaultText="Отправить снова" />
              </Button>
            )}
          </div>
        </div>
        {loggedIntoThis && (
          <div className="relative">
            <LessonFloatingTools>
              <LessonDictionaryButton onClick={handleOpenDictionary} />
            </LessonFloatingTools>
          </div>
        )}
        <div className="h-16" />
      </ContentWrapper>
      {loggedIntoThis && playableCopyId ? (
        <LessonDictionaryLayer
          ref={dictionaryRef}
          lessonId={playableCopyId}
          source={{ kind: "marathon", hash }}
        />
      ) : null}
    </main>
  );
}
