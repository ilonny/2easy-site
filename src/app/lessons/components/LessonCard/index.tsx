"use client";
import {
  FC,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { TLesson } from "../../types";
import { checkResponse, fetchGet, fetchPostJson } from "@/api";
import styles from "./styles.module.css";
import {
  Button,
  Modal,
  ModalBody,
  ModalContent,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Radio,
  RadioGroup,
} from "@nextui-org/react";
import Ellipse from "@/assets/icons/ellipse.svg";
import DeleteIcon from "@/assets/icons/delete.svg";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import Bg from "@/assets/images/create_lesson_bg_card.png";
import { LessonStatus } from "./LessonStatus";
import { AuthContext } from "@/auth";
import { useCheckSubscription, useTeacherPlan } from "@/app/subscription/helpers";
import { writeToLocalStorage } from "@/auth/utils";
import { openHomeworkForStudent } from "../../openHomeworkForStudent";
import LockIcon from "@/assets/icons/lock.svg";
import HeartImage from "@/assets/images/3d-glassy-fuzzy-pink-heart-with-a-happy-face.png";
import { SubscribeTariffs } from "@/subscribe";
import { RegistrationForm } from "@/app/registration";
import Link from "next/link";
import { TCourse } from "@/app/course/hooks/useCourses";
import { getImageUrl } from "@/app/editor/helpers";
import { CreateHomeworkModal } from "../CreateHomeworkModal";
import { CreateIndividualHomeworkModal } from "../CreateIndividualHomeworkModal";
import { T } from "@/i18n/T";
import { LevelIcon, Tag, TTagTone } from "@/components/Tag";
import {
  useCatalogWorkspace,
  withWorkspacePath,
} from "@/app/school/lib/catalogWorkspace";
import {
  courseReturnTo,
  withReturnTo,
} from "@/app/editor/lib/editorBack";

const normalizeLevel = (tag: string) =>
  tag
    .replace(
      /[АВС]/g,
      (letter) => ({ А: "A", В: "B", С: "C" })[letter] ?? letter,
    )
    .replace(/\s+/g, "")
    .replace(/[–—]+|-{2,}/g, "-")
    .replaceAll("[", "")
    .replaceAll("]", "")
    .toUpperCase();

const LEVEL_PATTERN = /^[ABC][12]\+?(-[ABC]?[12]\+?)?$/;

const levelTone = (level: string): TTagTone =>
  level.startsWith("A") ? "green" : level.startsWith("B") ? "mint" : "blue";

const actionBtnClassName =
  "w-full min-h-10 rounded-[14px] text-sm font-medium lg:text-base";
const primaryActionClassName = `${actionBtnClassName} bg-brand-violet text-white`;
const secondaryActionClassName = `${actionBtnClassName} border border-brand-violet/30 bg-white text-brand-violet`;
const wrappingSecondaryActionClassName = `${secondaryActionClassName} !h-auto !min-w-0 !whitespace-normal px-3 py-2 text-center leading-snug`;


type TProps = {
  lesson: TLesson;
  onPressEdit?: (lesson: TLesson) => void;
  onPressDelete?: (lesson: TLesson) => void;
  onPressAttach?: (lesson: TLesson) => void;
  onPressAttachToCourse?: (lesson: TLesson) => void;
  hideAttachButton?: boolean;
  showChangeStatusButton?: boolean;
  changeLessonStatus?: (
    relation_id?: number,
    status?: string,
    lesson_id?: number,
    student_id?: number,
  ) => void;
  deleteLessonRelation?: (relation?: number) => void;
  hideDeleteLessonButton?: boolean;
  showStartLessonButton?: boolean;
  isStudent?: boolean;
  disableClick?: boolean;
  copyLesson?: (lesson_id: number) => Promise<void>;
  isClosed?: boolean;
  isCourses?: boolean;
  currentCourse?: TCourse;
  hideContextMenu?: boolean;
  studentId?: number | string;
  alwaysOpenLessonMode?: boolean;
  onHomeworkCreated?: () => void;
  batchResolveEnabled?: boolean;
  resolvedHw?: { homework_lesson_id?: number; has_individual_homework?: boolean };
  isFolder?: boolean;
  onPressFolder?: (folder: TLesson) => void;
  onMoveToFolder?: (lesson: TLesson) => void;
  dragHandleProps?: Record<string, unknown>;
};

export const LessonCard: FC<TProps> = ({
  lesson,
  onPressEdit,
  onPressDelete,
  onPressAttach,
  hideAttachButton,
  showChangeStatusButton,
  changeLessonStatus,
  hideDeleteLessonButton,
  deleteLessonRelation,
  showStartLessonButton,
  isStudent,
  disableClick,
  copyLesson,
  isClosed,
  isCourses,
  onPressAttachToCourse,
  currentCourse,
  hideContextMenu,
  studentId,
  alwaysOpenLessonMode,
  onHomeworkCreated,
  batchResolveEnabled,
  resolvedHw: resolvedHwProp,
  isFolder,
  onPressFolder,
  onMoveToFolder,
  dragHandleProps,
}) => {
  const [popoverIsOpen, setPopoverIsOpen] = useState(false);
  const router = useRouter();
  const catalogWorkspace = useCatalogWorkspace();
  const go = useCallback(
    (path: string) => router.push(withWorkspacePath(path, catalogWorkspace)),
    [catalogWorkspace, router],
  );
  const goEditor = useCallback(
    (lessonId: string | number, extraQuery?: string) => {
      const base = extraQuery
        ? `/editor/${lessonId}?${extraQuery}`
        : `/editor/${lessonId}`;
      let returnTo = "";
      if (currentCourse?.id) {
        if (typeof window !== "undefined") {
          returnTo = `${window.location.pathname}${window.location.search}`;
        } else {
          returnTo = courseReturnTo(currentCourse.id, {
            studentId,
            isStudent,
          });
        }
      }
      go(withReturnTo(base, returnTo));
    },
    [currentCourse?.id, go, isStudent, studentId],
  );
  const params = useParams();
  const { profile } = useContext(AuthContext);
  const isTeacher =
    Number(profile?.role_id) === 2 || Number(profile?.role_id) === 1;
  const is2easyCourse = Number(currentCourse?.user_id) === 1;
  const isTeacherViewingStudent =
    isTeacher && studentId != null && String(studentId).trim() !== "";
  const showLessonBottomActions =
    !!showStartLessonButton && (!is2easyCourse || isTeacherViewingStudent);
  /** Свой курс в /course/:id без ?student_id — «Начать урок» не показываем. */
  const hideStartLessonForMyCourseWithoutStudent =
    !!currentCourse &&
    !is2easyCourse &&
    String(studentId ?? "").trim() === "";
  const showPrimaryStartLessonButton =
    showLessonBottomActions && !hideStartLessonForMyCourseWithoutStudent;
  const { checkSubscription, hasSubscription } = useCheckSubscription();
  const { schoolOnly } = useTeacherPlan();
  const [lockedModalOpen, setLockedModalOpen] = useState(false);
  const [tryNowModal, setTryNowModal] = useState(false);
  const [regModal, setRegModal] = useState(false);
  const [createHomeworkModalVisible, setCreateHomeworkModalVisible] =
    useState(false);
  const [courseHomeworkModalVisible, setCourseHomeworkModalVisible] =
    useState(false);
  const [courseHomeworkExList, setCourseHomeworkExList] = useState<
    Array<{ id: number; type: string; data?: string; sortIndex?: number }>
  >([]);
  const [courseHomeworkCheck, setCourseHomeworkCheck] = useState<{
    loaded: boolean;
    exists: boolean;
    homeworkId?: number;
  }>({ loaded: false, exists: false });
  const [resolvedHw, setResolvedHw] = useState<{
    homework_lesson_id?: number;
    has_individual_homework?: boolean;
  } | null>(null);

  useEffect(() => {
    if (batchResolveEnabled) {
      setResolvedHw({
        homework_lesson_id: resolvedHwProp.homework_lesson_id,
        has_individual_homework: !!resolvedHwProp.has_individual_homework,
      });
      return;
    }
    if (
      !isTeacher ||
      !studentId ||
      !showLessonBottomActions ||
      isCourses ||
      !lesson?.id
    ) {
      setResolvedHw(null);
      return;
    }
    let cancelled = false;
    (async () => {
      const res = await fetchPostJson({
        path: "/lessons/homework/resolve-for-student",
        isSecure: true,
        data: {
          lesson_id: lesson.id,
          student_id: Number(studentId),
        },
      });
      const data = await res?.json();
      if (cancelled) {
        return;
      }
      if (data?.success) {
        setResolvedHw({
          homework_lesson_id: data.homework_lesson_id,
          has_individual_homework: !!data.has_individual_homework,
        });
      } else {
        setResolvedHw(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    batchResolveEnabled,
    isTeacher,
    studentId,
    showLessonBottomActions,
    isCourses,
    lesson?.id,
    resolvedHwProp?.homework_lesson_id,
    resolvedHwProp?.has_individual_homework,
  ]);

  useEffect(() => {
    if (
      !isTeacher ||
      studentId ||
      !currentCourse ||
      !lesson?.id ||
      !showLessonBottomActions ||
      isCourses
    ) {
      setCourseHomeworkCheck({ loaded: false, exists: false });
      return;
    }
    let cancelled = false;
    fetchPostJson({
      path: "/lessons/homework/check",
      isSecure: true,
      data: { lesson_id: lesson.id },
    })
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) {
          return;
        }
        setCourseHomeworkCheck({
          loaded: true,
          exists: !!data?.exists,
          homeworkId: data?.first_homework_id,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setCourseHomeworkCheck({ loaded: true, exists: false });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [
    isTeacher,
    studentId,
    currentCourse,
    lesson?.id,
    showLessonBottomActions,
    isCourses,
  ]);

  useEffect(() => {
    if (!courseHomeworkModalVisible || !lesson?.id) {
      return;
    }
    fetchGet({
      path: `/ex/list?lesson_id=${lesson.id}`,
      isSecure: true,
    })
      .then((r) => r.json())
      .then((list) => {
        setCourseHomeworkExList(Array.isArray(list) ? list : []);
      })
      .catch(() => setCourseHomeworkExList([]));
  }, [courseHomeworkModalVisible, lesson?.id]);

  const is2easyLesson = Number(lesson?.user_id) === 1;

  const lessonHomeworkExists = useMemo(() => {
    const raw = lesson?.homework_lesson_id;
    if (raw != null && raw !== "") {
      const n = Number(raw);
      if (!Number.isNaN(n) && n > 0) {
        return true;
      }
    }
    return !!lesson?.has_individual_homework;
  }, [lesson?.homework_lesson_id, lesson?.has_individual_homework]);

  const pickIndividualHomeworkId = useCallback(
    (
      hwId?: number | string,
      hasIndividual?: boolean,
    ): number | undefined => {
      if (!hasIndividual) {
        return undefined;
      }
      const n = Number(hwId);
      if (!Number.isNaN(n) && n > 0) {
        return n;
      }
      return undefined;
    },
    [],
  );

  const effectiveHomeworkLessonId = useMemo(() => {
    if (isTeacherViewingStudent) {
      const fromResolved =
        resolvedHw !== null
          ? pickIndividualHomeworkId(
              resolvedHw.homework_lesson_id,
              resolvedHw.has_individual_homework,
            )
          : undefined;
      if (fromResolved) {
        return fromResolved;
      }
      return pickIndividualHomeworkId(
        lesson?.homework_lesson_id,
        lesson?.has_individual_homework,
      );
    }

    const fromResolved =
      resolvedHw !== null &&
      resolvedHw.homework_lesson_id != null &&
      Number(resolvedHw.homework_lesson_id) > 0
        ? Number(resolvedHw.homework_lesson_id)
        : undefined;
    const raw = lesson?.homework_lesson_id;
    const fromLesson =
      raw != null && raw !== ""
        ? (() => {
            const n = Number(raw);
            return !Number.isNaN(n) && n > 0 ? n : undefined;
          })()
        : undefined;
    return fromResolved ?? fromLesson;
  }, [
    isTeacherViewingStudent,
    pickIndividualHomeworkId,
    resolvedHw,
    lesson?.homework_lesson_id,
    lesson?.has_individual_homework,
  ]);

  const effectiveHasIndividualHomework = useMemo(() => {
    if (isTeacherViewingStudent) {
      return effectiveHomeworkLessonId != null;
    }
    if (resolvedHw !== null && resolvedHw.has_individual_homework) {
      return true;
    }
    return !!lesson?.has_individual_homework;
  }, [
    isTeacherViewingStudent,
    effectiveHomeworkLessonId,
    resolvedHw,
    lesson?.has_individual_homework,
  ]);

  const homeworkAlreadyExists = useMemo(() => {
    if (is2easyLesson && (isTeacherViewingStudent || isStudent)) {
      return !!(effectiveHasIndividualHomework && effectiveHomeworkLessonId);
    }
    if (resolvedHw === null) {
      return lessonHomeworkExists;
    }
    const rid = resolvedHw.homework_lesson_id;
    if (rid != null && Number(rid) > 0) {
      return true;
    }
    if (resolvedHw.has_individual_homework) {
      return true;
    }
    return lessonHomeworkExists;
  }, [
    is2easyLesson,
    isTeacherViewingStudent,
    isStudent,
    effectiveHasIndividualHomework,
    effectiveHomeworkLessonId,
    resolvedHw,
    lessonHomeworkExists,
  ]);

  const isDisabled =
    isStudent && lesson?.["lesson_relations.status"] === "close";

  const openTeacherLessonForStudent = useCallback(async () => {
    const selectedStudentId = Number(studentId ?? params?.id);
    if (!lesson?.id || !selectedStudentId) return;

    // Keep the same lesson id the student already has (incl. 2easy catalog).
    // Do not copy here — that would desync teacher/student lesson ids.
    const targetLessonId = Number(lesson.id);

    writeToLocalStorage(
      "start_lesson_selected_ids",
      JSON.stringify([selectedStudentId]),
    );

    try {
      const response = await fetchPostJson({
        path: "/lesson/session/start",
        isSecure: true,
        data: {
          lesson_id: targetLessonId,
          student_ids: [selectedStudentId],
        },
      });
      const json = await response?.json();
      checkResponse(json);
      const sessionId = Number(json?.session?.id || 0);
      if (sessionId) {
        go(
          `/lessons/${targetLessonId}?session_id=${sessionId}&student_id=${selectedStudentId}`,
        );
        return;
      }
    } catch {
      /* open lesson mode even if session start fails */
    }
    go(`/lessons/${targetLessonId}?student_id=${selectedStudentId}`);
  }, [go, lesson?.id, params?.id, studentId]);

  const onPressLesson = useCallback(() => {
    if (isDisabled || disableClick) {
      return;
    }

    if (isFolder) {
      onPressFolder?.(lesson);
      return;
    }

    if (
      !profile?.name &&
      (lesson?.created_from_2easy || lesson?.user_id === 1) &&
      !isCourses
    ) {
      // try now modal
      setTryNowModal(true);
      // router.push("/subscription");
      return;
    }

    if (isCourses) {
      if (isStudent) {
        go("/student-account/course/" + lesson?.id);
        return;
      }
      const url =
        "/course/" + lesson?.id + (studentId ? "?student_id=" + studentId : "");
      go(url);
      return;
    }

    if (isStudent) {
      go("/lessons/" + lesson?.id);
      const sid = studentId ?? profile?.studentId ?? params?.id;
      if (sid != null && String(sid) !== "") {
        writeToLocalStorage(
          "start_lesson_selected_ids",
          JSON.stringify([sid]),
        );
      }
      return;
    }

    if (isClosed || (profile?.name && !hasSubscription)) {
      setLockedModalOpen(true);
      return;
    }

    if (
      alwaysOpenLessonMode &&
      isTeacher &&
      String(studentId ?? "").trim() === ""
    ) {
      goEditor(lesson?.id);
      return;
    }

    if (alwaysOpenLessonMode) {
      void openTeacherLessonForStudent();
      return;
    }

    goEditor(lesson?.id);
  }, [
    isDisabled,
    disableClick,
    isFolder,
    onPressFolder,
    profile?.name,
    lesson?.created_from_2easy,
    lesson?.user_id,
    lesson?.id,
    isCourses,
    isStudent,
    isTeacher,
    alwaysOpenLessonMode,
    isClosed,
    hasSubscription,
    go,
    goEditor,
    studentId,
    profile?.studentId,
    params?.id,
    openTeacherLessonForStudent,
  ]);

  const tagMeta = useMemo(() => {
    if (isStudent || !lesson?.tags) {
      return { level: undefined as string | undefined, topic: undefined as string | undefined, extras: [] as string[] };
    }
    const list = lesson.tags
      .split(",")
      .map((tag) => tag.trim().replaceAll("[", "").replaceAll("]", ""))
      .filter(Boolean);
    const level = list.map(normalizeLevel).find((tag) => LEVEL_PATTERN.test(tag));
    const topic = list.find(
      (tag) => tag !== "18+" && !LEVEL_PATTERN.test(normalizeLevel(tag)),
    );
    const extras = list.filter(
      (tag) =>
        tag !== topic &&
        normalizeLevel(tag) !== level &&
        !LEVEL_PATTERN.test(normalizeLevel(tag)),
    );
    return { level, topic, extras };
  }, [lesson?.tags, isStudent]);

  return (
    <div
      className={`group flex w-full min-w-0 flex-col gap-3.5 snap-start ${styles["lesson-card"]}`}
    >
      <div
        onClick={onPressLesson}
        className="relative aspect-square w-full overflow-hidden rounded-[20px] bg-brand-gray lg:rounded-[30px]"
      >
        <div
          className={`absolute inset-0 ${styles["image-bg"]}`}
          style={{
            backgroundImage: `url(${
              lesson.image_path ? getImageUrl(lesson.image_path) : Bg.src
            })`,
          }}
        />
        {isFolder && (
          <div className="pointer-events-none absolute right-3 top-3 z-[2] text-4xl leading-none drop-shadow-sm lg:right-4 lg:top-4 lg:text-5xl">
            📁
          </div>
        )}
        {!!dragHandleProps && lesson.canEdit && (
          <button
            type="button"
            className={`${styles["drag-handle"]} absolute bottom-3 right-3 z-[3] flex h-9 w-9 items-center justify-center rounded-[12px] bg-brand-black/35 text-[15px] leading-none text-white backdrop-blur-md touch-none`}
            onClick={(e) => e.stopPropagation()}
            {...dragHandleProps}
            aria-label="drag"
          >
            ↔️
          </button>
        )}
        <div className={styles["menu-shadow"]} />
        {!isStudent && !disableClick && !hideContextMenu && (
          <div className={`${styles["btn-wrapper"]}${isFolder ? " !left-3 !right-auto" : ""}`}>
            <Popover
              color="foreground"
              placement="bottom-end"
              isOpen={popoverIsOpen}
              onOpenChange={(open) => {
                if (checkSubscription()) {
                  setPopoverIsOpen(open);
                }
              }}
            >
              <PopoverTrigger>
                <Button
                  isIconOnly
                  variant="flat"
                  className="rounded-[14px] bg-brand-black/40 text-white backdrop-blur-md hover:!bg-brand-black/55 max-sm:min-h-10 max-sm:min-w-10 max-sm:touch-manipulation"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Image src={Ellipse} alt="icon" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="max-w-[min(100vw-2rem,280px)] items-start bg-white p-2">
                {!!onPressEdit && lesson.canEdit && (
                  <Button
                    variant="light"
                    className="w-full text-default-foreground py-1 px-2 text-left justify-start"
                    style={{ fontSize: 14 }}
                    onClick={() => {
                      setPopoverIsOpen(false);
                      onPressEdit(lesson);
                    }}
                  >
                    <T k="lessons.edit" />
                  </Button>
                )}
                {!!showChangeStatusButton && (
                  <>
                    <div className="py-1 px-2">
                      <p className="mb-2">
                        {isCourses ? <T k="lessons.lessonStatusCourse" /> : <T k="lessons.lessonStatusLesson" />}
                      </p>
                      <RadioGroup
                        value={lesson?.["lesson_relations.status"]}
                        onValueChange={(val) => {
                          if (changeLessonStatus) {
                            console.log("lol???");
                            changeLessonStatus(
                              lesson?.["lesson_relations.id"],
                              val,
                              lesson?.id,
                              Number(studentId || 0),
                            );
                          }
                        }}
                        color="default"
                      >
                        <Radio size="sm" value="open">
                          <T k="lessons.statusOpen" />
                        </Radio>
                        <Radio size="sm" value="close">
                          <T k="lessons.statusClosed" />
                        </Radio>
                        {!isCourses && (
                          <Radio size="sm" value="complete">
                            <T k="lessons.statusComplete" />
                          </Radio>
                        )}
                      </RadioGroup>
                    </div>
                    {!currentCourse && (
                      <Button
                        size="sm"
                        variant="light"
                        className="w-full text-default-foreground py-1 px-2 justify-start"
                        style={{ fontSize: 14 }}
                        endContent={<Image src={DeleteIcon} alt="icon" />}
                        onClick={() => {
                          setPopoverIsOpen(false);
                          if (deleteLessonRelation) {
                            deleteLessonRelation(
                              lesson?.["lesson_relations.id"],
                            );
                          }
                        }}
                      >
                        <T k="lessons.deleteFromStudent" />
                      </Button>
                    )}
                  </>
                )}
                {!currentCourse && !!onPressAttach && !hideAttachButton && (
                  <Button
                    size="sm"
                    variant="light"
                    className="w-full text-default-foreground py-1 px-2 text-left justify-start"
                    style={{ fontSize: 14 }}
                    onClick={() => {
                      setPopoverIsOpen(false);
                      onPressAttach(lesson);
                    }}
                  >
                    <T k="lessons.attachToStudent" />
                  </Button>
                )}
                {!isFolder && !isCourses && !currentCourse && !!onPressAttachToCourse && (
                  <Button
                    size="sm"
                    variant="light"
                    className="w-full text-default-foreground py-1 px-2 text-left justify-start"
                    style={{ fontSize: 14 }}
                    onClick={() => {
                      setPopoverIsOpen(false);
                      onPressAttachToCourse(lesson);
                    }}
                  >
                    <T k="lessons.addToCourse" />
                  </Button>
                )}
                {!isFolder &&
                  !!onMoveToFolder &&
                  lesson.canEdit &&
                  !showChangeStatusButton &&
                  !currentCourse && (
                  <Button
                    size="sm"
                    variant="light"
                    className="w-full text-default-foreground py-1 px-2 text-left justify-start"
                    style={{ fontSize: 14 }}
                    onClick={() => {
                      setPopoverIsOpen(false);
                      onMoveToFolder(lesson);
                    }}
                  >
                    <T k="lessons.moveToFolder" />
                  </Button>
                )}
                {!isFolder && !isCourses && !!copyLesson && !showChangeStatusButton && (
                  <Button
                    size="sm"
                    variant="light"
                    className="w-full text-default-foreground py-1 px-2 text-left justify-start"
                    style={{ fontSize: 14 }}
                    onClick={() => {
                      setPopoverIsOpen(false);
                      copyLesson(lesson.id);
                    }}
                  >
                    {lesson?.user_id === 1 ? <T k="lessons.addToMyLessons" /> : <T k="lessons.copyLesson" />}
                  </Button>
                )}
                {!!onPressDelete &&
                  !hideDeleteLessonButton &&
                  lesson.canEdit && (
                    <Button
                      size="sm"
                      variant="light"
                      className="w-full text-default-foreground py-1 px-2 justify-start"
                      style={{ fontSize: 14 }}
                      endContent={<Image src={DeleteIcon} alt="icon" />}
                      onClick={() => {
                        setPopoverIsOpen(false);
                        onPressDelete(lesson);
                      }}
                    >
                      <T k="common.delete" />
                    </Button>
                  )}
              </PopoverContent>
            </Popover>
          </div>
        )}
        {isClosed && (
          <div className="absolute inset-0 z-[1] flex items-center justify-center bg-white/50">
            <Image src={LockIcon} alt="locked" />
          </div>
        )}
      </div>
      <div onClick={onPressLesson} className="flex flex-col gap-3">
        {(tagMeta.level || tagMeta.topic || tagMeta.extras.length > 0) && (
          <div className="flex min-w-0 flex-wrap items-center gap-[5px]">
            {tagMeta.level && (
              <Tag tone={levelTone(tagMeta.level)} icon={<LevelIcon />}>
                {tagMeta.level}
              </Tag>
            )}
            {tagMeta.topic && (
              <Tag className="min-w-0 !shrink">
                <span className="min-w-0 truncate">{tagMeta.topic}</span>
              </Tag>
            )}
            {tagMeta.extras.map((tag) => (
              <Tag key={tag} tone="white">
                {tag}
              </Tag>
            ))}
          </div>
        )}
        <p className="text-black font-bold" style={{ fontSize: 18 }}>
          {isFolder ? (
            <>
              <T k="lessons.folderTitlePrefix" />
              {lesson.title}
            </>
          ) : (
            lesson.title
          )}
        </p>
        {!!lesson?.["lesson_relations.status"] && (
          <LessonStatus
            status={lesson?.["lesson_relations.status"]}
            isCourses={isCourses}
          />
        )}
        {!!lesson.description && (
          <p className="line-clamp-2 whitespace-pre-wrap text-sm leading-[1.3] text-brand-black lg:line-clamp-3 lg:leading-[19px]">
            {lesson.description.length > 100
              ? lesson.description.slice(0, 110) + "..."
              : lesson.description}
          </p>
        )}
        {!!showLessonBottomActions &&
          !isCourses &&
          (isTeacher && studentId ? (
            <>
              {homeworkAlreadyExists ? (
                <Button
                  color="secondary"
                  variant="bordered"
                  className={secondaryActionClassName}
                  size="md"
                  onClick={async (e) => {
                    e.stopPropagation();
                    const saveSelectedAndNavigate = (hwId: number) =>
                      openHomeworkForStudent(router, hwId, Number(studentId));

                    const resolveRes = await fetchPostJson({
                      path: "/lessons/homework/resolve-for-student",
                      isSecure: true,
                      data: {
                        lesson_id: lesson.id,
                        student_id: Number(studentId),
                      },
                    });
                    const resolveData = await resolveRes?.json();
                    if (
                      resolveData?.has_individual_homework &&
                      resolveData?.homework_lesson_id
                    ) {
                      saveSelectedAndNavigate(
                        Number(resolveData.homework_lesson_id),
                      );
                      return;
                    }

                    if (effectiveHomeworkLessonId) {
                      saveSelectedAndNavigate(effectiveHomeworkLessonId);
                      return;
                    }

                    const res = await fetchPostJson({
                      path: "/lessons/homework/get-or-create-for-student",
                      isSecure: true,
                      data: {
                        lesson_id: lesson.id,
                        student_id: studentId,
                      },
                    });
                    const data = await res?.json();
                    checkResponse(data);
                    if (data?.homework_lesson_id) {
                      saveSelectedAndNavigate(data.homework_lesson_id);
                    }
                  }}
                >
                  <T k="lessons.homeworkLabel" />
                </Button>
              ) : (
                <Button
                  color="secondary"
                  variant="bordered"
                  className={wrappingSecondaryActionClassName}
                  size="md"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCreateHomeworkModalVisible(true);
                  }}
                >
                  <T
                    k="lessons.createPersonalHomework"
                    className="block w-full min-w-0 whitespace-normal text-center leading-snug"
                  />
                </Button>
              )}
            </>
          ) : isTeacher && !studentId && currentCourse ? (
            <>
              {courseHomeworkCheck.loaded &&
              courseHomeworkCheck.exists &&
              courseHomeworkCheck.homeworkId ? (
                <Button
                  color="secondary"
                  variant="bordered"
                  className={secondaryActionClassName}
                  size="md"
                  onClick={(e) => {
                    e.stopPropagation();
                    goEditor(courseHomeworkCheck.homeworkId!);
                  }}
                >
                  <T k="lessons.homeworkLabel" />
                </Button>
              ) : (
                <Button
                  color="secondary"
                  variant="bordered"
                  className={secondaryActionClassName}
                  size="md"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCourseHomeworkModalVisible(true);
                  }}
                >
                  <T k="lessons.createSharedHomework" />
                </Button>
              )}
            </>
          ) : isStudent && (homeworkAlreadyExists || is2easyLesson) ? (
            <>
              <Button
                color="secondary"
                variant="bordered"
                className={secondaryActionClassName}
                size="md"
                onClick={async (e) => {
                  e.stopPropagation();
                  const sid = studentId || profile?.studentId;
                  const saveSelectedAndNavigate = (hwId: number) => {
                    if (sid) {
                      writeToLocalStorage(
                        "start_lesson_selected_ids",
                        JSON.stringify([sid])
                      );
                    }
                    go(`/lessons/${hwId}`);
                  };
                  if (lesson.has_individual_homework && lesson.homework_lesson_id) {
                    saveSelectedAndNavigate(Number(lesson.homework_lesson_id));
                  } else {
                    const res = await fetchPostJson({
                      path: "/lessons/homework/create-my",
                      isSecure: true,
                      data: {
                        lesson_id: lesson.id,
                        student_id: sid,
                      },
                    });
                    const data = await res?.json();
                    checkResponse(data);
                    if (data?.homework_lesson_id) {
                      saveSelectedAndNavigate(data.homework_lesson_id);
                    }
                  }
                }}
              >
                <T k="lessons.homeworkLabel" />
              </Button>
            </>
          ) : null)}
        {!!showPrimaryStartLessonButton && !isClosed && (
          <>
            <Button
              color="primary"
              className={primaryActionClassName}
              size="md"
              isDisabled={isDisabled}
              onClick={() => {
                if (isCourses) {
                  if (isStudent) {
                    go(`/student-account/course/${lesson.id}`);
                    return;
                  }

                  go(`/course/${lesson.id}`);
                  return;
                }

                if (!isStudent && checkSubscription()) {
                  const noStudentForTeacher =
                    isTeacher &&
                    alwaysOpenLessonMode &&
                    String(studentId ?? "").trim() === "";
                  if (noStudentForTeacher) {
                    goEditor(lesson.id);
                    return;
                  }
                  void openTeacherLessonForStudent();
                  return;
                }
                if (isStudent) {
                  go(`/lessons/${lesson.id}`);
                  const sid = studentId ?? profile?.studentId;
                  if (sid != null && String(sid) !== "") {
                    writeToLocalStorage(
                      "start_lesson_selected_ids",
                      JSON.stringify([sid]),
                    );
                  }
                }
              }}
            >
              {isStudent || isCourses ? <T k="lessons.open" /> : <T k="lessons.startLesson" />}
            </Button>
          </>
        )}
        {isClosed && (
          <>
            <Button
              color="primary"
              className={primaryActionClassName}
              size="md"
              isDisabled={isDisabled}
              onClick={onPressLesson}
            >
              <T k="lessons.openWithSubscription" />
            </Button>
          </>
        )}
      </div>
      <Modal
        size="xl"
        isOpen={lockedModalOpen}
        onClose={() => setLockedModalOpen(false)}
        style={{ background: "#fff" }}
        className="p-6"
        scrollBehavior="inside"
      >
        <ModalContent>
          {schoolOnly ? (
            <ModalBody className="flex flex-col items-center gap-4 py-8">
              <p className="text-center text-[22px] font-medium text-brand-black">
                <T k="lessons.schoolTrialLimitTitle" />
              </p>
              <p className="max-w-[420px] text-center leading-relaxed text-brand-black">
                <T k="lessons.schoolTrialLimitBody" />
              </p>
              <Button
                color="primary"
                className="mt-2 min-w-[160px]"
                onClick={() => setLockedModalOpen(false)}
              >
                <T k="lessons.schoolTrialLimitOk" />
              </Button>
            </ModalBody>
          ) : (
            <ModalBody style={{ minHeight: 460 }}>
              <p
                style={{ fontSize: 22, fontWeight: 500, textAlign: "center" }}
                className="mb-4"
              >
                <T k="lessons.chooseTariffToOpenFull" />
              </p>
              <p
                style={{ fontWeight: "400", textAlign: "center" }}
                className="mb-4 whitespace-pre-line"
              >
                <T k="lessons.tariffsDifferByPeriod" />
              </p>

              <SubscribeTariffs
                hideTitle
                hideTopBlocks
                hideTariffsTitle
                fullWidth
              />
              <div className="h-4"></div>
            </ModalBody>
          )}
        </ModalContent>
      </Modal>
      <Modal
        size="2xl"
        isOpen={tryNowModal}
        onClose={() => setTryNowModal(false)}
        style={{ background: "#fff" }}
        className="p-12"
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalBody
            style={{ minHeight: 400 }}
            className="flex-col justify-between"
          >
            <div className=""></div>
            <div className="">
              <p
                style={{ fontSize: 22, fontWeight: 500, textAlign: "center" }}
                className="mb-4"
              >
                <T
                  k="lessons.notUsedYetTitle"
                  defaultText="Еще не пользовались 2EASY?"
                />
              </p>

              <p
                style={{ fontWeight: "400", textAlign: "center" }}
                className="mb-4"
              >
                <T
                  k="lessons.startWithTrial"
                  defaultText="Начните с бесплатного пробного периода."
                />
              </p>
              <p style={{ fontWeight: "400", textAlign: "center" }}>
                <T
                  k="lessons.trialDescription"
                  defaultText="У вас будет 7 дней доступа к конструктору уроков и части материалов -- это позволит познакомиться с платформой перед оформлением подписки."
                />
              </p>
            </div>
            <div
              style={{
                width: 175,
                position: "absolute",
                top: 0,
                right: 0,
                zIndex: -1,
              }}
            >
              <Image src={HeartImage} alt="heart image" />
            </div>
            <div className="">
              <Button
                size="lg"
                color="primary"
                fullWidth
                className="mb-4"
                onClick={() => {
                  router.push("/registration");
                }}
              >
                <T k="lessons.startFree" defaultText="Начать бесплатно" />
              </Button>
              <Link
                href="/login"
                className="block w-full text-center font-medium text-brand-violet underline"
              >
                <T
                  k="auth.alreadyHaveAccount"
                  defaultText="У меня уже есть аккаунт"
                />
              </Link>
            </div>
          </ModalBody>
        </ModalContent>
      </Modal>
      <Modal
        size="xl"
        isOpen={regModal}
        onClose={() => setRegModal(false)}
        className="bg-white"
        className="p-12"
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalBody style={{ minHeight: 400 }}>
            <RegistrationForm />
          </ModalBody>
        </ModalContent>
      </Modal>
      {isTeacher && studentId && (
        <CreateIndividualHomeworkModal
          isVisible={createHomeworkModalVisible}
          setIsVisible={setCreateHomeworkModalVisible}
          lesson={lesson}
          studentId={studentId}
          onSuccess={onHomeworkCreated}
        />
      )}
      {isTeacher && !studentId && currentCourse && !is2easyCourse && (
        <CreateHomeworkModal
          isVisible={courseHomeworkModalVisible}
          setIsVisible={setCourseHomeworkModalVisible}
          lesson={lesson}
          exList={courseHomeworkExList}
          onSuccess={() => {
            onHomeworkCreated?.();
            fetchPostJson({
              path: "/lessons/homework/check",
              isSecure: true,
              data: { lesson_id: lesson.id },
            })
              .then((r) => r.json())
              .then((data) => {
                setCourseHomeworkCheck({
                  loaded: true,
                  exists: !!data?.exists,
                  homeworkId: data?.first_homework_id,
                });
              })
              .catch(() => {});
          }}
        />
      )}
    </div>
  );
};
