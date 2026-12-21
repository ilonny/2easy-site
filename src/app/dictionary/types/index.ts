export type TDictionaryItem = {
  id: number;
  studentId: number;
  lessonId: number | null;
  lessonName: string | null;
  sourceWord: string;
  translatedWord: string;
  sourceLanguageCode: string;
  targetLanguageCode: string;
  isLearned: boolean;
  isFavorite: boolean;
  createdBy: number | null;
  updatedBy: number | null;
  createdAt: string;
  updatedAt: string;
};

export type TLanguage = {
  code: string;
  name: string;
  nativeName: string;
};

export type TDictionaryListParams = {
  search?: string;
  isLearned?: boolean;
  lessonId?: number;
  sortField?: string;
  sortOrder?: "asc" | "desc";
};

export type TTranslateResult = {
  sourceWord: string;
  translatedWord: string;
};

export type TCreateWordPayload = {
  sourceWord: string;
  translatedWord: string;
  sourceLanguageCode?: string;
  targetLanguageCode?: string;
  lessonId?: number;
};

/** Default CRM dictionary keyed by student id. */
export type TDictionaryCrmSource = {
  kind: "crm";
  studentId: number;
};

/** Marathon participant dictionary keyed by public hash. */
export type TDictionaryMarathonSource = {
  kind: "marathon";
  hash: string;
};

export type TDictionarySource =
  | TDictionaryCrmSource
  | TDictionaryMarathonSource;

/**
 * Hook/component input. A bare number stays CRM `studentId` so existing
 * callers keep compiling and hitting `/dictionary/:id`.
 */
export type TDictionarySourceInput =
  | number
  | TDictionarySource
  | null
  | undefined;

export type TLessonBulkCreateWordsResult = {
  lessonId: number;
  totalStudents: number;
  createdCount: number;
  skippedCount: number;
  created: TDictionaryItem[];
  skipped: Array<{ studentId: number; reason: "duplicate" }>;
};

export type DictionaryTab = "unlearned" | "learned" | "training";

export type TrainingMode = "cards" | "quizOptions" | "quizInput";

export type TrainingStep = "modes" | "words";

export type TSpeechPlaybackState = {
  activeId: string | null;
  isLoading: boolean;
};

export type TSynthesizeSpeechPayload = {
  text: string;
  languageCode?: string;
};

