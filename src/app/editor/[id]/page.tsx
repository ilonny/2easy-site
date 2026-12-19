/* eslint-disable @next/next/no-img-element */
"use client";

import { useLessons } from "@/app/lessons/hooks/useLessons";
import { ContentWrapper } from "@/components";
import {
  Button,
  Card,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
} from "@nextui-org/react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  brandDangerBtnClassName,
  brandModalClassNames,
  brandPrimaryBtnClassName,
} from "@/components/brandUi";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CreateExButton } from "../components/create/CreateExButton";
import { ChooseTemplateModal } from "../components/create/ChooseTemplateModal";
import { TTemplate } from "../components/create/ChooseTemplateModal/templates";
import { EditorRootModal } from "../components/editor/EditorRootModal";
import { useExList } from "../hooks/useExList";
import { ExList } from "../components/view/ExList";
import { ImageDrawSessionProvider } from "../components/view/ImageDraw/sessionContext";
import { checkResponse, fetchGet, fetchPostJson } from "@/api";
import Zoom from "react-medium-image-zoom";
import "react-medium-image-zoom/dist/styles.css";
import { withLogin } from "@/auth/hooks/withLogin";
import { StartLessonButton } from "@/app/lessons/components/StartLessonButton";
import { useCheckSubscription, useRedirectIfLessonLockedOnTrial, useTeacherPlan } from "@/app/subscription/helpers";
import { schoolHomePath } from "@/app/school/lib/schoolTab";
import { EditorContext } from "../context";
import { AuthContext } from "@/auth";
import EditIcon from "@/assets/icons/edit_blue.svg";
import Image from "next/image";
import { EditLessonModalForm } from "@/app/lessons/components/EditLessonModalForm";
import styles from "../components/view/ExList/style.module.css";
import createExStyles from "../components/create/CreateExButton/styles.module.css";
import { getImageUrl } from "../helpers";
import { ShareLessonLink } from "../components/ShareLessonLink";
import { CreateHomeworkModal } from "@/app/lessons/components/CreateHomeworkModal";
import { AddExercisesFromLessonModal } from "../components/AddExercisesFromLessonModal";
import { LessonModeBanner } from "@/app/lessons/components/LessonModeBanner";
import { T } from "@/i18n/T";
import i18n from "@/i18n/config";
import { parseRouteId } from "@/utils/parseRouteId";
import { EditorAiAssistModal } from "../components/EditorAiAssistModal";
import { useCatalogWorkspace } from "@/app/school/lib/catalogWorkspace";
import { safeInternalPath, withReturnTo } from "../lib/editorBack";

export default function EditorPage() {
  withLogin();
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const lessonId = parseRouteId(params?.id);
  const contextStudentId = Number(searchParams?.get("student_id") || 0) || 0;
  const returnTo = safeInternalPath(searchParams?.get("returnTo"));
  const backHref = returnTo || "/lesson_plans";
  const { profile } = useContext(AuthContext);
  const catalogWorkspace = useCatalogWorkspace();
  const workspaceKey = `${catalogWorkspace.workspaceScope || ""}:${
    catalogWorkspace.schoolId || ""
  }:${catalogWorkspace.teacherUserId || ""}`;
  const { lesson, getLesson } = useLessons();
  const { exList, getExList, changeSortIndex, deleteEx } =
    useExList(lessonId ?? undefined);
  const [contextStudent, setContextStudent] = useState<{
    name?: string;
    email?: string;
  } | null>(null);
  const [isPersonalHomework, setIsPersonalHomework] = useState(false);
  const [exCreateTemplateModal, setExCreateTemplateModal] = useState(false);
  const [editorModal, setEditorModal] = useState(false);
  const [chosenTemplate, setChosenTemplate] = useState<TTemplate | null>(null);
  const [chosenExToEdit, setChosenExToEdit] = useState<{
    id?: number;
    type?: string;
    sortIndex?: number;
    [key: string]: unknown;
  } | null>(null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deleteId, setDeleteId] = useState<number | undefined>();
  const [currentSortIndexToShift, setCurrentSortIndexToShift] = useState<
    number | undefined
  >();

  const { checkSubscription } = useCheckSubscription();

  const { scrollToExId, setScrollToExId } = useContext(EditorContext);
  const exListRef = useRef([]);
  const getLessonRef = useRef(getLesson);
  const getExListRef = useRef(getExList);
  getLessonRef.current = getLesson;
  getExListRef.current = getExList;
  const isLockedOnTrial = useRedirectIfLessonLockedOnTrial(lesson);
  const { schoolOnly } = useTeacherPlan();

  useEffect(() => {
    if (!exListRef.current.length) {
      exListRef.current = exList;
      return;
    }

    if (exList?.length > exListRef?.current?.length) {
      const oldExIds = exListRef?.current?.map((ex) => ex.id);

      const newId = exList.find((ex) => !oldExIds.includes(ex.id))?.id;
      if (newId) {
        const el = document.getElementById(`ex-${newId}`);
        el?.scrollIntoView();
      }
    }
    exListRef.current = exList;
    // if (scrollToExId) {
    //   //
    //   const el = document.getElementById(`ex-${scrollToExId}`);
    //   el?.scrollIntoView();
    //   window.setTimeout(() => {
    //     setScrollToExId(undefined);
    //   }, 1000);
    // }
  }, [scrollToExId, exList, setScrollToExId]);

  useEffect(() => {
    if (!lessonId) return;
    void getLessonRef.current(lessonId);
    void getExListRef.current();
  }, [lessonId, workspaceKey]);

  useEffect(() => {
    if (!contextStudentId) {
      setContextStudent(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetchGet({
          path: `/student-info?id=${contextStudentId}`,
          isSecure: true,
        });
        const json = await res?.json();
        if (cancelled || !json?.success) return;
        setContextStudent({
          name: json.name || json["student.name"],
          email: json.email || json["student.email"],
        });
      } catch {
        if (!cancelled) setContextStudent(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [contextStudentId]);

  // Student-scoped homework edit must land on a personal copy (fork shared template).
  useEffect(() => {
    if (!contextStudentId || !lessonId || !lesson?.lesson_id_homework) {
      setIsPersonalHomework(false);
      return;
    }

    let cancelled = false;
    const parentLessonId = Number(lesson.lesson_id_homework);
    const currentId = Number(lessonId);

    void (async () => {
      try {
        const resolveRes = await fetchPostJson({
          path: "/lessons/homework/resolve-for-student",
          isSecure: true,
          data: {
            lesson_id: parentLessonId,
            student_id: contextStudentId,
          },
        });
        const resolveData = await resolveRes?.json();
        if (cancelled) return;

        if (
          resolveData?.has_individual_homework &&
          Number(resolveData?.homework_lesson_id) > 0
        ) {
          const personalId = Number(resolveData.homework_lesson_id);
          setIsPersonalHomework(true);
          if (personalId !== currentId) {
            router.replace(
              withReturnTo(
                `/editor/${personalId}?student_id=${contextStudentId}`,
                safeInternalPath(searchParams?.get("returnTo")),
              ),
            );
          }
          return;
        }

        const createRes = await fetchPostJson({
          path: "/lessons/homework/get-or-create-for-student",
          isSecure: true,
          data: {
            lesson_id: parentLessonId,
            student_id: contextStudentId,
          },
        });
        const createData = await createRes?.json();
        if (cancelled) return;
        const personalId = Number(createData?.homework_lesson_id || 0);
        if (personalId > 0) {
          setIsPersonalHomework(true);
          if (personalId !== currentId) {
            router.replace(
              withReturnTo(
                `/editor/${personalId}?student_id=${contextStudentId}`,
                safeInternalPath(searchParams?.get("returnTo")),
              ),
            );
          }
        }
      } catch {
        if (!cancelled) setIsPersonalHomework(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [
    contextStudentId,
    lesson?.lesson_id_homework,
    lessonId,
    router,
    searchParams,
  ]);

  const onChooseTemplate = useCallback((template: TTemplate) => {
    setExCreateTemplateModal(false);
    setChosenTemplate(template);
    setEditorModal(true);
  }, []);

  const onPressCreate = useCallback(
    (sortIndexToShift?: number | null) => {
      if (checkSubscription()) {
        // null/undefined = append after last (caller should pass last.sortIndex).
        // Never keep a stale insert-between index from a previous "+" click.
        setCurrentSortIndexToShift(
          sortIndexToShift == null ? undefined : Number(sortIndexToShift),
        );
        setChosenTemplate(null);
        setExCreateTemplateModal(true);
        setChosenExToEdit(null);
      }
    },
    [checkSubscription],
  );

  const onSuccessCreate = useCallback(
    (ex_id: number) => {
      setChosenTemplate(null);
      setExCreateTemplateModal(false);
      setEditorModal(false);
      setScrollToExId(ex_id);
      getExList();
    },
    [getExList, setScrollToExId],
  );

  const onPressEditEx = useCallback(
    (ex) => {
      if (checkSubscription()) {
        setChosenTemplate(null);
        setChosenExToEdit({
          ...ex.data,
          id: ex.id,
          type: ex.type,
          sortIndex: ex.sortIndex,
        });
        window.location.hash = `ex-${ex.id}`;
        setEditorModal(true);
      }
    },
    [checkSubscription],
  );

  const onChangeSort = useCallback(
    async (exId: number, newIndex: number) => {
      if (checkSubscription()) {
        await changeSortIndex(exId, newIndex);
        getExList();
      }
    },
    [changeSortIndex, getExList, checkSubscription],
  );

  const onPressDelete = useCallback(
    (exId: number) => {
      if (checkSubscription()) {
        setDeleteId(exId);
        setDeleteModal(true);
      }
    },
    [checkSubscription],
  );

  const onChangeIsVisible = useCallback(() => {
    if (checkSubscription()) {
      getExList();
    }
  }, [getExList, checkSubscription]);

  /** Next free index when creating without currentSortIndexToShift. */
  const lastSortIndex = useMemo(() => {
    if (!exList.length) return 0;
    const last = Number(exList[exList.length - 1]?.sortIndex);
    return (Number.isFinite(last) ? last : exList.length - 1) + 1;
  }, [exList]);

  const is2easy = lesson?.user_id === 1;
  const isAdmin =
    Number(profile?.id) === 1 || Number(profile?.role_id) === 1;

  const showCreateExBtn = useMemo(() => {
    if (
      profile.id !== 18 &&
      lesson?.user_id === 18 &&
      lesson?.course_id === "92"
    ) {
      return false;
    }
    if (is2easy) {
      return isAdmin;
    }
    return true;
  }, [is2easy, isAdmin, lesson?.course_id, lesson?.user_id, profile.id]);

  const canEditWithAi = useMemo(() => {
    if (!lesson || !profile?.id) return false;
    const isOwner =
      Number(profile.id) === Number(lesson.user_id) ||
      Boolean(lesson.is_my_lesson);
    if (is2easy) return isAdmin;
    return isOwner;
  }, [lesson, profile?.id, is2easy, isAdmin]);

  const [editIsVisible, setEditIsVisible] = useState(false);
  const [homeworkModalVisible, setHomeworkModalVisible] = useState(false);
  const [addFromLessonVisible, setAddFromLessonVisible] = useState(false);

  const onPressEdit = useCallback(() => {
    setEditIsVisible(true);
  }, []);

  if (isLockedOnTrial) {
    return (
      <main className="bg-white">
        <ContentWrapper>
          <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 px-4 text-center">
            <p className="text-lg font-bold tracking-brand text-brand-black">
              <T
                k={
                  schoolOnly
                    ? "lessons.schoolTrialLimitTitle"
                    : "subscriptionStatus.subscribeToContinue"
                }
              />
            </p>
            {schoolOnly ? (
              <p className="max-w-[420px] text-sm leading-relaxed text-brand-black">
                <T k="lessons.schoolTrialLimitBody" />
              </p>
            ) : null}
            <a
              href={schoolOnly ? schoolHomePath("materials") : "/subscription"}
              className="font-bold tracking-brand text-brand-violet underline"
            >
              <T k={schoolOnly ? "hero.goToLessons" : "profile.personalCabinet"} />
            </a>
          </div>
        </ContentWrapper>
      </main>
    );
  }

  return (
    <main className="bg-white">
      <ContentWrapper>
        <div className="w-full min-w-0">
          <div className="h-8 md:h-10 lg:h-14" />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="max-w-full min-w-0 overflow-x-auto pb-0.5 [-webkit-overflow-scrolling:touch]">
              <Link
                href={backHref}
                className="text-sm font-bold tracking-brand text-brand-violet hover:opacity-80"
              >
                ← <T k="editor.myLessons" />
              </Link>
            </div>
            {lesson?.user_id === profile?.id && !lesson?.lesson_id_homework && (
              <ShareLessonLink />
            )}
          </div>
        </div>
        <div className="h-5 md:h-6 lg:h-10" />
        <div className="mx-auto w-full rounded-[20px] bg-white p-3 sm:p-4 md:p-6 lg:max-w-[1160px] lg:rounded-[30px] lg:p-10">
          {lesson?.user_id === profile?.id && (
            <div className="mb-4 sm:mb-5">
              <LessonModeBanner
                mode={
                  lesson?.lesson_id_homework ? "homework-edit" : "lesson-edit"
                }
                studentName={contextStudent?.name}
                studentEmail={contextStudent?.email}
                isPersonalHomework={
                  !!lesson?.lesson_id_homework && isPersonalHomework
                }
                actions={
                  !!lesson?.lesson_id_homework ? (
                    <Link
                      href={withReturnTo(
                        `/editor/${lesson.lesson_id_homework}`,
                        returnTo,
                      )}
                      className="font-bold tracking-brand text-brand-violet"
                    >
                      <Button
                        variant="bordered"
                        color="primary"
                        className="min-h-10 font-bold tracking-brand"
                      >
                        <T k="lessons.toLesson" defaultText="К уроку" />
                      </Button>
                    </Link>
                  ) : undefined
                }
              />
            </div>
          )}
          {/* Sticky CTA must sit in the tall card, not inside the short banner. */}
          {lesson?.user_id === profile?.id &&
            (lesson?.lesson_id_homework ? (
              <StartLessonButton lesson={lesson} mode="homeworkCheck" />
            ) : (
              <StartLessonButton lesson={lesson} />
            ))}
          {lesson &&
            lesson.user_id !== profile?.id &&
            !lesson.lesson_id_homework && (
              <StartLessonButton lesson={lesson} />
            )}
          <div
            className={`${styles["wrapper"]} relative pt-12 sm:pt-14 md:pt-[52px] lg:pt-0 common_info relative group`}
          >
            {" "}
            {/* Добавляем класс 'group' сюда */}
            <div className="w-full px-1 text-[22px] leading-tight sm:text-[28px] md:text-[32px] lg:px-14 lg:text-[44px]">
              <h1 className="text-center font-bold tracking-brand text-primary">
                {lesson?.title}
              </h1>
            </div>
            {!!lesson?.description && (
              <h2
                className="text-center font-medium max-w-[800px] mx-auto px-2 text-base sm:text-lg md:text-xl lg:text-[20px] [white-space:break-spaces]"
              >
                {lesson?.description}
              </h2>
            )}
            <div className="h-4 md:h-6 lg:h-8"></div>
            {!!lesson?.image_path && (
              <Zoom>
                <img
                  src={getImageUrl(lesson.image_path)}
                  className="w-full h-auto max-h-[220px] sm:max-h-[300px] md:max-h-[360px] lg:max-h-[400px] object-contain mx-auto mb-6 sm:mb-6 md:mb-8 lg:mb-[60px]"
                  alt=""
                />
              </Zoom>
            )}
            {!!lesson?.is_my_lesson && (
              <div
                onClick={() => onPressEdit()}
                className="edit-btn absolute top-[10px] left-[10px] cursor-pointer opacity-0 group-hover:opacity-100 transition-opacity duration-250 ease-in-out"
              >
                <Image src={EditIcon} alt="edit" style={{ fill: "blue" }} />
                <div className="h-2"></div>
                <p className="text-center text-xs font-bold tracking-brand text-brand-violet">
                  <T k="editor.editShort" />
                </p>
              </div>
            )}
          </div>

          <div className="h-4 md:h-6 lg:h-8"></div>
          <ImageDrawSessionProvider
            sessionId={0}
            isHomework={!!lesson?.lesson_id_homework}
            activeStudentId={contextStudentId}
          >
          <ExList
            list={exList}
            onPressEdit={onPressEditEx}
            changeSortIndex={onChangeSort}
            onPressDelete={onPressDelete}
            onChangeIsVisible={onChangeIsVisible}
            onPressCreate={onPressCreate}
            onSuccessCreate={onSuccessCreate}
            is2easy={is2easy}
            isAdmin={isAdmin}
            activeStudentId={contextStudentId}
            isView={!!lesson?.lesson_id_homework}
          />
          </ImageDrawSessionProvider>
          <div className="h-6 md:h-8 lg:h-10" />
          <div className="h-6 md:h-8 lg:h-10" />
          {showCreateExBtn ? (
            <>
              <Card radius="none" shadow="none">
                <CreateExButton
                  onPress={() =>
                    onPressCreate(
                      exList.length
                        ? Number(exList[exList.length - 1]?.sortIndex)
                        : undefined,
                    )
                  }
                  onSuccessCreate={onSuccessCreate}
                  lesson_id={params.id}
                  currentSortIndexToShift={
                    exList[exList.length - 1]?.sortIndex || 0
                  }
                />
              </Card>
              {lesson?.user_id === profile?.id &&
                !!lesson?.lesson_id_homework && (
                  <Card
                    radius="lg"
                    shadow="none"
                    className={`${createExStyles.wrapper} mt-3 flex min-h-[140px] items-center justify-center p-4 sm:mt-4 sm:min-h-[160px] sm:p-5 lg:h-[180px]`}
                  >
                    <Button
                      size="lg"
                      variant="bordered"
                      color="primary"
                      className="w-full max-w-[310px] min-w-0 lg:min-w-[310px]"
                      onClick={() => setAddFromLessonVisible(true)}
                    >
                      <T k="editor.addTasksFromLesson" />
                    </Button>
                  </Card>
                )}
              {lesson?.user_id === profile?.id &&
                !lesson?.lesson_id_homework && (
                  <Card
                    radius="lg"
                    shadow="none"
                    className={`${createExStyles.wrapper} p-4 sm:p-5 min-h-[140px] sm:min-h-[160px] lg:h-[180px] items-center justify-center mt-3 sm:mt-4`}
                  >
                    <Button
                      size="lg"
                      variant="bordered"
                      color="primary"
                      className="w-full max-w-[310px] min-w-0 lg:min-w-[310px]"
                      onClick={() => {
                        if (lesson?.homework_lesson_id) {
                          window.location.href = withReturnTo(
                            `/editor/${lesson.homework_lesson_id}`,
                            returnTo,
                          );
                          return;
                        }
                        setHomeworkModalVisible(true);
                      }}
                    >
                      {lesson?.homework_lesson_id
                        ? "Homework"
                        : <T k="lessons.createSharedHomework" />}
                    </Button>
                  </Card>
                )}
              <div className="h-6 md:h-8 lg:h-10" />
              <div className="h-6 md:h-8 lg:h-10" />
            </>
          ) : (
            <div className="justify-center flex">
              <Button
                size="lg"
                color="primary"
                onClick={async () => {
                  const res = await fetchPostJson({
                    path: "/lessons/copy",
                    isSecure: true,
                    data: {
                      lesson_id: params.id,
                    },
                  });
                  const data = await res.json();
                  checkResponse(data);
                  window.location.pathname = `/editor/${data.id}`;
                }}
              >
                <T k="lessons.addToMyLessons" />
              </Button>
            </div>
          )}
        </div>
        <div className="h-6 md:h-8 lg:h-10" />
        <div className="h-6 md:h-8 lg:h-10" />
        {profile?.login === "lessons@2easy.com" && (
          <div className="flex justify-center pb-[max(5rem,calc(3rem+env(safe-area-inset-bottom,0px)))] sm:pb-20">
            <Button
              size="lg"
              color="primary"
              onClick={async () => {
                if (!window?.confirm(i18n.t("lessons.confirmPublishLesson"))) {
                  return;
                }
                const res = await fetchPostJson({
                  path: "/lessons/release",
                  isSecure: true,
                  data: {
                    lesson_id: params.id,
                  },
                });
                const data = await res.json();
                checkResponse(data);
                window.location.pathname = `/`;
              }}
            >
              <T k="lessons.moveTo2EasyLessons" />
            </Button>
          </div>
        )}
      </ContentWrapper>
      <EditorAiAssistModal
        lessonId={lessonId || ""}
        lesson={lesson}
        exList={exList || []}
        onApplied={() => {
          if (lessonId) getLesson(lessonId);
          getExList();
        }}
        canEdit={canEditWithAi}
      />
      <ChooseTemplateModal
        onChooseTemplate={onChooseTemplate}
        isVisible={exCreateTemplateModal}
        setIsVisible={setExCreateTemplateModal}
      />
      <EditorRootModal
        isVisible={editorModal}
        setIsVisible={setEditorModal}
        type={chosenTemplate?.type}
        onSuccess={onSuccessCreate}
        chosenExToEdit={chosenExToEdit}
        lastSortIndex={lastSortIndex}
        currentSortIndexToShift={currentSortIndexToShift}
        onBack={() => {
          setChosenTemplate(null);
          setEditorModal(false);
          setExCreateTemplateModal(true);
        }}
      />
      <Modal
        size="xl"
        isOpen={deleteModal}
        onClose={() => setDeleteModal(false)}
        classNames={brandModalClassNames}
      >
        <ModalContent>
          <ModalHeader className="justify-center">
            <p className="text-center text-[22px] font-bold tracking-brand text-brand-black">
              <T k="editor.confirmDeleteEx" />
            </p>
          </ModalHeader>
          <ModalBody>
            <Button
              variant="light"
              className={`w-full ${brandDangerBtnClassName}`}
              size="lg"
              onClick={async () => {
                setDeleteModal(false);
                await deleteEx(deleteId);
                getExList();
              }}
            >
              <T k="editor.confirmDelete" />
            </Button>
            <Button
              className={`w-full ${brandPrimaryBtnClassName}`}
              size="lg"
              onClick={() => setDeleteModal(false)}
            >
              <T k="common.cancel" />
            </Button>
          </ModalBody>
        </ModalContent>
      </Modal>
      {!!lesson && (
        <CreateHomeworkModal
          isVisible={homeworkModalVisible}
          setIsVisible={setHomeworkModalVisible}
          lesson={lesson}
          exList={exList}
          onSuccess={() => {
            getExList();
            if (lessonId) getLesson(lessonId);
          }}
        />
      )}
      {!!lesson?.lesson_id_homework && lessonId && (
        <AddExercisesFromLessonModal
          isVisible={addFromLessonVisible}
          setIsVisible={setAddFromLessonVisible}
          homeworkLessonId={Number(lessonId)}
          parentLessonId={Number(lesson.lesson_id_homework)}
          lastSortIndex={Number(exList[exList.length - 1]?.sortIndex || 0)}
          onSuccess={() => {
            getExList();
          }}
        />
      )}
      {!!lesson && (
        <EditLessonModalForm
          isVisible={editIsVisible}
          setIsVisible={setEditIsVisible}
          lesson={lesson}
          key={lesson?.id}
          onSuccess={() => window.location.reload()}
        />
      )}
    </main>
  );
}
