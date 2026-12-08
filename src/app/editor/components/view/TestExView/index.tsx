/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @next/next/no-img-element */
import {
  Dispatch,
  FC,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { TQuestion, TTestData } from "../../editor/TestEx/types";
import { Button, Card, Checkbox, Radio, RadioGroup } from "@nextui-org/react";
import Image from "next/image";
import Zoom from "react-medium-image-zoom";
import "react-medium-image-zoom/dist/styles.css";
import { AuthContext } from "@/auth";
import { usePathname } from "next/navigation";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { useExAnswer } from "@/app/editor/hooks/useExAnswer";
import { ResponsiveTooltip } from "@/components/ResponsiveTooltip";
import i18n from "@/i18n/config";

import RoundDefaultTest from "@/assets/icons/round_default_test.svg";
import RoundHoverTest from "@/assets/icons/round_hover_test.svg";
import RoundChosenTest from "@/assets/icons/round_chosen_test.svg";
import RoundSuccessTest from "@/assets/icons/round_success_test.svg";
import RoundGrayTest from "@/assets/icons/round_gray_test.svg";
import RoundErrorTest from "@/assets/icons/round_error_test.svg";

import SquareDefaultTest from "@/assets/icons/square_default_test.svg";
import SquareHoverTest from "@/assets/icons/square_hover_test.svg";
import SquareChosenTest from "@/assets/icons/square_chosen_test.svg";
import SquareSuccessTest from "@/assets/icons/square_success_test.svg";
import SquareGrayTest from "@/assets/icons/square_gray_test.svg";
import SquareErrorTest from "@/assets/icons/square_error_test.svg";
import InfoIcon from "@/assets/icons/info.svg";

type TProps = {
  data: TTestData;
  isPreview?: boolean;
  activeStudentId?: number;
  isPresentationMode?: boolean;
};

type TTestStepProps = {
  question: TQuestion;
  onPressNext: () => void;
  setScore: Dispatch<SetStateAction<number>>;
  writeAnswer: (
    questionId: string | number,
    answer: string
  ) => void | Promise<unknown>;
  answers?: { answer?: string }; //ref maps in json format
  isPresentationMode?: boolean;
  onAnswerSubmitted?: (questionId: string, wasCorrect: boolean) => void;
};

export const TestStep = (props: TTestStepProps) => {
  const {
    question,
    onPressNext,
    setScore,
    writeAnswer,
    answers,
    isPresentationMode,
    onAnswerSubmitted,
  } = props;
  const { profile } = useContext(AuthContext);

  const [rerender, setRerender] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const isSingleAnswer =
    question?.options?.map((o) => o.isCorrect)?.filter(Boolean).length === 1;

  const [isSubmitted, setIsSubmitted] = useState(false);

  const selectedMap = useRef<Record<string, boolean>>({});
  const errorMap = useRef<Record<string, boolean>>({});

  const isTeacher = profile?.role_id === 2 || profile?.role_id === 1;

  useEffect(() => {
    if (isPresentationMode) {
      setIsHovered(false);
    }
  }, [isPresentationMode]);

  useEffect(() => {
    if (!answers?.answer) {
      return;
    }
    try {
      const answersParsed = JSON.parse(answers.answer);
      if (!answersParsed) {
        return;
      }
      errorMap.current = answersParsed.errorMap;
      selectedMap.current = answersParsed.selectedMap;
      setIsSubmitted(true);
      setRerender((s) => s + 1);
    } catch {}
  }, [answers]);

  const onSubmitResult = useCallback(() => {
    question?.options?.forEach((option) => {
      if (option.isCorrect && !selectedMap.current[option.id]) {
        errorMap.current[option.id] = true;
      }
      if (!option.isCorrect && selectedMap.current[option.id]) {
        errorMap.current[option.id] = true;
      }
    });
    writeAnswer(
      question?.id,
      JSON.stringify({
        errorMap: errorMap.current,
        selectedMap: selectedMap.current,
      })
    );
    setIsSubmitted(true);
    const wasCorrect = !Object.keys(errorMap.current).length;
    if (wasCorrect) {
      setScore((s) => s + 1);
    }
    onAnswerSubmitted?.(question?.id, wasCorrect);
  }, [question?.id, question?.options, setScore, writeAnswer, onAnswerSubmitted]);

  if (!question) {
    return <></>;
  }
  const defaultValue = Object.keys(errorMap.current).length
    ? Object.keys(errorMap.current)[0]
    : Object.keys(selectedMap.current)[0];

  return (
    <div
      onMouseEnter={() => {
        if (isPresentationMode || isSubmitted) {
          return;
        }
        const isAnyCorrect = question.options.some((o) => o.isCorrect);
        if (isAnyCorrect) {
          setIsHovered(true);
        }
      }}
      onMouseLeave={() => {
        setIsHovered(false);
      }}
    >
      <p className="text-lg sm:text-xl font-semibold mb-6 sm:mb-8 break-words">
        {question.value}
      </p>
      {isSingleAnswer && (
        <RadioGroup
          onValueChange={(val) => {
            selectedMap.current = {
              [val]: true,
            };
            setRerender((r) => r + 1);
          }}
          value={defaultValue}
        >
          {question.options.map((option) => {
            const isSelected = selectedMap.current[option.id];
            const isError = errorMap.current[option.id];

            const isCorrect = isSubmitted && isSelected && !isError;
            const isIncorrect = isSubmitted && isSelected && isError;

            const isMissed =
              isSubmitted &&
              option.isCorrect &&
              !selectedMap.current[option.id];

            const isCorrectAndNotSelected =
              isSubmitted && !isSelected && option.isCorrect;

            let color = isMissed
              ? "gray"
              : isCorrectAndNotSelected || isCorrect
              ? "success"
              : isIncorrect
              ? "danger"
              : isSelected
              ? "chosen"
              : "default";
            if (
              isTeacher &&
              isHovered &&
              !isSubmitted &&
              !isPresentationMode
            ) {
              if (option.isCorrect) {
                color = "success-hovered";
              } else {
                color = "default";
              }
            }

            return (
              <label
                className="flex items-start gap-2 sm:items-center"
                key={option.id}
                style={{ marginBottom: 30, cursor: "pointer" }}
              >
                <div className="relative top-[-2px] shrink-0">
                  <Radio
                    color={
                      color === "success" || color === "danger"
                        ? color
                        : "default"
                    }
                    value={option.id}
                    // className={`radio-force-${color}`}
                  />
                  <div
                    className="absolute left-0 top-[5px] bg-white"
                    style={{ zIndex: 49 }}
                  >
                    {color === "default" && (
                      <Image src={RoundDefaultTest} alt="text" />
                    )}
                    {color === "success-hovered" && (
                      <Image src={RoundHoverTest} alt="text" />
                    )}
                    {color === "chosen" && (
                      <Image src={RoundChosenTest} alt="text" />
                    )}
                    {color === "success" && (
                      <Image src={RoundSuccessTest} alt="text" />
                    )}
                    {color === "gray" && (
                      <Image src={RoundGrayTest} alt="text" />
                    )}
                    {color === "danger" && (
                      <Image src={RoundErrorTest} alt="text" />
                    )}
                  </div>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-base sm:text-[18px] leading-6 break-words">
                    {option.value}
                  </p>
                </div>
              </label>
            );
          })}
        </RadioGroup>
      )}
      {!isSingleAnswer &&
        question.options.map((option) => {
          const isCorrect =
            isSubmitted &&
            !errorMap.current[option.id] &&
            selectedMap.current[option.id];
          const isIncorrect =
            isSubmitted &&
            errorMap.current[option.id] &&
            selectedMap.current[option.id];
          const isMissed =
            isSubmitted && option.isCorrect && !selectedMap.current[option.id];

          const isSelected = selectedMap.current[option.id];

          let color = isMissed
            ? "gray"
            : isCorrect
            ? "success"
            : isIncorrect
            ? "danger"
            : isSelected
            ? "chosen"
            : "default";

          if (
            isTeacher &&
            isHovered &&
            !isSubmitted &&
            !isPresentationMode
          ) {
            if (option.isCorrect) {
              color = "success-hovered";
            } else {
              color = "default";
            }
          }

          return (
            <label
              className="flex items-start gap-2"
              key={option.id}
              style={{
                marginBottom: 30,
                cursor: "pointer",
                position: "relative",
              }}
            >
              <div className="mr-2 shrink-0">
                <div className="relative top-[-4px]">
                  <Checkbox
                    color={
                      color === "success" || color === "danger"
                        ? color
                        : "default"
                    }
                    isSelected={!!isSelected || isMissed}
                    isDisabled={isSubmitted}
                    size="sm"
                    className={`py-0 ${
                      isCorrect && "checkbox-test-option-success"
                    } ${isIncorrect && "checkbox-test-option-danger"}`}
                    onValueChange={(val) => {
                      if (isSubmitted) return;
                      selectedMap.current[option.id] = val;
                      setRerender((r) => r + 1);
                    }}
                  />
                  <div
                    className="absolute left-0 top-[6px] bg-white"
                    style={{ zIndex: 49 }}
                  >
                    {color === "default" && (
                      <Image src={SquareDefaultTest} alt="text" />
                    )}
                    {color === "success-hovered" && (
                      <Image src={SquareHoverTest} alt="text" />
                    )}
                    {color === "chosen" && (
                      <Image src={SquareChosenTest} alt="text" />
                    )}
                    {color === "success" && (
                      <Image src={SquareSuccessTest} alt="text" />
                    )}
                    {color === "gray" && (
                      <Image src={SquareGrayTest} alt="text" />
                    )}
                    {color === "danger" && (
                      <Image src={SquareErrorTest} alt="text" />
                    )}
                  </div>
                </div>
              </div>
              <div className="min-w-0 flex-1">
                <p
                  className={`text-base sm:text-[18px] leading-6 break-words ${
                    isIncorrect ? "mt-0.5" : ""
                  }`}
                >
                  {option.value}
                </p>
              </div>
            </label>
          );
        }, [])}
      {!isSubmitted ? (
        <Button
          fullWidth
          color="primary"
          size="lg"
          onClick={() => onSubmitResult()}
        >
          Check
        </Button>
      ) : (
        <Button
          fullWidth
          color="primary"
          size="lg"
          onClick={() => onPressNext()}
        >
          Next →
        </Button>
      )}
    </div>
  );
};

export const TestExView: FC<TProps> = ({
  data,
  isPreview = false,
  activeStudentId,
  isPresentationMode,
}) => {
  const image = data?.images?.[0];
  const [activeIndex, setActiveIndex] = useState(0);
  const [score, setScore] = useState(0);
  const sessionAnswersRef = useRef<Record<string, boolean>>({});
  const activeQuestion = data.questions?.[activeIndex];
  const currentStep = activeIndex + 1;
  const totalSteps = data?.questions?.length;
  const [isFinished, setIsFinished] = useState(false);

  const { profile } = useContext(AuthContext);
  const isTeacher = profile?.role_id === 2 || profile?.role_id === 1;
  const lessonIdParam = useEditorLessonId();
  const lesson_id =
    Number(Array.isArray(lessonIdParam) ? lessonIdParam[0] : lessonIdParam) || 0;
  const isLessonMode = usePathname()?.startsWith("/lessons/");
  const student_id = profile?.studentId;
  const ex_id = Number(data?.id || 0);

  const { writeAnswer, answers, setAnswers } = useExAnswer({
    student_id,
    lesson_id,
    ex_id,
    activeStudentId,
    isTeacher,
    isPresentationMode,
    syncRemoteToStudent: true,
  });

  // useEffect(() => {
  //   if (student_id) {
  //     getAnswers(true);
  //   }
  // }, [student_id]);

  const canPersistStep =
    !!student_id ||
    (!!isTeacher && !!activeStudentId && !isPresentationMode);

  // Persist only from user actions — never from a reactive effect on
  // activeIndex/score. Switching students briefly clears answers and used to
  // write step/score=0 before hydrate, which made the test flicker and wiped progress.
  const persistStepScore = useCallback(
    (nextIndex: number, nextScore: number) => {
      if (!canPersistStep) return;
      writeAnswer("step", nextIndex.toString());
      writeAnswer("score", nextScore.toString());
    },
    [canPersistStep, writeAnswer]
  );

  const onPressNext = useCallback(() => {
    const next = activeIndex + 1;
    const total = data?.questions?.length || 0;
    setIsFinished(next >= total);
    setActiveIndex(next);
    persistStepScore(next, score);
  }, [activeIndex, data?.questions?.length, persistStepScore, score]);

  const onPressRestart = useCallback(() => {
    setScore(0);
    setActiveIndex(0);
    setIsFinished(false);
    sessionAnswersRef.current = {};
    persistStepScore(0, 0);
  }, [persistStepScore]);

  const onAnswerSubmitted = useCallback(
    (questionId: string, wasCorrect: boolean) => {
      sessionAnswersRef.current[questionId] = wasCorrect;
      const nextScore = wasCorrect ? score + 1 : score;
      // Score is updated in TestStep via setScore; persist the value after submit
      // so a refresh mid-question keeps the running total without advancing step.
      if (canPersistStep) {
        writeAnswer("score", nextScore.toString());
      }
    },
    [canPersistStep, score, writeAnswer]
  );

  const onGoBack = useCallback(() => {
    const prevIndex = activeIndex - 1;
    let nextScore = score;
    if (prevIndex >= 0) {
      const prevQuestion = data.questions?.[prevIndex];
      // Only undo an answer submitted in this sitting. Saved student answers
      // (teacher reviewing, or reopening the lesson) must stay put.
      if (
        prevQuestion &&
        Object.prototype.hasOwnProperty.call(
          sessionAnswersRef.current,
          prevQuestion.id,
        )
      ) {
        const wasCorrect = sessionAnswersRef.current[prevQuestion.id];
        if (wasCorrect === true) {
          nextScore = Math.max(0, score - 1);
          setScore(nextScore);
        }
        delete sessionAnswersRef.current[prevQuestion.id];
        writeAnswer(prevQuestion.id, "");
        setAnswers((prev: Record<string, unknown>) => {
          const next = { ...prev };
          delete next[prevQuestion.id];
          return next;
        });
      }
    }
    const nextIndex = prevIndex < 0 ? 0 : prevIndex;
    setIsFinished(false);
    setActiveIndex(nextIndex);
    persistStepScore(nextIndex, nextScore);
  }, [
    activeIndex,
    data.questions,
    writeAnswer,
    setAnswers,
    score,
    persistStepScore,
  ]);

  // After a student switch, ignore answers until the hook clears the previous
  // student's map — otherwise we'd briefly re-apply the old step and flicker.
  const awaitingAnswersClearRef = useRef(false);

  useEffect(() => {
    awaitingAnswersClearRef.current = true;
    setActiveIndex(0);
    setScore(0);
    setIsFinished(false);
    sessionAnswersRef.current = {};
  }, [activeStudentId]);

  useEffect(() => {
    if (!isTeacher) {
      return;
    }
    // Local preview / teacher alone: don't sync step from empty answers —
    // that resets activeIndex to 0 and breaks the Next button.
    const hasStudentTarget = Boolean(activeStudentId || student_id);
    if (!hasStudentTarget || isPreview) {
      return;
    }
    // Empty answers while switching/loading: keep the reset from activeStudentId
    // above. Do not write — persistence is user-action only.
    if (!answers || !Object.keys(answers).length) {
      awaitingAnswersClearRef.current = false;
      return;
    }
    if (awaitingAnswersClearRef.current) {
      return;
    }
    const newActiveIndex = Number(answers["step"]?.answer);
    const newScore = Number(answers["score"]?.answer);
    if (!isNaN(newActiveIndex)) {
      setActiveIndex(newActiveIndex);
      setScore(isNaN(newScore) ? 0 : newScore);
    }
    const total = data?.questions?.length || 0;
    if (newActiveIndex >= total && newActiveIndex !== 0) {
      setIsFinished(true);
    } else {
      setIsFinished(false);
    }
  }, [
    answers,
    isTeacher,
    isPreview,
    student_id,
    activeStudentId,
    data?.questions?.length,
  ]);

  const questionStepAnswers = useMemo(() => {
    return answers?.[activeQuestion?.id];
  }, [answers, activeQuestion?.id]);

  const studentAnswerSummary = useMemo(() => {
    return (data.questions || []).map((question, index) => {
      const rawAnswer = answers?.[question.id]?.answer;
      let selectedMap: Record<string, boolean> = {};

      try {
        const parsed =
          typeof rawAnswer === "string" ? JSON.parse(rawAnswer) : rawAnswer;
        if (parsed?.selectedMap && typeof parsed.selectedMap === "object") {
          selectedMap = parsed.selectedMap;
        }
      } catch {
        // Keep the question in the summary even if its saved answer is invalid.
      }

      return {
        id: question.id,
        index,
        question: question.value,
        selectedOptions: question.options.filter(
          (option) => !!selectedMap[option.id]
        ),
      };
    });
  }, [answers, data.questions]);

  const showStudentAnswerSummary =
    isFinished &&
    isTeacher &&
    isLessonMode &&
    !isPresentationMode &&
    !!(activeStudentId || student_id);

  return (
    <div className="exercise-view-shell max-w-[886px]">
      <div className={`py-4 sm:py-6 md:py-7 lg:py-8 w-full exercise-view-head`}>
        <p
          className="exercise-view-title"
          style={{
            color: data.titleColor,
          }}
        >
          {data.title}
        </p>
        <p className="exercise-view-subtitle">
          {data.subtitle}
        </p>
        {!!data.description && (
          <p className="exercise-view-desc">
            {data.description}
          </p>
        )}
      </div>
      {!!image && (
        <div className="w-full max-w-full min-w-0">
          <Zoom>
            <img
              src={image.dataURL}
              alt=""
              className="block max-w-full h-auto max-h-[min(50vh,400px)] object-contain mx-auto"
            />
          </Zoom>
        </div>
      )}
      <div className={`py-4 sm:py-6 md:py-7 lg:py-8 w-full`}>
        <Card
          className="relative w-full max-w-[540px] min-w-0 mx-auto p-4 sm:p-6 md:p-8"
        >
          {isFinished ? (
            <>
              {showStudentAnswerSummary && (
                <div className="absolute right-2 top-2 z-10 sm:right-3 sm:top-3">
                  <ResponsiveTooltip
                    placement="bottom-end"
                    delay={0}
                    closeDelay={150}
                    classNames={{
                      content:
                        "max-w-[min(360px,calc(100vw-32px))] bg-white p-0 text-foreground shadow-xl",
                    }}
                    content={
                      <div className="max-h-[min(70vh,520px)] w-[360px] max-w-[calc(100vw-32px)] overflow-y-auto p-4">
                        <p className="mb-2 text-base font-semibold">
                          {i18n.t("lessons.testStudentAnswers")}
                        </p>
                        <div className="divide-y divide-[#ECEAF7]">
                          {studentAnswerSummary.map((item) => (
                            <div key={item.id} className="py-3 first:pt-1">
                              <p className="break-words text-sm font-semibold">
                                {item.index + 1}. {item.question}
                              </p>
                              <div className="mt-1.5 flex flex-col gap-1">
                                {item.selectedOptions.length ? (
                                  item.selectedOptions.map((option) => (
                                    <p
                                      key={option.id}
                                      className={`break-words text-sm font-medium ${
                                        option.isCorrect
                                          ? "text-[#15803D]"
                                          : "text-[#DC2626]"
                                      }`}
                                    >
                                      {option.value}
                                    </p>
                                  ))
                                ) : (
                                  <p className="text-sm font-medium text-[#DC2626]">
                                    {i18n.t("lessons.testNoAnswer")}
                                  </p>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    }
                  >
                    <Button
                      isIconOnly
                      size="sm"
                      variant="light"
                      className="min-h-9 min-w-9 touch-manipulation"
                      aria-label={i18n.t("lessons.testStudentAnswersAriaLabel")}
                    >
                      <Image src={InfoIcon} alt="" width={18} height={18} />
                    </Button>
                  </ResponsiveTooltip>
                </div>
              )}
              <p className="text-center text-xl sm:text-2xl md:text-[28px] font-semibold">
                Your score
              </p>
              <p className="text-center text-4xl sm:text-5xl md:text-[54px] font-semibold my-6 sm:my-8">
                {score}/{totalSteps}
              </p>
              <Button
                fullWidth
                color="primary"
                size="lg"
                onClick={() => onPressRestart()}
              >
                Restart
              </Button>
            </>
          ) : (
            <TestStep
              key={`${activeStudentId || student_id || 0}-${activeIndex}`}
              question={activeQuestion}
              onPressNext={onPressNext}
              setScore={setScore}
              writeAnswer={writeAnswer}
              answers={questionStepAnswers}
              isPresentationMode={isPresentationMode}
              onAnswerSubmitted={onAnswerSubmitted}
            />
          )}
          {!isFinished && (
            <div className="flex justify-between items-center gap-2 min-w-0">
              <div className="w-20 sm:w-[100px] min-w-0 shrink-0">
                {activeIndex !== 0 && (
                  <p
                    className="text-left mt-8 sm:mt-10 text-sm text-[#B7B7B7] cursor-pointer hover:underline"
                    onClick={onGoBack}
                  >
                    Back
                  </p>
                )}
              </div>
              <div className="w-20 sm:w-[100px] min-w-0 flex justify-center shrink-0">
                <p className="text-center mt-8 sm:mt-10 text-sm text-[#B7B7B7]">
                  {currentStep}/{totalSteps}
                </p>
              </div>
              <div className="w-20 sm:w-[100px] shrink-0" aria-hidden />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
};
