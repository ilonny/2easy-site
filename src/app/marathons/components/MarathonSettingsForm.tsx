"use client";

import { T } from "@/i18n/T";
import {
  Input,
  Radio,
  RadioGroup,
  Select,
  SelectItem,
  Switch,
} from "@nextui-org/react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { useTranslation } from "react-i18next";
import { canUseOpenLink, patchMarathonSettings } from "../lib/settings";
import type { TMarathonSettings } from "../lib/types";
import {
  MarathonFieldHelp,
  MarathonLabelWithHelp,
} from "./MarathonFieldHelp";

type TProps = {
  value: TMarathonSettings;
  onChange: Dispatch<SetStateAction<TMarathonSettings>>;
  subscription?: { subscribe_type_id?: number } | null;
  showTitle?: boolean;
};

const WEEKDAYS = [
  { id: 1, key: "marathons.weekday1", ru: "Понедельник" },
  { id: 2, key: "marathons.weekday2", ru: "Вторник" },
  { id: 3, key: "marathons.weekday3", ru: "Среда" },
  { id: 4, key: "marathons.weekday4", ru: "Четверг" },
  { id: 5, key: "marathons.weekday5", ru: "Пятница" },
  { id: 6, key: "marathons.weekday6", ru: "Суббота" },
  { id: 7, key: "marathons.weekday7", ru: "Воскресенье" },
];

const HELP = {
  modeOpen: {
    k: "marathons.help.modeOpen",
    ru: "Все уроки доступны сразу, как только марафон стартовал.",
  },
  modeClosed: {
    k: "marathons.help.modeClosed",
    ru: "Уроки закрыты, пока учитель не откроет их вручную на вкладке «Уроки».",
  },
  modeSequential: {
    k: "marathons.help.modeSequential",
    ru: "Следующий урок открывается после прохождения предыдущего.",
  },
  modeInterval: {
    k: "marathons.help.modeInterval",
    ru: "Уроки открываются по очереди через заданное число дней от старта.",
  },
  modeWeekday: {
    k: "marathons.help.modeWeekday",
    ru: "Новый урок открывается в выбранный день недели.",
  },
  intervalDays: {
    k: "marathons.help.intervalDays",
    ru: "Сколько дней ждать между открытием уроков. Можно указать от 1 до 7.",
  },
  weekday: {
    k: "marathons.help.weekday",
    ru: "В этот день недели открывается следующий урок марафона.",
  },
  delayedStart: {
    k: "marathons.help.delayedStart",
    ru: "До этой даты и времени уроки закрыты. Пустое поле — марафон стартует сразу. Для интервала и дня недели отсчёт тоже идёт от этой даты.",
  },
  teacherReview: {
    k: "marathons.help.teacherReview",
    ru: "Участник отправляет урок, а учитель на вкладке «Проверка» смотрит ответы и принимает или отклоняет работу. Без проверки урок засчитывается сразу после отправки.",
  },
  unlockSubmit: {
    k: "marathons.help.unlockSubmit",
    ru: "Следующий урок открывается, как только участник отправил предыдущий.",
  },
  unlockApprove: {
    k: "marathons.help.unlockApprove",
    ru: "Следующий урок открывается после того, как учитель принял предыдущий. Работает вместе с проверкой учителем.",
  },
  accessOpen: {
    k: "marathons.help.accessOpen",
    ru: "Любой, у кого есть ссылка, может войти по своему email.",
  },
  accessAllowlist: {
    k: "marathons.help.accessAllowlist",
    ru: "Войти могут только адреса из списка email.",
  },
  showStats: {
    k: "marathons.help.showStats",
    ru: "Участники видят свой прогресс по урокам марафона.",
  },
  showLeaderboard: {
    k: "marathons.help.showLeaderboard",
    ru: "Участники видят рейтинг по прогрессу в марафоне.",
  },
  isActive: {
    k: "marathons.help.isActive",
    ru: "Выключенный марафон недоступен участникам по ссылке.",
  },
} as const;

const OptionWithHelp = ({
  children,
  help,
}: {
  children: ReactNode;
  help: { k: string; ru: string };
}) => (
  <span className="inline-flex items-center gap-1.5">
    {children}
    <MarathonFieldHelp k={help.k} defaultText={help.ru} />
  </span>
);

export const MarathonSettingsForm = ({
  value,
  onChange,
  subscription,
  showTitle = true,
}: TProps) => {
  const { t } = useTranslation();
  const allowOpenLink = canUseOpenLink(subscription);
  const patch = (partial: Partial<TMarathonSettings>) =>
    onChange((prev) => patchMarathonSettings(prev, partial));

  return (
    <div className="flex flex-col gap-8">
      {showTitle && (
        <section className="flex flex-col gap-4">
          <Input
            label={<T k="marathons.title" defaultText="Название" />}
            value={value.title}
            onValueChange={(title) => patch({ title })}
            radius="sm"
            size="lg"
          />
          <div className="grid gap-4 md:grid-cols-2">
            <Select
              label={<T k="marathons.language" defaultText="Язык" />}
              selectedKeys={[value.language || "en"]}
              onSelectionChange={(keys) => {
                const next = Array.from(keys)[0];
                if (next) patch({ language: String(next) });
              }}
              radius="sm"
              size="lg"
            >
              <SelectItem key="en">English</SelectItem>
              <SelectItem key="es">Español</SelectItem>
              <SelectItem key="de">Deutsch</SelectItem>
              <SelectItem key="fr">Français</SelectItem>
              <SelectItem key="zh">中文</SelectItem>
              <SelectItem key="other">
                <T k="marathons.languageOther" defaultText="Другой" />
              </SelectItem>
            </Select>
            <Input
              label={
                <T k="marathons.direction" defaultText="Направление" />
              }
              value={value.direction}
              onValueChange={(direction) => patch({ direction })}
              radius="sm"
              size="lg"
            />
          </div>
        </section>
      )}

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold tracking-brand">
          <T k="marathons.progress" defaultText="Прохождение" />
        </h2>
        <RadioGroup
          value={value.progress_mode}
          onValueChange={(progress_mode) =>
            patch({
              progress_mode: progress_mode as TMarathonSettings["progress_mode"],
            })
          }
        >
          <Radio value="open">
            <OptionWithHelp help={HELP.modeOpen}>
              <T k="marathons.modeOpen" defaultText="Открытый — все уроки сразу" />
            </OptionWithHelp>
          </Radio>
          <Radio value="closed">
            <OptionWithHelp help={HELP.modeClosed}>
              <T
                k="marathons.modeClosed"
                defaultText="Закрытый — уроки открывает учитель"
              />
            </OptionWithHelp>
          </Radio>
          <Radio value="sequential">
            <OptionWithHelp help={HELP.modeSequential}>
              <T
                k="marathons.modeSequential"
                defaultText="Последовательный"
              />
            </OptionWithHelp>
          </Radio>
          <Radio value="interval">
            <OptionWithHelp help={HELP.modeInterval}>
              <T
                k="marathons.modeInterval"
                defaultText="Интервал 1–7 дней"
              />
            </OptionWithHelp>
          </Radio>
          <Radio value="weekday">
            <OptionWithHelp help={HELP.modeWeekday}>
              <T k="marathons.modeWeekday" defaultText="По дню недели" />
            </OptionWithHelp>
          </Radio>
        </RadioGroup>
        {value.progress_mode === "interval" && (
          <Input
            type="number"
            min={1}
            max={7}
            label={
              <MarathonLabelWithHelp
                labelKey="marathons.intervalDays"
                labelDefault="Дней между уроками"
                helpKey={HELP.intervalDays.k}
                helpDefault={HELP.intervalDays.ru}
              />
            }
            value={String(value.interval_days)}
            onValueChange={(raw) =>
              patch({ interval_days: Number(raw) || 1 })
            }
            className="max-w-[220px]"
          />
        )}
        {value.progress_mode === "weekday" && (
          <Select
            label={
              <MarathonLabelWithHelp
                labelKey="marathons.weekday"
                labelDefault="День недели"
                helpKey={HELP.weekday.k}
                helpDefault={HELP.weekday.ru}
              />
            }
            selectedKeys={[String(value.weekday)]}
            onSelectionChange={(keys) => {
              const next = Array.from(keys)[0];
              if (next) patch({ weekday: Number(next) });
            }}
            className="max-w-[280px]"
          >
            {WEEKDAYS.map((day) => (
              <SelectItem key={String(day.id)}>
                <T k={day.key} defaultText={day.ru} />
              </SelectItem>
            ))}
          </Select>
        )}
        <div className="flex max-w-[320px] flex-col gap-1.5">
          <div className="inline-flex items-center gap-1.5 text-sm text-foreground">
            <label htmlFor="marathon-delayed-start">
              <T k="marathons.delayedStart" defaultText="Отложенный старт" />
            </label>
            <MarathonFieldHelp
              k={HELP.delayedStart.k}
              defaultText={HELP.delayedStart.ru}
            />
          </div>
          <Input
            id="marathon-delayed-start"
            type="datetime-local"
            aria-label={t("marathons.delayedStart", {
              defaultValue: "Отложенный старт",
            })}
            value={value.delayed_start_at}
            onValueChange={(delayed_start_at) => patch({ delayed_start_at })}
          />
        </div>
        <Switch
          isSelected={value.teacher_review}
          onValueChange={(teacher_review) => patch({ teacher_review })}
        >
          <OptionWithHelp help={HELP.teacherReview}>
            <T
              k="marathons.teacherReview"
              defaultText="Проверка учителем"
            />
          </OptionWithHelp>
        </Switch>
        {value.progress_mode === "sequential" && (
          <RadioGroup
            label={
              <T
                k="marathons.unlockOn"
                defaultText="Следующий урок открывается"
              />
            }
            value={value.sequential_unlock_on}
            onValueChange={(sequential_unlock_on) =>
              patch({
                sequential_unlock_on:
                  sequential_unlock_on as TMarathonSettings["sequential_unlock_on"],
              })
            }
          >
            <Radio value="submit">
              <OptionWithHelp help={HELP.unlockSubmit}>
                <T k="marathons.unlockSubmit" defaultText="После отправки" />
              </OptionWithHelp>
            </Radio>
            <Radio value="approve">
              <OptionWithHelp help={HELP.unlockApprove}>
                <T k="marathons.unlockApprove" defaultText="После проверки" />
              </OptionWithHelp>
            </Radio>
          </RadioGroup>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold tracking-brand">
          <T k="marathons.access" defaultText="Доступ" />
        </h2>
        <RadioGroup
          value={
            !allowOpenLink && value.access_mode === "open_link"
              ? "email_allowlist"
              : value.access_mode
          }
          onValueChange={(access_mode) =>
            patch({
              access_mode: access_mode as TMarathonSettings["access_mode"],
            })
          }
        >
          <Radio value="open_link" isDisabled={!allowOpenLink}>
            <OptionWithHelp help={HELP.accessOpen}>
              <T
                k="marathons.accessOpen"
                defaultText="По ссылке — любой email"
              />
            </OptionWithHelp>
          </Radio>
          <Radio value="email_allowlist">
            <OptionWithHelp help={HELP.accessAllowlist}>
              <T
                k="marathons.accessAllowlist"
                defaultText="Только email из списка"
              />
            </OptionWithHelp>
          </Radio>
        </RadioGroup>
        {!allowOpenLink && (
          <p className="text-sm text-default-500">
            <T
              k="marathons.trialNoOpenLink"
              defaultText="На пробном тарифе доступ по ссылке недоступен"
            />
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-bold tracking-brand">
          <T k="marathons.extra" defaultText="Дополнительно" />
        </h2>
        <Switch
          isSelected={value.show_stats}
          onValueChange={(show_stats) => patch({ show_stats })}
        >
          <OptionWithHelp help={HELP.showStats}>
            <T k="marathons.showStats" defaultText="Статистика" />
          </OptionWithHelp>
        </Switch>
        <Switch
          isSelected={value.show_leaderboard}
          onValueChange={(show_leaderboard) => patch({ show_leaderboard })}
        >
          <OptionWithHelp help={HELP.showLeaderboard}>
            <T k="marathons.showLeaderboard" defaultText="Таблица лидеров" />
          </OptionWithHelp>
        </Switch>
        <Switch
          isSelected={value.is_active}
          onValueChange={(is_active) => patch({ is_active })}
        >
          <OptionWithHelp help={HELP.isActive}>
            <T k="marathons.isActive" defaultText="Марафон активен" />
          </OptionWithHelp>
        </Switch>
      </section>
    </div>
  );
};
