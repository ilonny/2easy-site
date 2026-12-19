/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @next/next/no-img-element */
import { FC, useContext, useEffect } from "react";
import { Card, Checkbox } from "@nextui-org/react";
import { TTextStickerData } from "../../editor/TextSticker/types";
import {
  ExerciseAttachedImages,
  ExerciseBgImage,
  IMAGE_DRAW_EDITOR_OFFSET,
} from "../ImageDraw/ExerciseBgImage";
import { useExAnswer } from "@/app/editor/hooks/useExAnswer";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { AuthContext } from "@/auth";

type TProps = {
  data: TTextStickerData;
  isPreview?: boolean;
};

const parseChecked = (raw?: string) => {
  if (!raw) return false;
  if (raw === "1" || raw === "true") return true;
  if (raw === "0" || raw === "false") return false;
  try {
    return !!JSON.parse(raw);
  } catch {
    return false;
  }
};

export const TextChecklistExView: FC<TProps> = ({
  data,
  isPreview = false,
  ...rest
}) => {
  const image = data?.images?.[0];
  const editorImage = data?.editorImages?.[0];

  const lesson_id = useEditorLessonId();
  const profile = useContext(AuthContext)?.profile;
  const student_id = profile?.studentId;
  const isTeacher = profile?.role_id === 2 || profile?.role_id === 1;
  const ex_id = data?.id;

  const { writeAnswer, answers, getAnswers, setAnswers } = useExAnswer({
    student_id,
    lesson_id,
    ex_id,
    activeStudentId: rest.activeStudentId,
    isTeacher,
    isPresentationMode: rest?.isPresentationMode,
    syncRemoteToStudent: true,
  });

  useEffect(() => {
    if (student_id || rest.activeStudentId) {
      getAnswers(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student_id, rest.activeStudentId]);

  return (
    <div className="exercise-view-shell max-w-[886px]">
      <div className={`py-4 sm:py-6 md:py-7 lg:py-8 w-full max-w-[766px] mx-auto exercise-view-head`}>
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
          <ExerciseAttachedImages
            images={(data as { images?: Array<{ dataURL?: string }> })?.images}
            exId={Number((data as { id?: number })?.id || 0)}
          />
        </div>
      )}
      <div className={`py-4 sm:py-6 md:py-7 lg:py-8 w-full max-w-[886px] mx-auto`}>
        <div className="flex flex-col md:flex-row md:flex-nowrap items-stretch justify-center mx-auto w-full min-w-0 gap-4 md:gap-6">
          <div className="w-full md:flex-1 md:basis-1/2 min-w-0">
            <Card className={`w-full p-3 sm:p-4 flex-col gap-2 h-full min-w-0`}>
              {data.stickers?.map((sticker, index) => {
                if (!sticker) {
                  return <></>;
                }
                const answerString =
                  answers[sticker]?.answer ?? answers[String(sticker)]?.answer;
                const isChecked = parseChecked(answerString);
                return (
                  <label
                    className="flex items-baseline gap-2"
                    key={index}
                    style={{ cursor: "pointer" }}
                  >
                    {rest.isView && !rest.isPresentationMode ? (
                      <Checkbox
                        size="lg"
                        color="primary"
                        onValueChange={(val) => {
                          const next = JSON.stringify(!!val);
                          setAnswers((prev: Record<string, any>) => ({
                            ...prev,
                            [sticker]: {
                              ...(prev?.[sticker] || {}),
                              q_id: sticker,
                              answer: next,
                            },
                          }));
                          writeAnswer(sticker, next);
                        }}
                        isSelected={isChecked}
                      />
                    ) : (
                      <Checkbox size="lg" color="primary" />
                    )}
                    <p className="text-base sm:text-lg break-words">{sticker}</p>
                  </label>
                );
              })}
            </Card>
          </div>
          {!!editorImage && (
            <div className="w-full md:flex-1 md:basis-1/2 min-w-0">
              <Card className={`w-full h-full min-w-0`}>
                {!!editorImage && (
                  <ExerciseBgImage
                    src={editorImage.dataURL}
                    exId={Number(data?.id || 0)}
                    imageIndex={IMAGE_DRAW_EDITOR_OFFSET}
                    imgClass="mx-auto w-full max-w-full h-auto object-contain"
                  />
                )}
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
