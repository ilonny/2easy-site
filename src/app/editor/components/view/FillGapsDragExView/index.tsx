/* eslint-disable @next/next/no-img-element */
import Draggable from "react-draggable"; // Both at the same time
import {
  Dispatch,
  FC,
  MutableRefObject,
  SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { TField, TFillGapsDragData } from "../../editor/FillGapsDrag/types";
import {
  Button,
  Card,
  Chip,
  Input,
  Select,
  SelectItem,
} from "@nextui-org/react";
import { ResponsiveTooltip } from "@/components/ResponsiveTooltip";
import ReactDOM from "react-dom/client";
import styles from "./styles.module.css";
import { AuthContext } from "@/auth";
import { ExerciseAttachedImages } from "../ImageDraw/ExerciseBgImage";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { useExAnswer } from "@/app/editor/hooks/useExAnswer";
type TProps = {
  data: TFillGapsDragData;
  isPreview?: boolean;
};

type TGapId = string | number;

/** Mobile drag stores gap ids as strings; exercise JSON keeps them as numbers. */
const sameGapId = (
  a: TGapId | undefined | null,
  b: TGapId | undefined | null,
) => a != null && b != null && String(a) === String(b);

const hasGapId = (ids: TGapId[] | undefined, id: TGapId | undefined | null) =>
  !!ids?.some((x) => sameGapId(x, id));

const AnswerField: FC<{
  field: TField;
  isTeacher: boolean;
  isCorrect: boolean;
  dataId: number;
  errorAnswerId: number;
  incorrectIdsMap: any;
  isPresentationMode?: boolean;
}> = ({
  field,
  isTeacher,
  isCorrect,
  errorAnswerId,
  incorrectIdsMap,
  isPresentationMode,
}) => {
  const hasIncorrectAnswerForTeacher =
    isTeacher && !!incorrectIdsMap?.[field.id];

  const hideAnswerHints = !isTeacher || !!isPresentationMode;

  return (
    <ResponsiveTooltip
      isDisabled={hideAnswerHints}
      content={
        !hideAnswerHints ? (
          <div className="teacher-placeholer">{field.value}</div>
        ) : null
      }
    >
      <div
        className={`answer-wrapper mx-2 ${styles.answerDrop} ${isCorrect && "bg-success"} ${
          ((field.id == String(errorAnswerId) && !isCorrect) ||
            (hasIncorrectAnswerForTeacher && !isCorrect)) &&
          "bg-error"
        }`}
        data-id={field?.id}
        id={"answer-wrapper-" + field?.id}
        style={{
          display: "inline-block",
          lineHeight: "initial",
          minWidth: isCorrect ? "initial" : undefined,
          borderRadius: 30,
          position: "relative",
          fontSize: 18,
          top: -1,
        }}
      >
        <div className={`drag-word`}>
          <div className="flex items-center gap-1 px-1">
            {isCorrect && (
              <div className="success-placeholder">{field.value}</div>
            )}
            {!isCorrect && hasIncorrectAnswerForTeacher && (
              <div className="bg-error error-placeholder">
                {incorrectIdsMap?.[field.id]}
              </div>
            )}
          </div>
        </div>
      </div>
    </ResponsiveTooltip>
  );
};

const DraggableItem = (props: {
  field: TField;
  setActiveDragId: (id: number | null) => void;
  isIntersected: MutableRefObject<boolean>;
  isMissedIntersectedId: MutableRefObject<number>;
  onDrop: () => void;
  setCorrectIds: Dispatch<SetStateAction<TGapId[]>>;
  setErrorAnswerId: Dispatch<SetStateAction<number>>;
  isCorrect: boolean;
  activeDragId: number | null;
  setIncorrectIdsMap: Dispatch<SetStateAction<Record<string, string>>>;
  fields: TField[];
  correctIds: TGapId[];
  incorrectIdsMap: Record<string, string>;
  onPersist: (
    nextCorrect: number[],
    nextIncorrect: Record<string, string>
  ) => void;
}) => {
  const {
    field,
    setActiveDragId,
    isIntersected,
    isMissedIntersectedId,
    onDrop,
    setCorrectIds,
    isCorrect,
    activeDragId,
    setErrorAnswerId,
    setIncorrectIdsMap,
    fields,
    correctIds,
    incorrectIdsMap,
    onPersist,
  } = props;
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [isError, setIsError] = useState(false);
  const isActiveDrag = activeDragId === Number(field.id);

  const handleDrag = useCallback((id: number, x: number, y: number) => {
    setActiveDragId(id);
    setX(x);
    setY(y);
    try {
      //@ts-ignore
      const draggableRect = document
        ?.getElementById("draggable-" + id)
        .getBoundingClientRect();
      //@ts-ignore
      const droppableRect = document
        ?.getElementById("answer-wrapper-" + id)
        .getBoundingClientRect();

      const intersects = !(
        draggableRect.top > droppableRect.bottom ||
        draggableRect.bottom < droppableRect.top ||
        draggableRect.right < droppableRect.left ||
        draggableRect.left > droppableRect.right
      );
      isIntersected.current = intersects;
      if (!intersects) {
        isMissedIntersectedId.current = 0;
        //@ts-ignore
        const allWrappers = document
          ?.getElementById("draggable-" + id)
          ?.closest(".fill-the-gaps-draggable")
          .querySelectorAll(".answer-wrapper");
        const isAnyIntersects = Array.from(allWrappers)?.some((w) => {
          const droppableRect = w.getBoundingClientRect();
          const intersects = !(
            draggableRect.top > droppableRect.bottom ||
            draggableRect.bottom < droppableRect.top ||
            draggableRect.right < droppableRect.left ||
            draggableRect.left > droppableRect.right
          );
          if (intersects) {
            isMissedIntersectedId.current = w?.dataset?.id;
          }
          return intersects;
        });
      }
    } catch (err) {}
  }, []);

  if (isCorrect) {
    return null;
  }

  return (
    <Draggable
      key={field?.id}
      // bounds="parent"
      handle=".handle"
      // defaultPosition={{ x: 0, y: 0 }}
      position={{ x, y }}
      // grid={[25, 25]}
      scale={1}
      // onStart={() => setActiveField(field)}
      onDrag={(_e, data) => handleDrag(+field?.id, data.x, data.y)}
      onStop={() => {
        onDrop();
        setActiveDragId(null);
        if (isMissedIntersectedId.current && !isIntersected.current) {
          //maybe word is correct, but id is missed
          const isMissedIntersectValue = fields.find(
            (f) => f.id == isMissedIntersectedId.current
          )?.value;
          if (isMissedIntersectValue === field.value) {
            setCorrectIds((ids) => {
              const next = ids.concat(Number(isMissedIntersectedId.current));
              onPersist(next, incorrectIdsMap);
              return next;
            });
            setX(0);
            setY(0);
            return;
          }
          //
          setX(0);
          setY(0);
          setErrorAnswerId(isMissedIntersectedId.current);
          setTimeout(() => {
            setErrorAnswerId(0);
          }, 2000);

          //
          setIncorrectIdsMap((m) => {
            const next = {
              ...m,
              [isMissedIntersectedId.current]: field.value,
            };
            onPersist(correctIds, next);
            return next;
          });
          // return
        }
        if (!isIntersected.current) {
          setX(0);
          setY(0);
          return;
        }
        setCorrectIds((ids) => {
          const next = ids.concat(field?.id);
          onPersist(next, incorrectIdsMap);
          return next;
        });
      }}
    >
      <Chip
        id={"draggable-" + field?.id}
        size="md"
        color={isError ? "danger" : "primary"}
        className={`${
          isActiveDrag && "bg-[#271399]"
        } handle exercise-chip cursor-pointer ${styles.draggableChip} ${
          (field.value || "").trim().length > 36
            ? styles.chipSizeXLong
            : (field.value || "").trim().length > 20
            ? styles.chipSizeLong
            : styles.chipSizeDefault
        }`}
      >
        {field.value}
      </Chip>
    </Draggable>
  );
};

export const FillGapsDragExView: FC<TProps> = ({
  data,
  isPreview = false,
  ...rest
}) => {
  const image = data?.images?.[0];
  const { profile } = useContext(AuthContext);
  const [activeDragId, setActiveDragId] = useState<number | null>();
  const isIntersected = useRef(false);
  const isMissedIntersectedId = useRef<number>(0);
  const [errorAnswerId, setErrorAnswerId] = useState<number>(0);
  const [correctIds, setCorrectIds] = useState<TGapId[]>([]);
  const [incorrectIdsMap, setIncorrectIdsMap] = useState<Record<string, string>>(
    {}
  );
  const rootsMapRef = useRef(
    new Map<Element, ReturnType<typeof ReactDOM.createRoot>>()
  );

  const isTeacher = profile?.role_id === 2 || profile?.role_id === 1;

  const lesson_id = useEditorLessonId();
  const student_id = profile?.studentId;
  const ex_id = data?.id;
  const { writeAnswer, answers, getAnswers, resetSeq } = useExAnswer({
    student_id,
    lesson_id,
    ex_id,
    activeStudentId: rest.activeStudentId,
    isTeacher,
    isPresentationMode: rest?.isPresentationMode,
    syncRemoteToStudent: true,
  });

  const lastHydratedRawRef = useRef<string>("");

  const persist = useCallback(
    (nextCorrect: TGapId[], nextIncorrect: Record<string, string>) => {
      if (isPreview) return;
      if (!nextCorrect.length && !Object.keys(nextIncorrect).length) return;
      const payload = JSON.stringify({
        correctIds: nextCorrect,
        incorrectIdsMap: nextIncorrect,
      });
      lastHydratedRawRef.current = payload;
      void writeAnswer(data.id, payload);
    },
    [data.id, isPreview, writeAnswer]
  );

  useEffect(() => {
    lastHydratedRawRef.current = "";
    setCorrectIds([]);
    setIncorrectIdsMap({});
  }, [resetSeq]);

  const renderContent = useCallback(() => {
    document
      .querySelectorAll(
        `${".answerWrapperArea-" + (data?.id || 0).toString()} .answerWrapper`
      )
      .forEach((el) => {
        const id = el.id;
        const field = data.fields.find((f) => f.id == id);
        el.setAttribute("index", field?.id?.toString());
        let root = rootsMapRef.current.get(el);
        if (!root) {
          root = ReactDOM.createRoot(el);
          rootsMapRef.current.set(el, root);
        }
        root.render(
          <>
            {field && (
              <AnswerField
                field={field}
                isTeacher={profile?.role_id === 2 || profile?.role_id === 1}
                isCorrect={hasGapId(correctIds, field?.id)}
                dataId={data?.id}
                errorAnswerId={errorAnswerId}
                incorrectIdsMap={incorrectIdsMap}
                isPresentationMode={rest.isPresentationMode}
              />
            )}
          </>
        );
      });
  }, [
    data?.id,
    data.fields,
    profile?.role_id,
    correctIds,
    errorAnswerId,
    incorrectIdsMap,
    rest.isPresentationMode,
  ]);

  useEffect(() => {
    return () => {
      rootsMapRef.current.forEach((root) => {
        try {
          root.unmount();
        } catch {}
      });
      rootsMapRef.current.clear();
    };
  }, []);

  useEffect(() => {
    if (student_id) {
      getAnswers(true).then((a) => {
        try {
          const raw = a?.[data.id]?.answer || "";
          if (!raw) return;
          const parsedIds = JSON.parse(raw);
          lastHydratedRawRef.current = raw;
          setCorrectIds(parsedIds?.correctIds || []);
          setIncorrectIdsMap(parsedIds?.incorrectIdsMap || {});
        } catch (err) {}
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student_id]);

  useEffect(() => {
    const hasTarget = isTeacher ? !!rest.activeStudentId : !!student_id;
    if (!hasTarget) return;
    try {
      const raw = answers[data.id]?.answer;
      if (!raw) {
        // Empty poll must not wipe in-progress student work; real reset uses resetSeq.
        if (isTeacher) {
          lastHydratedRawRef.current = "";
          setCorrectIds([]);
          setIncorrectIdsMap({});
        }
        return;
      }
      if (raw === lastHydratedRawRef.current) return;
      const parsedIds = JSON.parse(raw);
      lastHydratedRawRef.current = raw;
      setCorrectIds(parsedIds?.correctIds || []);
      setIncorrectIdsMap(parsedIds?.incorrectIdsMap || {});
    } catch (err) {
      if (isTeacher) {
        lastHydratedRawRef.current = "";
        setCorrectIds([]);
        setIncorrectIdsMap({});
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, isTeacher, rest.activeStudentId, student_id]);

  useEffect(() => {
    renderContent();
  }, [renderContent]);

  const editableContent = useMemo(() => {
    return (
      <div
        className={
          "answerWrapperArea answerWrapperArea-" + (data?.id || 0).toString()
        }
        dangerouslySetInnerHTML={{ __html: data.dataText }}
      ></div>
    );
  }, [data.dataText, data?.id]);

  const sortedFields = useMemo(() => {
    return [...data.fields].sort(() => 0.5 - Math.random());
  }, [data.fields]);

  const onDrop = useCallback(() => {}, [activeDragId]);

  return (
    <div
      className={`${styles.root} fill-the-gaps-draggable exercise-view-shell max-w-[886px]`}
    >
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
      <div className={`pb-4 sm:pb-6 md:pb-7 lg:pb-8 w-full max-w-[886px] mx-auto`}>
        {!!image && (
          <div className="w-full max-w-full min-w-0 mb-6 sm:mb-8">
            <ExerciseAttachedImages
              images={(data as { images?: Array<{ dataURL?: string }> })?.images}
              exId={Number((data as { id?: number })?.id || 0)}
              imgClass="block m-auto max-w-full h-auto max-h-[min(50vh,400px)] object-contain"
            />
          </div>
        )}
        <div className={styles.pool}>
          {sortedFields.map((field) => {
            return (
              <div key={field?.id} className={styles.poolChipWrapper}>
                <DraggableItem
                  field={field}
                  setActiveDragId={setActiveDragId}
                  activeDragId={activeDragId}
                  isIntersected={isIntersected}
                  isMissedIntersectedId={isMissedIntersectedId}
                  onDrop={onDrop}
                  setCorrectIds={setCorrectIds}
                  isCorrect={hasGapId(correctIds, field?.id)}
                  setErrorAnswerId={setErrorAnswerId}
                  setIncorrectIdsMap={setIncorrectIdsMap}
                  fields={data.fields}
                  correctIds={correctIds}
                  incorrectIdsMap={incorrectIdsMap}
                  onPersist={persist}
                />
              </div>
            );
          })}
        </div>
        <Card className={`${styles.card} p-4 sm:p-6 md:p-8 lg:p-10 box relative mt-2 min-w-0`}>
          <div
            className={`${styles.content} flex flex-col gap-4 sm:gap-6 md:gap-8 lg:gap-10`}
            style={{ margin: "0 auto" }}
          >
            {editableContent}
          </div>
        </Card>
      </div>
    </div>
  );
};
