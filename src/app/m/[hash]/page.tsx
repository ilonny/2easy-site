"use client";

import { fetchGet, fetchPostJson } from "@/api";
import { AuthContext } from "@/auth";
import { writeToLocalStorage } from "@/auth/utils";
import { DictionaryModal } from "@/app/dictionary/components/DictionaryModal";
import { MarathonCover } from "@/app/marathons/components/MarathonCover";
import { marathonApi } from "@/app/marathons/lib/apiPaths";
import { marathonLessonPath } from "@/app/marathons/lib/paths";
import {
  isLessonLocked,
  lessonIdOf,
  lessonProgressLabel,
  lockReasonText,
  unwrapList,
  unwrapMarathon,
} from "@/app/marathons/lib/settings";
import type { TMarathonLesson } from "@/app/marathons/lib/types";
import { CatalogPageShell } from "@/components";
import { T } from "@/i18n/T";
import { Button, Input } from "@nextui-org/react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { FormEvent, useContext, useMemo, useState } from "react";
import {
  JOIN_MESSAGE_DEFAULTS,
  joinMessageKind,
} from "../lib/joinErrors";
import {
  isMarathonSessionProfile,
  readMarathonHash,
  writeMarathonHash,
} from "../lib/session";

type TStep = "email" | "password_sent" | "login" | "forgot";

type TStats = {
  lessons?: number;
  submitted?: number;
  completed?: number;
};

type TLeaderboardRow = {
  participant_id?: number;
  email?: string;
  name?: string;
  completed?: number;
  submitted?: number;
};

export default function MarathonPublicPage() {
  const params = useParams() as { hash: string };
  const hash = decodeURIComponent(String(params.hash || ""));
  const { profile, setProfile, authIsLoading } = useContext(AuthContext);
  const sessionHash = readMarathonHash(profile as { marathonHash?: string });
  const loggedIntoThis =
    Boolean(profile?.isStudent) &&
    isMarathonSessionProfile(profile) &&
    sessionHash === hash &&
    Boolean(hash);

  const [step, setStep] = useState<TStep>("email");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [messageKind, setMessageKind] = useState<
    keyof typeof JOIN_MESSAGE_DEFAULTS | null
  >(null);
  const [busy, setBusy] = useState(false);
  const [dictionaryOpen, setDictionaryOpen] = useState(false);

  const publicQuery = useQuery({
    queryKey: ["marathon-public", hash],
    enabled: Boolean(hash),
    queryFn: async () => {
      const res = await fetchGet({ path: marathonApi.public(hash) });
      return res.json();
    },
  });

  const publicData = publicQuery.data;
  const marathon = unwrapMarathon(publicData) || publicData;
  const inactive =
    publicData?.code === "MARATHON_INACTIVE" ||
    marathon?.is_active === false ||
    marathon?.is_active === 0;
  const seatsAvailable =
    marathon?.seats_available !== false &&
    marathon?.seatsAvailable !== false &&
    publicData?.seats_available !== false;
  const accessMode = String(marathon?.access_mode || "open_link");

  const lessonsQuery = useQuery({
    queryKey: ["marathon-public-lessons", hash],
    enabled: loggedIntoThis,
    queryFn: async () => {
      const res = await fetchGet({
        path: marathonApi.publicLessons(hash),
        isSecure: true,
      });
      const data = await res.json();
      return unwrapList<TMarathonLesson>(data, ["lessons", "list", "data"]);
    },
  });

  const statsQuery = useQuery({
    queryKey: ["marathon-public-stats", hash],
    enabled: loggedIntoThis && Boolean(marathon?.show_stats),
    queryFn: async () => {
      const res = await fetchGet({
        path: marathonApi.publicStats(hash),
        isSecure: true,
      });
      return res.json();
    },
  });

  const leaderboardQuery = useQuery({
    queryKey: ["marathon-public-leaderboard", hash],
    enabled: loggedIntoThis && Boolean(marathon?.show_leaderboard),
    queryFn: async () => {
      const res = await fetchGet({
        path: marathonApi.publicLeaderboard(hash),
        isSecure: true,
      });
      return res.json();
    },
  });

  const showMessage = (res: unknown) => {
    const kind = joinMessageKind(res as { code?: string; message?: string });
    setMessageKind(kind);
    return kind;
  };

  const onJoin = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessageKind(null);
    try {
      const res = await fetchPostJson({
        path: marathonApi.join(hash),
        data: { email: email.trim() },
      });
      const data = await res.json();
      const kind = showMessage(data);
      if (kind === "password_sent" || kind === "already_joined") {
        setStep(kind === "already_joined" ? "login" : "password_sent");
      }
    } finally {
      setBusy(false);
    }
  };

  const persistLogin = (data: Record<string, unknown>) => {
    const token = String(data.token || "");
    if (!token) return false;
    writeToLocalStorage("token", token);
    const nextProfile = {
      ...data,
      isStudent: data.isStudent !== false,
      studentId: Number(data.studentId || 0) || undefined,
      marathonHash: String(data.marathon_hash || hash),
      origin: "marathon",
    };
    writeToLocalStorage("profile", JSON.stringify(nextProfile));
    writeMarathonHash(hash);
    setProfile?.(nextProfile);
    return true;
  };

  const onLogin = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessageKind(null);
    try {
      const res = await fetchPostJson({
        path: marathonApi.login(hash),
        data: { email: email.trim(), password },
      });
      const data = await res.json();
      if (!persistLogin(data)) {
        showMessage(data);
      }
    } finally {
      setBusy(false);
    }
  };

  const onForgot = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setMessageKind(null);
    try {
      const res = await fetchPostJson({
        path: marathonApi.forgot(hash),
        data: { email: email.trim() },
      });
      const data = await res.json();
      const kind = showMessage(data);
      if (data?.success || kind === "password_sent") {
        setStep("login");
        setMessageKind("password_sent");
      }
    } finally {
      setBusy(false);
    }
  };

  const logout = () => {
    writeToLocalStorage("token", "");
    writeToLocalStorage("profile", "");
    writeMarathonHash("");
    setProfile?.({});
    setStep("login");
  };

  const title = marathon?.title || "Марафон";
  const cover = marathon?.cover || marathon?.image_path || "";

  const messageText = useMemo(() => {
    if (!messageKind) return "";
    return JOIN_MESSAGE_DEFAULTS[messageKind];
  }, [messageKind]);

  if (authIsLoading || publicQuery.isLoading) {
    return (
      <CatalogPageShell title={title}>
        <p className="text-center">
          <T k="marathons.loading" defaultText="Загрузка…" />
        </p>
      </CatalogPageShell>
    );
  }

  if (!marathon || publicQuery.data?.success === false) {
    const kind = joinMessageKind(publicQuery.data);
    return (
      <CatalogPageShell title={<T k="marathons.titlePage" defaultText="Марафон" />}>
        <p className="text-center">
          {kind === "generic" ? (
            <T
              k="marathons.notFound"
              defaultText="Марафон не найден или ссылка недействительна"
            />
          ) : (
            <T
              k={`marathons.joinError.${kind}`}
              defaultText={JOIN_MESSAGE_DEFAULTS[kind]}
            />
          )}
        </p>
      </CatalogPageShell>
    );
  }

  if (inactive && !loggedIntoThis) {
    return (
      <CatalogPageShell title={title}>
        <MarathonCover
          marathon={marathon}
          src={cover}
          className="mx-auto max-h-[240px] w-full max-w-[420px] rounded-[20px] object-cover"
        />
        <p className="text-center">
          <T
            k="marathons.inactiveMsg"
            defaultText={JOIN_MESSAGE_DEFAULTS.inactive}
          />
        </p>
      </CatalogPageShell>
    );
  }

  if (loggedIntoThis) {
    const lessons = lessonsQuery.data || [];
    const stats = (statsQuery.data?.stats || {}) as TStats;
    const leaderboard = unwrapList<TLeaderboardRow>(leaderboardQuery.data, [
      "leaderboard",
      "list",
      "data",
    ]);
    return (
      <CatalogPageShell title={title}>
        <MarathonCover
          marathon={marathon}
          src={cover}
          className="mx-auto max-h-[240px] w-full max-w-[720px] rounded-[20px] object-cover"
        />
        <ul className="mx-auto flex w-full max-w-[720px] flex-col gap-3">
          {lessons.map((lesson) => {
            const id = lessonIdOf(lesson);
            const locked = isLessonLocked(lesson);
            const progress = lessonProgressLabel(lesson);
            return (
              <li
                key={id}
                className="flex flex-wrap items-center gap-3 rounded-[14px] bg-brand-gray px-4 py-3"
              >
                <MarathonCover
                  src={lesson.image_path}
                  className="size-14 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{lesson.title || `Урок ${id}`}</p>
                  <p className="text-sm text-default-500">
                    {locked ? (
                      <T
                        k={`marathons.lock.${lesson.lock_reason || "closed"}`}
                        defaultText={lockReasonText(lesson.lock_reason)}
                      />
                    ) : (
                      <T k={progress.key} defaultText={progress.text} />
                    )}
                  </p>
                </div>
                {locked ? (
                  <span className="text-sm text-default-500">
                    <T k="marathons.locked" defaultText="Закрыт" />
                  </span>
                ) : (
                  <Button
                    as={Link}
                    href={marathonLessonPath(hash, id)}
                    color="primary"
                    size="sm"
                  >
                    <T k="marathons.openLesson" defaultText="Открыть" />
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
        {Boolean(marathon?.show_stats) && (
          <div className="mx-auto grid w-full max-w-[720px] gap-3 sm:grid-cols-3">
            <div className="rounded-[14px] bg-brand-gray p-4 text-center">
              <p className="text-2xl font-bold">{Number(stats.lessons || 0)}</p>
              <p className="text-sm text-default-500">
                <T k="marathons.statsLessons" defaultText="Уроков" />
              </p>
            </div>
            <div className="rounded-[14px] bg-brand-gray p-4 text-center">
              <p className="text-2xl font-bold">{Number(stats.submitted || 0)}</p>
              <p className="text-sm text-default-500">
                <T k="marathons.statsSubmitted" defaultText="Отправлено" />
              </p>
            </div>
            <div className="rounded-[14px] bg-brand-gray p-4 text-center">
              <p className="text-2xl font-bold">{Number(stats.completed || 0)}</p>
              <p className="text-sm text-default-500">
                <T k="marathons.statsCompleted" defaultText="Пройдено" />
              </p>
            </div>
          </div>
        )}
        {Boolean(marathon?.show_leaderboard) && (
          <div className="mx-auto w-full max-w-[720px]">
            <h2 className="mb-3 text-lg font-bold">
              <T k="marathons.showLeaderboard" defaultText="Таблица лидеров" />
            </h2>
            <ul className="flex flex-col gap-2">
              {leaderboard.map((row, index) => (
                <li
                  key={row.participant_id || row.email || index}
                  className="flex items-center justify-between rounded-[14px] bg-brand-gray px-4 py-3"
                >
                  <span>
                    {index + 1}. {row.name || row.email || `#${row.participant_id}`}
                  </span>
                  <span className="text-sm text-default-500">
                    {Number(row.completed || 0)} / {Number(row.submitted || 0)}
                  </span>
                </li>
              ))}
            </ul>
            {!leaderboard.length && (
              <p className="text-sm text-default-500">
                <T
                  k="marathons.leaderboardEmpty"
                  defaultText="Пока нет результатов"
                />
              </p>
            )}
          </div>
        )}
        <div className="flex flex-col items-center gap-3">
          <Button color="primary" onPress={() => setDictionaryOpen(true)}>
            <T k="dictionary.tab" defaultText="Словарь" />
          </Button>
          <Button variant="light" onPress={logout}>
            <T k="auth.logout" defaultText="Выйти" />
          </Button>
        </div>
        <DictionaryModal
          isOpen={dictionaryOpen}
          onClose={() => setDictionaryOpen(false)}
          source={{ kind: "marathon", hash }}
        />
      </CatalogPageShell>
    );
  }

  return (
    <CatalogPageShell title={title}>
      <MarathonCover
        marathon={marathon}
        src={cover}
        className="mx-auto max-h-[240px] w-full max-w-[420px] rounded-[20px] object-cover"
      />
      <p className="mx-auto max-w-[420px] text-center text-sm text-default-500">
        {accessMode === "email_allowlist" ? (
          <T
            k="marathons.joinHintAllowlist"
            defaultText="Войти могут только email из списка учителя. Укажите почту — пароль придёт письмом."
          />
        ) : (
          <T
            k="marathons.joinHintOpen"
            defaultText="Любой, у кого есть ссылка, может войти по своему email. Пароль придёт письмом."
          />
        )}
      </p>
      {!seatsAvailable && (
        <div className="mx-auto max-w-[420px] text-center">
          <p className="text-danger">
            <T
              k="marathons.seatsFull"
              defaultText={JOIN_MESSAGE_DEFAULTS.seats_full}
            />
          </p>
          <p className="mt-2 text-sm text-default-500">
            <T
              k="marathons.seatsFullLoginHint"
              defaultText="Новые участники сейчас не принимаются. Если пароль уже есть, войдите."
            />
          </p>
        </div>
      )}
      <div className="mx-auto w-full max-w-[420px]">
        {step === "email" && !seatsAvailable && (
          <div className="flex flex-col gap-4">
            <Button color="primary" onPress={() => setStep("login")}>
              <T k="marathons.havePassword" defaultText="У меня уже есть пароль" />
            </Button>
          </div>
        )}
        {step === "email" && seatsAvailable && (
          <form className="flex flex-col gap-4" onSubmit={onJoin}>
            <Input
              type="email"
              label={<T k="marathons.email" defaultText="Email" />}
              value={email}
              onValueChange={setEmail}
              isRequired
            />
            <Button color="primary" type="submit" isLoading={busy}>
              <T k="marathons.join" defaultText="Получить пароль" />
            </Button>
            <Button variant="light" onPress={() => setStep("login")}>
              <T k="marathons.havePassword" defaultText="У меня уже есть пароль" />
            </Button>
          </form>
        )}
        {(step === "password_sent" || step === "login") && (
          <form className="flex flex-col gap-4" onSubmit={onLogin}>
            {step === "password_sent" && (
              <p>
                <T
                  k="marathons.passwordSent"
                  defaultText={JOIN_MESSAGE_DEFAULTS.password_sent}
                />
              </p>
            )}
            <Input
              type="email"
              label={<T k="marathons.email" defaultText="Email" />}
              value={email}
              onValueChange={setEmail}
              isRequired
            />
            <Input
              type="password"
              label={<T k="marathons.password" defaultText="Пароль" />}
              value={password}
              onValueChange={setPassword}
              isRequired
            />
            <Button color="primary" type="submit" isLoading={busy}>
              <T k="marathons.login" defaultText="Войти" />
            </Button>
            <Button variant="light" onPress={() => setStep("forgot")}>
              <T k="marathons.forgot" defaultText="Забыли пароль" />
            </Button>
          </form>
        )}
        {step === "forgot" && (
          <form className="flex flex-col gap-4" onSubmit={onForgot}>
            <Input
              type="email"
              label={<T k="marathons.email" defaultText="Email" />}
              value={email}
              onValueChange={setEmail}
              isRequired
            />
            <Button color="primary" type="submit" isLoading={busy}>
              <T k="marathons.resend" defaultText="Выслать пароль" />
            </Button>
            <Button variant="light" onPress={() => setStep("login")}>
              <T k="marathons.backToLogin" defaultText="Назад ко входу" />
            </Button>
          </form>
        )}
        {messageText && messageKind !== "password_sent" && (
          <p className="mt-4 text-center text-danger">
            <T
              k={`marathons.joinError.${messageKind}`}
              defaultText={messageText}
            />
          </p>
        )}
      </div>
    </CatalogPageShell>
  );
}
