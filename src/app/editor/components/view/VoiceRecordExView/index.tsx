"use client";

import {
  FC,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ExerciseAttachedImages } from "../ImageDraw/ExerciseBgImage";
import { HtmlDrawableContent } from "../ImageDraw/HtmlDrawableContent";
import { AuthContext } from "@/auth";
import { useExAnswer } from "@/app/editor/hooks/useExAnswer";
import { useEditorLessonId } from "@/app/editor/hooks/useEditorLessonId";
import { useDebouncedCallback } from "use-debounce";
import { usePathname } from "next/navigation";
import { toast } from "react-toastify";
import i18n from "@/i18n/config";
import { T } from "@/i18n/T";
import {
  TVoiceAuthorRole,
  TVoiceClip,
  TVoicePromptAnswer,
  TVoiceRecordData,
} from "../../editor/VoiceRecord/types";
import { VoicePromptRecorder } from "./VoicePromptRecorder";

type TProps = {
  data: TVoiceRecordData;
  isPreview?: boolean;
  activeStudentId?: number;
  isPresentationMode?: boolean;
};

const htmlHasText = (html?: string) => {
  if (!html) return false;
  return !!String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
};

const parseClips = (raw: unknown): TVoiceClip[] => {
  if (!raw) return [];
  try {
    const parsed =
      typeof raw === "string"
        ? JSON.parse(raw || "{}")
        : (raw as TVoicePromptAnswer);
    if (!Array.isArray(parsed?.clips)) return [];
    return (parsed.clips as TVoiceClip[])
      .filter((c) => c && (c.path || c.localUrl))
      .map((c) => ({
        id: String(c.id || ""),
        path: String(c.path || ""),
        durationMs: Number(c.durationMs) || 0,
        peaks: Array.isArray(c.peaks) ? c.peaks.map(Number) : [],
        localUrl: c.localUrl,
        uploading: !!c.uploading,
        authorRole: c.authorRole === "teacher" ? "teacher" : "student",
        authorName: String(c.authorName || ""),
        authorId: c.authorId != null ? Number(c.authorId) : undefined,
      }));
  } catch {
    return [];
  }
};

/**
 * Union remote ∪ local by id. Remote order wins (includes teacher replies).
 * Local only overrides while uploading or when remote has no path yet.
 */
const mergeClips = (remote: TVoiceClip[], local: TVoiceClip[]) => {
  const byId = new Map<string, TVoiceClip>();
  remote.forEach((c) => byId.set(c.id, { ...c, localUrl: undefined }));
  local.forEach((c) => {
    const prev = byId.get(c.id);
    if (!prev) {
      byId.set(c.id, c);
      return;
    }
    if (c.uploading || (!prev.path && (c.localUrl || c.path))) {
      byId.set(c.id, {
        ...prev,
        ...c,
        // Drop blob URL once the server path exists — sticky localUrl used to
        // keep hydrate in "pending" forever and hide peer clips in practice.
        localUrl: prev.path || c.path ? undefined : c.localUrl,
      });
    }
  });
  const remoteIds = new Set(remote.map((c) => c.id));
  const ordered = remote.map((c) => byId.get(c.id)!).filter(Boolean);
  local.forEach((c) => {
    if (!remoteIds.has(c.id)) ordered.push(byId.get(c.id)!);
  });
  return ordered;
};

const displayName = (profile: {
  name?: string;
  surname?: string;
  login?: string;
} | null | undefined) => {
  const full = [profile?.name, profile?.surname].filter(Boolean).join(" ").trim();
  return full || profile?.login || "User";
};

export const VoiceRecordExView: FC<TProps> = ({
  data,
  isPreview = false,
  activeStudentId,
  isPresentationMode,
}) => {
  const lesson_id = useEditorLessonId();
  const pathname = usePathname();
  const isConstructorMode = !!pathname?.startsWith("/editor/");
  const profile = useContext(AuthContext)?.profile;
  const student_id = profile?.studentId;
  const isTeacher = profile?.role_id === 2 || profile?.role_id === 1;
  const ex_id = data?.id;

  // Voice clips must sync during a live lesson (teacher listen/record).
  // Do not pass presentation lock into the answer hook — that disables
  // getAnswers + polling and made teacher recordings disappear.
  // Faster poll so teacher replies appear without a full page reload.
  const { writeAnswer, answers, getAnswers } = useExAnswer({
    student_id,
    lesson_id: Number(lesson_id),
    ex_id: Number(ex_id),
    activeStudentId,
    isTeacher,
    isPresentationMode: false,
    syncRemoteToStudent: true,
    sleepDelay: isTeacher ? 3000 : 2000,
  });

  // Students are locked in presentation; teacher with a selected student can
  // still listen/record during a live lesson.
  const canPersist =
    !isPreview &&
    ((!!student_id && !isPresentationMode) ||
      (isTeacher && !!activeStudentId));
  // Constructor shows the mic so the exercise looks complete, but recording
  // starts only after the teacher opens a lesson with a student.
  const canRecord = canPersist || (!isPreview && isTeacher);

  const handleBeforeRecord = useCallback(() => {
    if (isTeacher && isConstructorMode) {
      toast(
        i18n.t("editor.voiceStartLessonToRecord", {
          defaultValue:
            "Начните урок с любым учеником, чтобы записать ему голос",
        }),
        { type: "warning" },
      );
      return false;
    }
    if (isTeacher && !activeStudentId) {
      toast(
        i18n.t("editor.voiceSelectStudent", {
          defaultValue: "Выберите ученика, чтобы слушать и записывать ответы",
        }),
        { type: "warning" },
      );
      return false;
    }
    return canPersist;
  }, [activeStudentId, canPersist, isConstructorMode, isTeacher]);

  const authorRole: TVoiceAuthorRole = isTeacher ? "teacher" : "student";
  const authorName = isTeacher
    ? displayName(profile)
    : displayName(profile);
  const authorId = isTeacher
    ? Number(profile?.id) || undefined
    : Number(student_id) || undefined;

  const prompts = useMemo(() => {
    if (Array.isArray(data?.prompts) && data.prompts.length) {
      return data.prompts;
    }
    return [];
  }, [data?.prompts]);

  const [clipsByPrompt, setClipsByPrompt] = useState<
    Record<string, TVoiceClip[]>
  >({});
  const dirtyRef = useRef<Set<string>>(new Set());
  const clipsByPromptRef = useRef(clipsByPrompt);
  clipsByPromptRef.current = clipsByPrompt;

  // Hydrate / refresh from server without wiping in-flight uploads.
  // Always union remote (teacher replies) into local — never ignore peer clips
  // just because a sticky localUrl kept us in "pending" mode.
  useEffect(() => {
    if (isPreview) return;
    setClipsByPrompt((prev) => {
      const next = { ...prev };
      prompts.forEach((p) => {
        const remote = parseClips(answers[p.id]?.answer);
        const local = prev[p.id] || [];
        const localPaths = local.filter((c) => c.path).map((c) => c.path);
        const remotePaths = new Set(remote.map((c) => c.path));
        const uploading = local.some((c) => c.uploading);
        const pendingBlob = local.some((c) => !!c.localUrl && !c.path);
        const pendingPaths = localPaths.some(
          (path) => path && !remotePaths.has(path),
        );
        const pendingLocal =
          dirtyRef.current.has(p.id) || uploading || pendingBlob || pendingPaths;

        next[p.id] = pendingLocal ? mergeClips(remote, local) : remote;

        if (
          dirtyRef.current.has(p.id) &&
          !uploading &&
          !pendingBlob &&
          localPaths.every((path) => !path || remotePaths.has(path))
        ) {
          dirtyRef.current.delete(p.id);
        }
      });
      return next;
    });
  }, [answers, prompts, isPreview]);

  const persistAnswer = useDebouncedCallback(
    async (q_id: string, clips: TVoiceClip[]) => {
      if (!canPersist) return;
      const payload: TVoicePromptAnswer = {
        clips: clips
          .filter((c) => c.path)
          .map(
            ({
              id,
              path,
              durationMs,
              peaks,
              authorRole: role,
              authorName: name,
              authorId: aid,
            }) => ({
              id,
              path,
              durationMs,
              peaks,
              authorRole: role,
              authorName: name,
              authorId: aid,
            }),
          ),
      };
      // Keep dirty until the next answers poll contains these paths.
      await writeAnswer(q_id, JSON.stringify(payload));
    },
    350,
  );

  useEffect(() => {
    if (isPreview) return;
    if (student_id || activeStudentId) {
      getAnswers(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [student_id, activeStudentId, isPreview, ex_id]);

  useEffect(() => {
    return () => {
      persistAnswer.flush();
    };
  }, [persistAnswer]);

  const handleClipsChange = useCallback(
    (promptId: string, clips: TVoiceClip[]) => {
      dirtyRef.current.add(promptId);
      setClipsByPrompt((prev) => ({ ...prev, [promptId]: clips }));
      const pendingUpload = clips.some(
        (c) => c.uploading || (!!c.localUrl && !c.path),
      );
      // Never write `clips:[]` while a local/upload is still pending — that
      // wiped the student answer on the server and the teacher saw nothing.
      if (!pendingUpload) {
        void persistAnswer(
          promptId,
          clips.filter((c) => !!c.path),
        );
      }
    },
    [persistAnswer],
  );

  const teacherNeedsStudent = isTeacher && !activeStudentId && !isPreview;
  const image = data?.images?.[0];

  return (
    <div className="exercise-view-shell max-w-[886px]">
      <div className="py-4 sm:py-6 md:py-7 lg:py-8 w-full max-w-[766px] mx-auto exercise-view-head">
        <p className="exercise-view-title" style={{ color: data.titleColor }}>
          {data.title}
        </p>
        {!!data.subtitle && (
          <p className="exercise-view-subtitle">{data.subtitle}</p>
        )}
        {!!data.description && (
          <p className="exercise-view-desc">{data.description}</p>
        )}
      </div>

      {!!image?.dataURL && (
        <div className="w-full max-w-full min-w-0 mb-4 sm:mb-6">
          <ExerciseAttachedImages
            images={(data as { images?: Array<{ dataURL?: string }> })?.images}
            exId={Number((data as { id?: number })?.id || 0)}
          />
        </div>
      )}

      {teacherNeedsStudent && (
        <p className="text-sm text-center text-[#9B93B5] mb-4 px-2">
          <T
            k="editor.voiceSelectStudent"
            defaultText="Выберите ученика, чтобы слушать и записывать ответы"
          />
        </p>
      )}

      <div className="pb-6 sm:pb-8 w-full max-w-[886px] mx-auto min-w-0 px-1 sm:px-2">
        {prompts.map((prompt, index) => {
          const clips = clipsByPrompt[prompt.id] || [];
          return (
            <div key={prompt.id} className="mb-8 w-full min-w-0">
              {htmlHasText(prompt.text) ? (
                <HtmlDrawableContent
                  html={prompt.text}
                  className="text-base sm:text-lg mb-4 font-medium break-words editorClassName"
                  exId={Number((data as { id?: number })?.id || 0)}
                  indexOffset={30 + index}
                />
              ) : prompts.length > 1 ? (
                <p className="text-sm text-[#9B93B5] mb-3">#{index + 1}</p>
              ) : null}
              <VoicePromptRecorder
                clips={clips}
                canRecord={canRecord}
                canDelete={canPersist}
                showPreviewHint={isConstructorMode || !canPersist}
                onBeforeRecord={handleBeforeRecord}
                authorRole={authorRole}
                authorName={authorName}
                authorId={authorId}
                onChange={(next) => handleClipsChange(prompt.id, next)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
