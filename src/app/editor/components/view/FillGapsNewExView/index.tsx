"use client";

/* eslint-disable @next/next/no-img-element */

import {
  Card,
  Chip,
  Input,
  Select,
  SelectItem,
  Tooltip,
} from "@nextui-org/react";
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
import { createPortal } from "react-dom";
import Zoom from "react-medium-image-zoom";
import "react-medium-image-zoom/dist/styles.css";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { AuthContext } from "@/auth";
import { useExAnswer } from "@/app/editor/hooks/useExAnswer";
import { getExerciseAnswerAccess } from "@/app/editor/helpers/exerciseAnswerAccess";
import {
  TFillGapsNewData,
  TFillGapsNewGap,
  TFillGapsNewMode,
  TSlateGapElement,
  TSlateParagraphElement,
  TSlateText,
} from "../../editor/FillGapsNew/types";
import styles from "./styles.module.css";

type TAnswerStatus = "correct" | "incorrect" | "neutral";
type TAnswersMap = Record<string, { value?: string; status?: TAnswerStatus }>;

type TPoolItem = { id: string; value: string; used: boolean };

/** Same gapId can appear more than once (copy/paste). First occurrence keeps the legacy key. */
function gapAnswerKey(gapId: string, occurrence: number) {
  return occurrence > 0 ? `${gapId}#${occurrence}` : String(gapId);
}

function parseGapAnswerKey(key: string): { gapId: string; occurrence: number } {
  const i = String(key).lastIndexOf("#");
  if (i > 0 && /^\d+$/.test(String(key).slice(i + 1))) {
    return { gapId: String(key).slice(0, i), occurrence: Number(key.slice(i + 1)) };
  }
  return { gapId: String(key), occurrence: 0 };
}

/** Pool chip type scale: readable by default, tighter for long phrases. */
function poolChipSizeClass(value: string) {
  const len = (value || "").trim().length;
  if (len > 36) return styles.chipSizeXLong;
  if (len > 20) return styles.chipSizeLong;
  return styles.chipSizeDefault;
}

/** Fisher–Yates; called once per stable drag-pool key, not on every render */
function shufflePoolItems(items: TPoolItem[]): TPoolItem[] {
  const copy = items.map((x) => ({ ...x }));
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = copy[i];
    copy[i] = copy[j];
    copy[j] = t;
  }
  return copy;
}

/** Сравнение ответов без учёта регистра (вписать / выбрать / перетащить) */
function normalizeGapAnswer(s: string): string {
  return (s || "").trim().toLowerCase();
}

/** Match a stored answer to an option; keys must be option ids (values may have spaces). */
function findGapOptionByAnswer(
  gap: TFillGapsNewGap | undefined,
  raw: string,
) {
  const norm = normalizeGapAnswer(raw);
  if (!gap || !norm) return undefined;
  return (gap.options || []).find(
    (o) => normalizeGapAnswer(o.value || "") === norm,
  );
}

/** Есть ли у пропуска непустой вариант, отмеченный как правильный */
function hasDefinedCorrectAnswer(gap: TFillGapsNewGap | undefined): boolean {
  if (!gap) return false;
  return (gap.options || []).some(
    (o) => o.isCorrect && (o.value || "").trim().length > 0,
  );
}

/** Текст подсказки для учителя: только непустые варианты, отмеченные как правильные */
function gapTooltipText(gap: TFillGapsNewGap | undefined): string {
  if (!hasDefinedCorrectAnswer(gap)) return "";
  const marked = (gap!.options || [])
    .filter((o) => o.isCorrect)
    .map((o) => (o.value || "").trim())
    .filter(Boolean);
  return Array.from(new Set(marked)).join(", ");
}

/** TouchEvent has no clientX; read from touches / changedTouches */
function getClientXY(e: any): { x: number; y: number } {
  if (typeof e?.clientX === "number" && typeof e?.clientY === "number") {
    return { x: e.clientX, y: e.clientY };
  }
  const t = e?.changedTouches?.[0] ?? e?.touches?.[0];
  if (t && typeof t.clientX === "number" && typeof t.clientY === "number") {
    return { x: t.clientX, y: t.clientY };
  }
  return { x: 0, y: 0 };
}

/**
 * Local draft while typing so parent re-renders (status / sizer / persist)
 * do not wipe mobile keyboard mid-keystroke.
 */
const GapTextInput: FC<{
  answerKey: string;
  exId: string | number | undefined;
  committedValue: string;
  isCorrectForGap: (raw: string) => boolean;
  buildWrapperClass: (status: TAnswerStatus) => string;
  buildInputTextClass: (status: TAnswerStatus) => string;
  onCommit: (raw: string, status: TAnswerStatus) => void;
  onDraftPersist: (raw: string, status: TAnswerStatus) => void;
}> = ({
  answerKey,
  exId,
  committedValue,
  isCorrectForGap,
  buildWrapperClass,
  buildInputTextClass,
  onCommit,
  onDraftPersist,
}) => {
  const [localValue, setLocalValue] = useState(committedValue);
  const [localStatus, setLocalStatus] = useState<TAnswerStatus>(() => {
    if (!committedValue.trim()) return "neutral";
    return isCorrectForGap(committedValue) ? "correct" : "incorrect";
  });
  const focusedRef = useRef(false);
  const dirtyRef = useRef(false);
  const draftTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (focusedRef.current || dirtyRef.current) return;
    setLocalValue(committedValue);
    setLocalStatus(
      !committedValue.trim()
        ? "neutral"
        : isCorrectForGap(committedValue)
          ? "correct"
          : "incorrect",
    );
  }, [committedValue, isCorrectForGap]);

  useEffect(() => {
    return () => {
      if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    };
  }, []);

  const evaluate = (raw: string): TAnswerStatus => {
    if (!raw.trim()) return "neutral";
    return isCorrectForGap(raw) ? "correct" : "incorrect";
  };

  const commit = (raw: string) => {
    const nextStatus = evaluate(raw);
    setLocalValue(raw);
    setLocalStatus(nextStatus);
    dirtyRef.current = false;
    if (draftTimerRef.current) {
      clearTimeout(draftTimerRef.current);
      draftTimerRef.current = null;
    }
    onCommit(raw, nextStatus);
  };

  const isEmptyAnswer = !localValue.trim();
  const wrapperClass = buildWrapperClass(localStatus);
  const inputTextClass = buildInputTextClass(localStatus);

  return (
    <span
      className={`${styles.gapInputSizer} ${isEmptyAnswer ? styles.gapInputSizerEmpty : ""} ${
        localStatus === "correct"
          ? styles.gapInputSizerBold
          : localStatus === "incorrect"
            ? styles.gapInputSizerSemibold
            : ""
      }`}
      data-value={localValue || "\u00a0"}
    >
      <Input
        size="sm"
        className={styles.gapInput}
        id={`fg-new-${exId}-${answerKey}`}
        name={`fg-new-${exId}-${answerKey}`}
        autoComplete="off"
        value={localValue}
        isDisabled={false}
        onFocus={() => {
          focusedRef.current = true;
        }}
        onValueChange={(val) => {
          const raw = val || "";
          dirtyRef.current = true;
          const nextStatus = evaluate(raw);
          setLocalValue(raw);
          setLocalStatus(nextStatus);
          if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
          draftTimerRef.current = setTimeout(() => {
            onDraftPersist(raw, nextStatus);
          }, 400);
        }}
        onKeyDown={(e) => {
          if ((e as any)?.key !== "Enter") return;
          try {
            e.preventDefault();
          } catch {}
          commit(String((e.target as any)?.value || localValue || ""));
        }}
        onBlur={(e) => {
          focusedRef.current = false;
          commit(String((e.target as any).value || localValue || ""));
        }}
        classNames={{
          inputWrapper: wrapperClass,
          input: "text-[16px] leading-5 " + inputTextClass,
        }}
      />
    </span>
  );
};

const FillGapsNewExViewImpl: FC<{
  data: TFillGapsNewData;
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

  const mode: TFillGapsNewMode = data.mode;
  const gapsById = useMemo(() => {
    const m = new Map<string, TFillGapsNewGap>();
    (data.gaps || []).forEach((g) => m.set(g.id, g));
    return m;
  }, [data.gaps]);

  const { canInteract, shouldPersistAnswers } = getExerciseAnswerAccess({
    isPreview,
    isViewMode,
    isTeacher,
    isPresentationMode,
    studentId: student_id,
    activeStudentId,
  });

  const [answersVersion, setAnswersVersion] = useState(0);
  const [serverHydrationVersion, setServerHydrationVersion] = useState(0);
  const answersRef = useRef<TAnswersMap>({});
  const userEditedRef = useRef(false);
  const lastHydratedRawRef = useRef<string>("");
  const [statusByGap, setStatusByGap] = useState<Record<string, TAnswerStatus>>(
    {},
  );
  const saveTimerRef = useRef<number | null>(null);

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
    setStatusByGap({});
    setServerHydrationVersion((v) => v + 1);
    setAnswersVersion((v) => v + 1);
  }, [resetSeq]);

  const hydrateFromRaw = useCallback((raw: string | undefined | null) => {
    if (!raw) return false;
    if (raw === lastHydratedRawRef.current) return false;
    try {
      const parsedRaw = JSON.parse(raw);
      const parsed: TAnswersMap = {};
      Object.keys(parsedRaw || {}).forEach((k) => {
        const v = parsedRaw[k];
        if (v && typeof v === "object")
          parsed[k] = { value: v.value, status: v.status };
        else parsed[k] = { value: String(v || ""), status: "neutral" };
      });
      answersRef.current = parsed;
      lastHydratedRawRef.current = raw;
      const m: Record<string, TAnswerStatus> = {};
      Object.keys(parsed).forEach((k) => {
        const s = parsed[k]?.status;
        if (s) m[k] = s;
      });
      setStatusByGap(m);
      setServerHydrationVersion((v) => v + 1);
      setAnswersVersion((v) => v + 1);
      return true;
    } catch {
      return false;
    }
  }, []);

  // initial load for lesson mode
  useEffect(() => {
    if (isPreview || !student_id) return;
    getAnswers(true).then((a) => {
      // Don't overwrite in-progress typing if the student already started
      if (userEditedRef.current) return;
      hydrateFromRaw(a?.[data.id]?.answer);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student_id, isPreview]);

  // Live updates + remote reset sync (teacher viewing student, or student receiving teacher fills)
  useEffect(() => {
    if (isPreview || !answers) return;
    const hasTarget = isTeacher ? !!activeStudentId : !!student_id;
    if (!hasTarget) return;
    // Don't clobber in-progress local edits (teacher typing for student, or student typing).
    if (userEditedRef.current) return;
    const raw = (answers as any)?.[data.id]?.answer;
    if (!raw) {
      // Empty poll must not wipe in-progress student work; real reset uses resetSeq.
      if (isTeacher && Object.keys(answersRef.current || {}).length > 0) {
        answersRef.current = {};
        lastHydratedRawRef.current = "";
        setStatusByGap({});
        setServerHydrationVersion((v) => v + 1);
        setAnswersVersion((v) => v + 1);
      }
      return;
    }
    hydrateFromRaw(raw);
  }, [
    answers,
    data.id,
    isPreview,
    isTeacher,
    activeStudentId,
    student_id,
    hydrateFromRaw,
  ]);

  const schedulePersist = useCallback(() => {
    if (!shouldPersistAnswers) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      try {
        const payload = JSON.stringify(answersRef.current);
        // Mark as hydrated before write resolves so the echo setAnswers
        // from writeAnswer does not re-render the whole exercise.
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

  const isCorrectForGap = useCallback(
    (gap: TFillGapsNewGap | undefined, v: string) => {
      const val = normalizeGapAnswer(v);
      if (!gap || !val) return false;
      if (mode === "input" && !hasDefinedCorrectAnswer(gap)) return true;
      return !!gap.options?.some(
        (o) => o.isCorrect && normalizeGapAnswer(o.value || "") === val,
      );
    },
    [mode],
  );

  const setAnswer = useCallback(
    (gapId: string, value: string, status: TAnswerStatus) => {
      userEditedRef.current = true;
      answersRef.current = {
        ...answersRef.current,
        [gapId]: { value, status },
      };
      setStatusByGap((m) => ({ ...m, [gapId]: status }));
      schedulePersist();
      setAnswersVersion((v) => v + 1);
    },
    [schedulePersist],
  );

  /** Persist draft without forcing a full tree re-render (mobile keyboard safe). */
  const persistDraftQuiet = useCallback(
    (gapId: string, value: string, status: TAnswerStatus) => {
      userEditedRef.current = true;
      answersRef.current = {
        ...answersRef.current,
        [gapId]: { value, status },
      };
      schedulePersist();
    },
    [schedulePersist],
  );

  const renderText = useCallback((t: TSlateText, idx: number) => {
    const style: any = {};
    if (t.bold) style.fontWeight = 700;
    if (t.italic) style.fontStyle = "italic";
    if (t.underline) style.textDecoration = "underline";
    if (t.color) style.color = t.color;
    return (
      <span key={idx} style={style}>
        {t.text}
      </span>
    );
  }, []);

  const [dragItemId, setDragItemId] = useState<string | null>(null);
  const dragValueRef = useRef("");
  const [dragXY, setDragXY] = useState({ x: 0, y: 0 });
  const grabOffsetRef = useRef({ dx: 40, dy: 18 });
  const portalRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    portalRef.current = document.body;
  }, []);

  const poolItems = useMemo<TPoolItem[]>(() => {
    const items: TPoolItem[] = [];
    (data.gaps || []).forEach((g) => {
      (g.options || []).forEach((o) => {
        const v = (o.value || "").trim();
        if (!v) return;
        items.push({ id: `${g.id}:${o.id}`, value: v, used: false });
      });
    });
    return items;
  }, [data.gaps]);

  const dragPoolKey = useMemo(() => {
    const ex = data.id ?? "new";
    const gapPart = (data.gaps || [])
      .map(
        (g) =>
          `${g.id}:${(g.options || []).map((o) => `${o.id}:${(o.value || "").trim()}`).join("|")}`,
      )
      .join(";");
    return `${ex}|${gapPart}`;
  }, [data.gaps, data.id]);

  const dragPoolStableRef = useRef<{ key: string; pool: TPoolItem[] } | null>(
    null,
  );
  const [pool, setPool] = useState<TPoolItem[]>([]);

  const applyUsedFlags = useCallback((items: TPoolItem[], parsed: TAnswersMap) => {
    const usedValues = new Set(
      Object.values(parsed)
        .filter((a) => a?.status === "correct" && (a.value || "").trim())
        .map((a) => normalizeGapAnswer(a.value || "")),
    );
    if (!usedValues.size) return items;
    const claimed = new Set<string>();
    return items.map((p) => {
      const key = normalizeGapAnswer(p.value);
      if (!usedValues.has(key) || claimed.has(p.id) || p.used) return p;
      claimed.add(p.id);
      usedValues.delete(key);
      return { ...p, used: true };
    });
  }, []);

  useEffect(() => {
    if (mode !== "drag") return;
    const prev = dragPoolStableRef.current;
    if (prev?.key === dragPoolKey) {
      return;
    }
    const shuffled = applyUsedFlags(
      shufflePoolItems(poolItems),
      answersRef.current,
    );
    dragPoolStableRef.current = { key: dragPoolKey, pool: shuffled };
    setPool(shuffled);
  }, [mode, dragPoolKey, poolItems, applyUsedFlags]);

  // After server hydrate / teacher sync, hide already-placed chips from the pool
  useEffect(() => {
    if (mode !== "drag" || !serverHydrationVersion) return;
    setPool((prev) => {
      if (!prev.length) return prev;
      const cleared = prev.map((p) => ({ ...p, used: false }));
      const next = applyUsedFlags(cleared, answersRef.current);
      dragPoolStableRef.current = {
        key: dragPoolKey,
        pool: next,
      };
      return next;
    });
  }, [mode, serverHydrationVersion, applyUsedFlags, dragPoolKey]);

  const onPointerDownChip = useCallback(
    (e: any, item: TPoolItem) => {
      if (!canInteract || mode !== "drag") return;
      try {
        if (e?.cancelable) e.preventDefault();
      } catch {}
      const { x, y } = getClientXY(e);
      try {
        if (
          typeof e?.pointerId === "number" &&
          (e.currentTarget as HTMLElement)?.setPointerCapture
        ) {
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        }
      } catch {}
      setDragItemId(item.id);
      dragValueRef.current = item.value;
      setDragXY({ x, y });
      try {
        const rect = (
          e.currentTarget as HTMLElement
        )?.getBoundingClientRect?.();
        if (rect)
          grabOffsetRef.current = { dx: x - rect.left, dy: y - rect.top };
      } catch {}
    },
    [canInteract, mode],
  );

  useEffect(() => {
    if (!dragItemId) return;
    let ended = false;
    const move = (e: any) => {
      try {
        if (e?.cancelable) e.preventDefault();
      } catch {}
      const { x, y } = getClientXY(e);
      setDragXY({ x, y });
    };
    const finish = (e: any) => {
      if (ended) return;
      ended = true;
      const { x, y } = getClientXY(e);
      const el = document.elementFromPoint(x, y) as HTMLElement | null;
      const drop = el?.closest?.("[data-gap-drop='1']") as HTMLElement | null;
      const answerKey = drop?.dataset?.answerKey || drop?.dataset?.gapId;
      const gapId = drop?.dataset?.gapId || parseGapAnswerKey(answerKey || "").gapId;
      if (answerKey && gapId) {
        const gap = gapsById.get(gapId);
        const word = dragValueRef.current;
        const ok = !!gap?.options?.some(
          (o) =>
            o.isCorrect &&
            normalizeGapAnswer(o.value || "") === normalizeGapAnswer(word),
        );
        setAnswer(answerKey, word, ok ? "correct" : "incorrect");
        if (ok) {
          setPool((prev) =>
            prev.map((p) => (p.id === dragItemId ? { ...p, used: true } : p)),
          );
        }
      }
      setDragItemId(null);
    };
    window.addEventListener("pointermove", move, { passive: false } as any);
    window.addEventListener("pointerup", finish, { passive: true } as any);
    window.addEventListener("pointercancel", finish, { passive: true } as any);
    window.addEventListener(
      "touchmove",
      move as any,
      { passive: false } as any,
    );
    window.addEventListener(
      "touchend",
      finish as any,
      { passive: false } as any,
    );
    window.addEventListener(
      "touchcancel",
      finish as any,
      { passive: false } as any,
    );
    return () => {
      window.removeEventListener("pointermove", move as any);
      window.removeEventListener("pointerup", finish as any);
      window.removeEventListener("pointercancel", finish as any);
      window.removeEventListener("touchmove", move as any);
      window.removeEventListener("touchend", finish as any);
      window.removeEventListener("touchcancel", finish as any);
    };
  }, [dragItemId, gapsById, setAnswer]);

  const renderGap = useCallback(
    (gapId: string, occurrence = 0) => {
      const gap = gapsById.get(gapId);
      const answerKey = gapAnswerKey(gapId, occurrence);
      const currentRaw = String(answersRef.current?.[answerKey]?.value || "");
      const current = currentRaw.trim();
      const status = statusByGap?.[answerKey] || "neutral";
      const tooltipContent = gapTooltipText(gap);
      const hideAnswerHints =
        !isTeacher || isPresentationMode || !tooltipContent;
      const teacherHintActive =
        isTeacher && !isPresentationMode && !!tooltipContent && !canInteract;
      const tooltipDisabled = hideAnswerHints;

      if (!gap) return <span style={{ padding: "0 6px" }} />;

      if (mode === "input") {
        const isTeacherView = isTeacher && !canInteract && !isPresentationMode;
        const buildWrapperClass = (s: TAnswerStatus) =>
          s === "correct"
            ? isTeacherView
              ? "bg-[#6EE7B7] border-2 border-[#16A34A] ring-2 ring-[#16A34A]/30"
              : "bg-[#A7F3D0] border border-[rgba(22,163,74,0.95)]"
            : s === "incorrect"
              ? isTeacherView
                ? "bg-[#FCA5A5] border-2 border-[#DC2626] ring-2 ring-[#DC2626]/25"
                : "bg-[#FEE2E2] border border-[rgba(220,38,38,0.75)]"
              : isTeacherView
                ? "bg-[#E0E7FF] border-2 border-[#4F46E5] ring-2 ring-[#4F46E5]/15"
                : "bg-white border border-[rgba(63,40,198,0.25)]";
        const buildInputTextClass = (s: TAnswerStatus) =>
          s === "correct"
            ? "!text-[#3F2A1D] font-bold"
            : s === "incorrect"
              ? "text-[#991B1B] font-semibold"
              : "text-[#111827]";

        const wrapperClass = buildWrapperClass(status);
        const inputTextClass = buildInputTextClass(status);
        const isEmptyAnswer = !current;

        const gapBody = !canInteract ? (
          <span
            className={`${styles.gapInputReadonly} ${isEmptyAnswer ? styles.gapInputReadonlyEmpty : ""} ${wrapperClass} ${inputTextClass}`}
          >
            {currentRaw || "\u00A0"}
          </span>
        ) : (
          <GapTextInput
            answerKey={answerKey}
            exId={ex_id}
            committedValue={currentRaw}
            isCorrectForGap={(raw) => isCorrectForGap(gap, raw)}
            buildWrapperClass={buildWrapperClass}
            buildInputTextClass={buildInputTextClass}
            onCommit={(raw, nextStatus) => setAnswer(answerKey, raw, nextStatus)}
            onDraftPersist={(raw, nextStatus) =>
              persistDraftQuiet(answerKey, raw, nextStatus)
            }
          />
        );

        return (
          <Tooltip
            isDisabled={tooltipDisabled}
            content={
              hideAnswerHints ? null : <div>{tooltipContent}</div>
            }
          >
            <span className={`relative ${styles.gapInputWrap}`}>
              {gapBody}
              {teacherHintActive && (
                <span
                  className="pointer-events-auto absolute inset-0 z-10 cursor-help rounded-medium"
                  aria-hidden
                />
              )}
            </span>
          </Tooltip>
        );
      }

      if (mode === "select") {
        const isTeacherView = isTeacher && !canInteract && !isPresentationMode;
        const triggerClass =
          status === "correct"
            ? isTeacherView
              ? "bg-[#6EE7B7] border-2 border-[#16A34A] ring-2 ring-[#16A34A]/30"
              : "bg-[#A7F3D0] border border-[rgba(22,163,74,0.95)]"
            : status === "incorrect"
              ? isTeacherView
                ? "bg-[#FCA5A5] border-2 border-[#DC2626] ring-2 ring-[#DC2626]/25"
                : "bg-[#FEE2E2] border border-[rgba(220,38,38,0.75)]"
              : isTeacherView
                ? "bg-[#E0E7FF] border-2 border-[#4F46E5] ring-2 ring-[#4F46E5]/15"
                : "bg-[#F7F7FF] border border-[rgba(63,40,198,0.25)]";
        const highlightCorrectInDropdown =
          isPreview || (isTeacher && !isPresentationMode);
        // Option values often have leading/trailing spaces; SelectItem keys must
        // be stable ids. selectedKeys used to pass trimmed text, so keys never
        // matched, NextUI cleared the selection and wiped the pending save.
        const selectedOption = findGapOptionByAnswer(gap, currentRaw);
        const selectedKeys = selectedOption?.id
          ? new Set([selectedOption.id])
          : new Set<string>();
        return (
          <Tooltip
            isDisabled={tooltipDisabled}
            content={
              hideAnswerHints ? null : <div>{tooltipContent}</div>
            }
          >
            <span className="relative inline-flex min-w-0 max-w-full">
              <Select
                size="sm"
                className={styles.gapSelect}
                key={answerKey}
                selectedKeys={selectedKeys}
                isDisabled={!canInteract}
                onSelectionChange={(keys) => {
                  if (!canInteract) return;
                  const id = Array.from(keys as Set<string>)[0];
                  if (id == null || id === "") return;
                  const opt = (gap.options || []).find((o) => o.id === id);
                  if (!opt) return;
                  const v = opt.value || "";
                  const ok = isCorrectForGap(gap, v);
                  setAnswer(answerKey, v, ok ? "correct" : "incorrect");
                }}
                classNames={{
                  trigger: triggerClass,
                  value:
                    "text-[16px] " +
                    (status === "correct"
                      ? "!text-[#3F2A1D] font-bold"
                      : status === "incorrect"
                        ? "text-[#991B1B] font-semibold"
                        : "text-[#111827]"),
                }}
              >
                {(gap.options || []).map((o) => (
                  <SelectItem
                    key={o.id}
                    textValue={(o.value || "").trim() || o.value || o.id}
                  >
                    <span
                      style={
                        highlightCorrectInDropdown && o.isCorrect
                          ? { color: "#059669", fontWeight: 800 }
                          : undefined
                      }
                    >
                      {o.value}
                    </span>
                  </SelectItem>
                ))}
              </Select>
              {teacherHintActive && (
                <span
                  className="pointer-events-auto absolute inset-0 z-10 cursor-help rounded-medium"
                  aria-hidden
                />
              )}
            </span>
          </Tooltip>
        );
      }

      return (
        <ResponsiveTooltip
          isDisabled={tooltipDisabled}
          content={
            hideAnswerHints ? null : <div>{tooltipContent}</div>
          }
        >
          <span className="relative inline-flex">
            <span
              data-gap-drop="1"
              data-gap-id={gapId}
              data-answer-key={answerKey}
              className={`${styles.gapDrop} ${
                status === "incorrect"
                  ? styles.gapDropIncorrect
                  : current
                    ? styles.gapDropFilled
                    : ""
              }`}
            >
              <span>{current || "\u00A0"}</span>
            </span>
            {teacherHintActive && (
              <span
                className="pointer-events-auto absolute inset-0 z-10 cursor-help rounded-full"
                aria-hidden
              />
            )}
          </span>
        </ResponsiveTooltip>
      );
    },
    [
      answersVersion,
      canInteract,
      ex_id,
      gapsById,
      isCorrectForGap,
      isPresentationMode,
      isPreview,
      isTeacher,
      mode,
      persistDraftQuiet,
      serverHydrationVersion,
      setAnswer,
      statusByGap,
    ],
  );

  const contentToRender = useMemo<TSlateParagraphElement[]>(() => {
    const v = Array.isArray(data.content) ? (data.content as any) : [];
    return v.length
      ? v
      : ([{ type: "paragraph", children: [{ text: "" }] }] as any);
  }, [data.content]);

  const contentWithOcc = useMemo(() => {
    const occ: Record<string, number> = {};
    return contentToRender.map((p) => ({
      ...p,
      children: (p.children || []).map((ch: any) => {
        if (ch?.type === "gap") {
          const id = String(ch.gapId || "");
          const n = occ[id] || 0;
          occ[id] = n + 1;
          return { ...ch, occurrence: n };
        }
        return ch;
      }),
    }));
  }, [contentToRender]);

  const image = (data as any)?.images?.[0];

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
          <Zoom>
            <img
              src={image.dataURL}
              alt=""
              className="block max-w-full h-auto max-h-[min(50vh,400px)] object-contain mx-auto"
            />
          </Zoom>
        </div>
      )}

      <Card className={styles.card}>
        {mode === "drag" && !!pool.filter((i) => !i.used).length && (
          <div className={styles.pool}>
            {pool
              .filter((i) => !i.used)
              .map((i) => {
                const chip = (
                  <Chip
                    color="primary"
                    className={`exercise-chip cursor-pointer select-none ${styles.draggableChip} ${poolChipSizeClass(i.value)}`}
                    onPointerDown={(e) => onPointerDownChip(e, i)}
                  >
                    {i.value}
                  </Chip>
                );
                const showChipHint =
                  isTeacher && !isPresentationMode && !canInteract && !!i.value;
                if (!showChipHint) {
                  return (
                    <span key={i.id} className={`inline-flex ${styles.poolChipWrapper}`}>
                      {chip}
                    </span>
                  );
                }
                return (
                  <ResponsiveTooltip
                    key={i.id}
                    content={<div>Вариант: {i.value}</div>}
                  >
                    <span className={`inline-flex ${styles.poolChipWrapper}`}>{chip}</span>
                  </ResponsiveTooltip>
                );
              })}
            {!!dragItemId &&
              !!portalRef.current &&
              createPortal(
                <div
                  className={styles.dragGhost}
                  style={{
                    transform: `translate3d(${dragXY.x - grabOffsetRef.current.dx}px, ${dragXY.y - grabOffsetRef.current.dy}px, 0)`,
                  }}
                >
                  <Chip
                    color="primary"
                    className={`exercise-chip ${styles.draggableChip} ${poolChipSizeClass(dragValueRef.current || "")}`}
                  >
                    {dragValueRef.current}
                  </Chip>
                </div>,
                portalRef.current,
              )}
          </div>
        )}

        <div
          className={`${styles.content} text-[16px] sm:text-[17px] md:text-[18px] leading-relaxed break-words [overflow-wrap:anywhere]`}
        >
          {contentWithOcc.map((p, pIdx) => {
            const children = (p.children || []) as Array<
              TSlateText | TSlateGapElement & { occurrence?: number }
            >;
            return (
              <p key={pIdx} style={{ marginBottom: 10 }}>
                {children.map((ch: any, idx) => {
                  if (ch?.type === "gap") {
                    const id = String(ch.gapId || "");
                    const n = Number(ch.occurrence || 0);
                    return (
                      <span
                        key={`${pIdx}-${idx}-${id}-${n}`}
                        className={styles.gapInline}
                      >
                        {renderGap(id, n)}
                      </span>
                    );
                  }
                  return renderText(ch as TSlateText, idx);
                })}
              </p>
            );
          })}
        </div>
      </Card>
    </div>
  );
};

export const FillGapsNewExView = memo(FillGapsNewExViewImpl);
