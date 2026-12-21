"use client";

import { fetchGet } from "@/api";
import { T } from "@/i18n/T";
import { Button, Spinner } from "@nextui-org/react";
import { useMemo, useState } from "react";
import { marathonApi } from "../lib/apiPaths";
import {
  lessonIdOf,
  marathonLessonRowId,
  marathonReviewStatusOf,
  progressRowOf,
  unwrapList,
} from "../lib/settings";
import type {
  TMarathonAnswer,
  TMarathonLesson,
  TMarathonParticipant,
  TMarathonProgressRow,
} from "../lib/types";

type TProps = {
  marathonId: number;
  participants: TMarathonParticipant[];
  lessons: TMarathonLesson[];
  progress: TMarathonProgressRow[];
  teacherReview?: boolean;
  sequentialUnlockOn?: string;
  isBusy?: boolean;
  onReview: (args: {
    participantId: number;
    marathonLessonId: number;
    approved: boolean;
  }) => void;
};

const statusText = (status: ReturnType<typeof marathonReviewStatusOf>) => {
  if (status === "approved") return "Принято";
  if (status === "rejected") return "Отклонено";
  if (status === "submitted") return "На проверке";
  return "Нет ответа";
};

export const MarathonReviewPanel = ({
  marathonId,
  participants,
  lessons,
  progress,
  teacherReview,
  sequentialUnlockOn,
  isBusy,
  onReview,
}: TProps) => {
  const [openKey, setOpenKey] = useState("");
  const [answers, setAnswers] = useState<TMarathonAnswer[]>([]);
  const [answersBusy, setAnswersBusy] = useState(false);

  const titledLessons = useMemo(
    () =>
      lessons.map((row) => ({
        ...row,
        marathonLessonId: marathonLessonRowId(row),
        lessonId: lessonIdOf(row),
      })),
    [lessons],
  );

  const loadAnswers = async (participantId: number, marathonLessonId: number) => {
    const key = `${participantId}:${marathonLessonId}`;
    setOpenKey(key);
    setAnswersBusy(true);
    try {
      const res = await fetchGet({
        path: marathonApi.participantAnswers(
          marathonId,
          participantId,
          marathonLessonId,
        ),
        isSecure: true,
      });
      const data = await res.json();
      setAnswers(unwrapList<TMarathonAnswer>(data, ["answers", "list", "data"]));
    } finally {
      setAnswersBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-default-500">
        {teacherReview ? (
          <T
            k="marathons.reviewEnabled"
            defaultText="Проверка учителем включена. После принятия урока последовательный режим может открыть следующий."
          />
        ) : (
          <T
            k="marathons.reviewOptional"
            defaultText="Прогресс участников. Принятие ответа нужно, если включена проверка или открытие следующего урока «после проверки»."
          />
        )}
      </p>
      {sequentialUnlockOn === "approve" && (
        <p className="text-sm text-default-500">
          <T
            k="marathons.unlockOnApproveHint"
            defaultText="Следующий урок откроется после принятия предыдущего."
          />
        </p>
      )}
      {!participants.length && (
        <p className="text-sm text-default-500">
          <T k="marathons.noParticipants" defaultText="Пока нет участников" />
        </p>
      )}
      {participants.map((participant) => (
        <section
          key={participant.id}
          className="flex flex-col gap-2 rounded-[14px] bg-brand-gray p-3"
        >
          <p className="font-medium">
            {participant.email || participant.name || `#${participant.id}`}
          </p>
          <ul className="flex flex-col gap-2">
            {titledLessons.map((lesson) => {
              const row = progressRowOf(
                progress,
                participant.id,
                lesson.marathonLessonId,
              );
              const status = marathonReviewStatusOf(row);
              const key = `${participant.id}:${lesson.marathonLessonId}`;
              const showing = openKey === key;
              return (
                <li
                  key={key}
                  className="flex flex-col gap-2 rounded-[12px] bg-white px-3 py-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p>{lesson.title || `Урок ${lesson.lessonId}`}</p>
                      <p className="text-xs text-default-500">
                        <T
                          k={`marathons.review.${status}`}
                          defaultText={statusText(status)}
                        />
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="bordered"
                        onPress={() =>
                          void loadAnswers(
                            participant.id,
                            lesson.marathonLessonId,
                          )
                        }
                      >
                        <T k="marathons.openAnswers" defaultText="Ответы" />
                      </Button>
                      <Button
                        size="sm"
                        color="primary"
                        isLoading={isBusy}
                        isDisabled={status === "idle"}
                        onPress={() =>
                          onReview({
                            participantId: participant.id,
                            marathonLessonId: lesson.marathonLessonId,
                            approved: true,
                          })
                        }
                      >
                        <T k="marathons.approve" defaultText="Принять" />
                      </Button>
                      <Button
                        size="sm"
                        color="danger"
                        variant="bordered"
                        isLoading={isBusy}
                        isDisabled={status === "idle"}
                        onPress={() =>
                          onReview({
                            participantId: participant.id,
                            marathonLessonId: lesson.marathonLessonId,
                            approved: false,
                          })
                        }
                      >
                        <T k="marathons.reject" defaultText="Отклонить" />
                      </Button>
                    </div>
                  </div>
                  {showing && (
                    <div className="rounded-lg bg-brand-gray px-3 py-2 text-sm">
                      {answersBusy ? (
                        <Spinner size="sm" />
                      ) : answers.length ? (
                        <ul className="flex flex-col gap-1">
                          {answers.map((answer, index) => (
                            <li key={answer.id || index}>
                              #{answer.ex_id || "?"}
                              {answer.q_id ? ` / ${answer.q_id}` : ""}:{" "}
                              {answer.answer || answer.other || "—"}
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <T
                          k="marathons.noAnswers"
                          defaultText="Ответов пока нет"
                        />
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
};
