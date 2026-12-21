export type TJoinMessageKind =
  | "password_sent"
  | "not_in_list"
  | "seats_full"
  | "inactive"
  | "participant_inactive"
  | "already_joined"
  | "subscription_required"
  | "trial_open_link"
  | "wrong_password"
  | "participant_not_found"
  | "generic";

const codeOf = (res?: {
  code?: string;
  error?: string;
  message?: string;
} | null) =>
  String(res?.code || res?.error || "")
    .trim()
    .toUpperCase();

const messageOf = (res?: { message?: string } | null) =>
  String(res?.message || "").toLowerCase();

export const joinMessageKind = (res?: {
  success?: boolean;
  status?: number;
  code?: string;
  error?: string;
  message?: string;
} | null): TJoinMessageKind => {
  const code = codeOf(res);
  const message = messageOf(res);

  if (
    code === "EMAIL_NOT_IN_LIST" ||
    code === "NOT_IN_ALLOWLIST" ||
    code === "EMAIL_NOT_ALLOWED" ||
    code === "NOT_IN_LIST" ||
    message.includes("не в списке") ||
    message.includes("not in the list") ||
    message.includes("not on the list")
  ) {
    return "not_in_list";
  }
  if (
    code === "SEATS_FULL" ||
    message.includes("seats full") ||
    message.includes("набор закрыт") ||
    message.includes("мест нет")
  ) {
    return "seats_full";
  }
  if (
    code === "MARATHON_INACTIVE" ||
    code === "INACTIVE" ||
    message.includes("неактив") ||
    message.includes("inactive")
  ) {
    return "inactive";
  }
  if (
    code === "PARTICIPANT_INACTIVE" ||
    message.includes("доступ отключ") ||
    message.includes("participant inactive")
  ) {
    return "participant_inactive";
  }
  if (
    code === "TRIAL_OPEN_LINK_FORBIDDEN" ||
    message.includes("по ссылке недоступна")
  ) {
    return "trial_open_link";
  }
  if (
    code === "SUBSCRIPTION_REQUIRED" ||
    message.includes("subscription")
  ) {
    return "subscription_required";
  }
  if (
    code === "ALREADY_JOINED" ||
    code === "ALREADY_EXISTS" ||
    message.includes("уже") ||
    message.includes("already")
  ) {
    return "already_joined";
  }
  if (
    code === "INVALID_CREDENTIALS" ||
    message.includes("неверный логин") ||
    message.includes("неверный пароль") ||
    message.includes("wrong password") ||
    message.includes("invalid login")
  ) {
    return "wrong_password";
  }
  if (
    code === "PARTICIPANT_NOT_FOUND" ||
    message.includes("участник не найден") ||
    message.includes("participant not found")
  ) {
    return "participant_not_found";
  }
  if (res?.success) return "password_sent";
  return "generic";
};

export const JOIN_MESSAGE_DEFAULTS: Record<TJoinMessageKind, string> = {
  password_sent: "Пароль отправлен на почту",
  not_in_list: "Эта почта не в списке участников марафона",
  seats_full: "Набор закрыт: свободных мест нет",
  inactive: "Марафон сейчас неактивен",
  participant_inactive: "Доступ отключён учителем",
  already_joined: "Этот email уже в марафоне. Войдите с паролем из письма",
  subscription_required: "Учитель сейчас не может принимать участников",
  trial_open_link: "Регистрация по ссылке недоступна",
  wrong_password: "Неверный email или пароль",
  participant_not_found: "Этот email ещё не участвует в марафоне",
  generic: "Не удалось продолжить. Попробуйте ещё раз",
};
