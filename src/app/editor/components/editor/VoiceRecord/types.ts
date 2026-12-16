export type TVoiceRecordPrompt = {
  id: string;
  text: string;
};

export type TVoiceRecordData = {
  id?: number;
  title: string;
  titleColor: string;
  subtitle: string;
  description: string;
  sortIndex?: number;
  /** Hero image for the exercise (UI); persisted as `attachments` on save. */
  images?: Array<Record<string, string>>;
  prompts: TVoiceRecordPrompt[];
};

export type TVoiceAuthorRole = "student" | "teacher";

export type TVoiceClip = {
  id: string;
  path: string;
  durationMs: number;
  peaks: number[];
  authorRole: TVoiceAuthorRole;
  authorName: string;
  authorId?: number;
  /** Local blob URL before / alongside upload (client-only). */
  localUrl?: string;
  uploading?: boolean;
};

export type TVoicePromptAnswer = {
  clips: TVoiceClip[];
};

export const VOICE_RECORD_EX_TYPE = "voice-record";
export const MAX_VOICE_PROMPTS = 20;
export const MAX_CLIPS_PER_PROMPT = 12;
export const MAX_CLIP_MS = 3 * 60 * 1000;
export const WAVEFORM_BARS = 64;
