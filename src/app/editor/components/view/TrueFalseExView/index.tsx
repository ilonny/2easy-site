"use client";

/* eslint-disable @next/next/no-img-element */

import { Button, Card } from "@nextui-org/react";
import { ResponsiveTooltip } from "@/components/ResponsiveTooltip";
import {
  FC,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ExerciseAttachedImages } from "../ImageDraw/ExerciseBgImage";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { AuthContext } from "@/auth";
import { useExAnswer } from "@/app/editor/hooks/useExAnswer";
import { getExerciseAnswerAccess } from "@/app/editor/helpers/exerciseAnswerAccess";
import {
  hydrateTrueFalseStudentValue,
  isTrueFalseAllowNotStated,
  isTrueFalseSentenceValid,
  normalizeTrueFalseAnswer,
  trueFalseAnswersEqual,
  TTrueFalseAnswer,
  TTrueFalseData,
  TTrueFalseSentence,
} from "../../editor/TrueFalse/types";
import styles from "./styles.module.css";

type TAnswerStatus = "correct" | "incorrect" | "neutral";
type TAnswersMap = Record<
  string,
  { value?: TTrueFalseAnswer; status?: TAnswerStatus }
>;

const trueFalseChoiceLabel = (answer: unknown): string => {
  const normalized = normalizeTrueFalseAnswer(answer);
  if (normalized === true) return "True";
  if (normalized === false) return "False";
  return "Not stated";
};

const TrueFalseExViewImpl: FC<{
  data: TTrueFalseData;
  isPreview?: boolean;
}> = ({ data, isPreview = false, ...rest }) => {
  const { profile } = useContext(AuthContext);
  const isTeacher = profile?.role_id === 2 || profile?.role_id === 1;
  const isViewMode = !!(rest as any)?.isView;
  const isPresentationMode = !!(rest as any)?.isPresentationMode;
  const activeStudentId = (rest as any)?.activeStudentId;

  const lesson_id = useEditorLessonId();
  const student_id = profile?.studentId;
  const ex_id = data?.id;

  const allowNotStated = isTrueFalseAllowNotStated(data?.allowNotStated);

  const sentences = useMemo(
    () =>
      (data?.sentences || []).filter((s) =>
        isTrueFalseSentenceValid(s, allowNotStated),
      ) as TTrueFalseSentence[],
    [allowNotStated, data?.sentences],
  );

  const sentencesById = useMemo(() => {
    const m = new Map<string, TTrueFalseSentence>();
    sentences.forEach((s) => m.set(s.id, s));
    return m;
  }, [sentences]);

  const { canInteract, shouldPersistAnswers } = getExerciseAnswerAccess({
    isPreview,
    isViewMode,
    isTeacher,
    isPresentationMode,
    studentId: student_id,
    activeStudentId,
  });

  const [answersVersion, setAnswersVersion] = useState(0);
  const answersRef = useRef<TAnswersMap>({});
  const userEditedRef = useRef(false);
  const lastHydratedRawRef = useRef<string>("");
  const [statusById, setStatusById] = useState<Record<string, TAnswerStatus>>(
    {},
  );
  const saveTimerRef = useRef<number | null>(null);
  const [hoveredSentenceId, setHoveredSentenceId] = useState<string | null>(
    null,
  );

  const { writeAnswer, answers, getAnswers, resetSeq } = useExAnswer({
    student_id,
    lesson_id,
    ex_id,
    activeStudentId,
    isTeacher,
    isPresentationMode,
    syncRemoteToStudent: true,
  });

  useEffect(() => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    answersRef.current = {};
    userEditedRef.current = false;
    lastHydratedRawRef.current = "";
    setStatusById({});
    setAnswersVersion((v) => v + 1);
  }, [resetSeq]);

  const hydrateFromRaw = useCallback((raw: string | undefined | null, opts?: { allowClear?: boolean }) => {
    if (!raw) {
      // Empty poll must not wipe in-progress student work; real reset uses resetSeq.
      if (!opts?.allowClear) return;
      answersRef.current = {};
      lastHydratedRawRef.current = "";
      setStatusById({});
      setAnswersVersion((v) => v + 1);
      return;
    }
    if (raw === lastHydratedRawRef.current) return;
    try {
      const parsedRaw = JSON.parse(raw);
      const parsed: TAnswersMap = {};
      Object.keys(parsedRaw || {}).forEach((k) => {
        const v = parsedRaw[k];
        if (v && typeof v === "object") {
          parsed[k] = {
            value: hydrateTrueFalseStudentValue(v.value),
            status: v.status,
          };
        }
      });
      answersRef.current = parsed;
      lastHydratedRawRef.current = raw;
      const m: Record<string, TAnswerStatus> = {};
      Object.keys(parsed).forEach((k) => {
        const s = parsed[k]?.status;
        if (s) m[k] = s;
      });
      setStatusById(m);
      setAnswersVersion((v) => v + 1);
    } catch {}
  }, []);

  useEffect(() => {
    if (isPreview || !student_id) return;
    getAnswers(true).then((a) => {
      if (userEditedRef.current) return;
      hydrateFromRaw(a?.[data.id as number]?.answer, { allowClear: true });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student_id, isPreview]);

  useEffect(() => {
    if (isPreview || !answers) return;
    const hasTarget = isTeacher ? !!activeStudentId : !!student_id;
    if (!hasTarget) return;
    if (userEditedRef.current) return;
    hydrateFromRaw((answers as any)?.[data.id as number]?.answer, {
      allowClear: isTeacher,
    });
  }, [
    answers,
    data.id,
    hydrateFromRaw,
    isPreview,
    isTeacher,
    activeStudentId,
    student_id,
  ]);

  const schedulePersist = useCallback(() => {
    if (!shouldPersistAnswers) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      try {
        const payload = JSON.stringify(answersRef.current);
        lastHydratedRawRef.current = payload;
        void writeAnswer(data.id as any, payload).then(() => {
          userEditedRef.current = false;
        });
      } catch {}
    }, 400);
  }, [data.id, shouldPersistAnswers, writeAnswer]);

  const writeAnswerRef = useRef(writeAnswer);
  writeAnswerRef.current = writeAnswer;
  const shouldPersistRef = useRef(shouldPersistAnswers);
  shouldPersistRef.current = shouldPersistAnswers;

  useEffect(() => {
    return () => {
      if (!saveTimerRef.current) return;
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      if (!shouldPersistRef.current) return;
      try {
        writeAnswerRef.current(
          data.id as any,
          JSON.stringify(answersRef.current),
        );
      } catch {}
    };
  }, [data.id]);

  const onChoose = useCallback(
    (sentenceId: string, value: TTrueFalseAnswer) => {
      if (!canInteract) return;
      const sentence = sentencesById.get(sentenceId);
      if (!sentence) return;
      const current = answersRef.current?.[sentenceId];
      if (current?.status === "correct") return;

      const ok = trueFalseAnswersEqual(sentence.answer, value);
      userEditedRef.current = true;
      answersRef.current = {
        ...answersRef.current,
        [sentenceId]: {
          value,
          status: ok ? "correct" : "incorrect",
        },
      };
      setStatusById((m) => ({
        ...m,
        [sentenceId]: ok ? "correct" : "incorrect",
      }));
      schedulePersist();
      setAnswersVersion((v) => v + 1);
    },
    [canInteract, schedulePersist, sentencesById],
  );

  const image = (data as any)?.images?.[0];

  const choiceClass = (
    sentenceId: string,
    option: TTrueFalseAnswer,
  ): string => {
    const selected = answersRef.current?.[sentenceId]?.value;
    const status = statusById?.[sentenceId] || "neutral";
    const isSelected =
      selected !== undefined && trueFalseAnswersEqual(selected, option);
    const teacherHint =
      isTeacher &&
      !isPresentationMode &&
      hoveredSentenceId === sentenceId &&
      trueFalseAnswersEqual(
        sentencesById.get(sentenceId)?.answer,
        option,
      );

    if (teacherHint)
      return `${styles.choiceBtn} ${styles.choiceHint} ${styles.choiceCorrect}`;
    if (status === "correct" && isSelected)
      return `${styles.choiceBtn} ${styles.choiceCorrect}`;
    if (status === "incorrect" && isSelected)
      return `${styles.choiceBtn} ${styles.choiceIncorrect}`;
    if (isSelected) return `${styles.choiceBtn} ${styles.choiceSelected}`;
    return `${styles.choiceBtn} ${styles.choiceNeutral}`;
  };

  return (
    <div className={`${styles.root} exercise-view-shell`}>
      <div
        className={`py-4 sm:py-5 md:py-6 w-full max-w-[900px] mx-auto exercise-view-head`}
      >
        {!!data?.title && (
          <p
            className="exercise-view-title lg:text-[34px]"
            style={{
              color: (data as any)?.titleColor || "#3F28C6",
            }}
          >
            {data.title}
          </p>
        )}
        {!!data?.subtitle && (
          <p className="exercise-view-subtitle">{data.subtitle}</p>
        )}
        {!!data?.description && (
          <p className="exercise-view-desc text-[17px] lg:text-[18px]">
            {data.description}
          </p>
        )}
      </div>

      {!!image?.dataURL && (
        <div className="w-full max-w-full min-w-0">
          <ExerciseAttachedImages
            images={(data as { images?: Array<{ dataURL?: string }> })?.images}
            exId={Number((data as { id?: number })?.id || 0)}
          />
        </div>
      )}

      <Card className={styles.card}>
        {sentences.map((sentence) => {
          const teacherHintActive = isTeacher && !isPresentationMode;
          const inner = (
            <div
              className={styles.sentenceBlock}
              onMouseEnter={() => {
                if (teacherHintActive) setHoveredSentenceId(sentence.id);
              }}
              onMouseLeave={() => {
                setHoveredSentenceId((id) =>
                  id === sentence.id ? null : id,
                );
              }}
            >
              <p className={styles.sentenceText}>{sentence.text}</p>
              <div className={styles.buttons}>
                <Button
                  className={choiceClass(sentence.id, true)}
                  variant="flat"
                  isDisabled={!canInteract}
                  onPress={() => onChoose(sentence.id, true)}
                >
                  True
                </Button>
                <Button
                  className={choiceClass(sentence.id, false)}
                  variant="flat"
                  isDisabled={!canInteract}
                  onPress={() => onChoose(sentence.id, false)}
                >
                  False
                </Button>
                {allowNotStated && (
                  <Button
                    className={choiceClass(sentence.id, "not_stated")}
                    variant="flat"
                    isDisabled={!canInteract}
                    onPress={() => onChoose(sentence.id, "not_stated")}
                  >
                    Not stated
                  </Button>
                )}
              </div>
            </div>
          );

          if (!teacherHintActive) {
            return (
              <div key={sentence.id} className={styles.sentenceWrap}>
                {inner}
              </div>
            );
          }

          return (
            <ResponsiveTooltip
              key={sentence.id}
              content={
                <div>
                  Correct:{" "}
                  <span className="font-semibold text-[#15803D]">
                    {trueFalseChoiceLabel(sentence.answer)}
                  </span>
                </div>
              }
            >
              <div className={`${styles.sentenceWrap} cursor-help`}>
                {inner}
              </div>
            </ResponsiveTooltip>
          );
        })}
      </Card>
      <span className="hidden" aria-hidden>
        {answersVersion}
      </span>
    </div>
  );
};

export const TrueFalseExView = memo(TrueFalseExViewImpl);
