export type TMarathonAccessMode = "open_link" | "email_allowlist";

export type TMarathonProgressMode =
  | "open"
  | "closed"
  | "sequential"
  | "interval"
  | "weekday";

export type TMarathonUnlockOn = "submit" | "approve";

export type TMarathon = {
  id: number;
  hash?: string;
  public_hash?: string;
  public_path?: string;
  title?: string;
  language?: string;
  direction?: string;
  cover?: string | null;
  image_path?: string;
  image_id?: number | string;
  access_mode?: TMarathonAccessMode;
  progress_mode?: TMarathonProgressMode;
  interval_days?: number;
  weekday?: number;
  weekdays?: number[] | string | null;
  delayed_start_at?: string | null;
  teacher_review?: boolean | number;
  sequential_unlock_on?: TMarathonUnlockOn;
  show_stats?: boolean | number;
  show_leaderboard?: boolean | number;
  is_active?: boolean | number;
  seats_available?: boolean;
  seatsAvailable?: boolean;
  participant_count?: number;
  active_participant_count?: number;
};

export type TMarathonAccessOverride = "open" | "closed" | "close" | null;

export type TMarathonLesson = {
  id?: number;
  marathon_id?: number;
  marathon_lesson_id?: number;
  lesson_id?: number;
  source_lesson_id?: number | null;
  is_marathon_copy?: boolean | number | null;
  created_from_id?: number | null;
  created_from_2easy?: boolean | number | null;
  title?: string;
  image_path?: string;
  image_id?: number | string | null;
  sort_index?: number;
  access_override?: TMarathonAccessOverride | string | null;
  locked?: boolean;
  lock_reason?: string;
  allowed?: boolean;
  completed?: boolean;
  submitted?: boolean;
  approved?: boolean;
  rejected?: boolean;
};

export type TMarathonParticipant = {
  id: number;
  email?: string;
  name?: string;
  status?: string;
  is_active?: boolean | number;
  student_id?: number;
};

export type TMarathonProgressRow = {
  id?: number;
  marathon_id?: number;
  participant_id: number;
  marathon_lesson_id: number;
  submitted_at?: string | Date | null;
  approved_at?: string | Date | null;
  rejected_at?: string | Date | null;
  completed?: number | boolean | null;
};

export type TMarathonAnswer = {
  id?: number;
  lesson_id?: number;
  ex_id?: number;
  q_id?: string | null;
  student_id?: number;
  answer?: string | null;
  other?: string | null;
};

export type TMarathonProgressPayload = {
  participants: TMarathonParticipant[];
  lessons: TMarathonLesson[];
  progress: TMarathonProgressRow[];
};

export type TMarathonAllowlistRow = {
  id?: number;
  email: string;
};

export type TMarathonSettings = {
  title: string;
  language: string;
  direction: string;
  access_mode: TMarathonAccessMode;
  progress_mode: TMarathonProgressMode;
  interval_days: number;
  weekday: number;
  delayed_start_at: string;
  teacher_review: boolean;
  sequential_unlock_on: TMarathonUnlockOn;
  show_stats: boolean;
  show_leaderboard: boolean;
  is_active: boolean;
};
