"use client";

import { T } from "@/i18n/T";
import { Accordion, AccordionItem } from "@nextui-org/react";
import Link from "next/link";
import { useMemo } from "react";
import { marathonReviewLessonPath } from "../lib/paths";
import {
  lessonIdOf,
  marathonLessonRowId,
  marathonReviewStatusOf,
  progressRowOf,
} from "../lib/settings";
import type {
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
}: TProps) => {
  const titledLessons = useMemo(
    () =>
      lessons.map((row) => ({
        ...row,
        marathonLessonId: marathonLessonRowId(row),
        lessonId: lessonIdOf(row),
      })),
    [lessons],
  );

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
      {!!participants.length && (
        <Accordion selectionMode="multiple" variant="splitted">
          {participants.map((participant) => {
            const title =
              participant.email || participant.name || `#${participant.id}`;
            const pendingCount = titledLessons.filter((lesson) => {
              const row = progressRowOf(
                progress,
                participant.id,
                lesson.marathonLessonId,
              );
              return marathonReviewStatusOf(row) === "submitted";
            }).length;
            return (
              <AccordionItem
                key={String(participant.id)}
                aria-label={title}
                title={<span className="font-medium">{title}</span>}
                subtitle={
                  pendingCount ? (
                    <T
                      k="marathons.reviewPendingCount"
                      defaultText="На проверке: {{count}}"
                      values={{ count: pendingCount }}
                    />
                  ) : (
                    <T
                      k="marathons.reviewLessonCount"
                      defaultText="Уроков: {{count}}"
                      values={{ count: titledLessons.length }}
                    />
                  )
                }
              >
                <ul className="flex flex-col gap-2 pb-2">
                  {titledLessons.map((lesson) => {
                    const row = progressRowOf(
                      progress,
                      participant.id,
                      lesson.marathonLessonId,
                    );
                    const status = marathonReviewStatusOf(row);
                    const key = `${participant.id}:${lesson.marathonLessonId}`;
                    return (
                      <li key={key}>
                        <Link
                          href={marathonReviewLessonPath(
                            marathonId,
                            participant.id,
                            lesson.marathonLessonId,
                          )}
                          className="flex flex-col gap-2 rounded-[12px] bg-brand-gray px-3 py-2"
                        >
                          <p>{lesson.title || `Урок ${lesson.lessonId}`}</p>
                          <p className="text-xs text-default-500">
                            <T
                              k={`marathons.review.${status}`}
                              defaultText={statusText(status)}
                            />
                          </p>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </AccordionItem>
            );
          })}
        </Accordion>
      )}
    </div>
  );
};
