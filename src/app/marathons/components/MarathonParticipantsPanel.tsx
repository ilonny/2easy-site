"use client";

import { T } from "@/i18n/T";
import { Button, Input } from "@nextui-org/react";
import { useState } from "react";
import type { TMarathonParticipant } from "../lib/types";

type TProps = {
  participants: TMarathonParticipant[];
  onToggle: (participant: TMarathonParticipant, active: boolean) => void;
  onAdd?: (email: string) => void;
  isBusy?: boolean;
  seatUsed?: number | null;
  seatLimit?: number | null;
};

const isActive = (row: TMarathonParticipant) =>
  row.status
    ? String(row.status).toLowerCase() === "active"
    : row.is_active !== false && row.is_active !== 0;

export const MarathonParticipantsPanel = ({
  participants,
  onToggle,
  onAdd,
  isBusy,
  seatUsed,
  seatLimit,
}: TProps) => {
  const [email, setEmail] = useState("");
  const activeCount = participants.filter(isActive).length;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-default-500">
        {seatLimit != null && seatLimit > 0 ? (
          <T
            k="marathons.seatUsage"
            defaultText="Активных участников: {{used}} / {{limit}}"
            values={{ used: seatUsed ?? activeCount, limit: seatLimit }}
          />
        ) : (
          <T
            k="marathons.activeCount"
            defaultText="Активных участников: {{count}}"
            values={{ count: activeCount }}
          />
        )}
      </p>
      {onAdd && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            value={email}
            onValueChange={setEmail}
            label={<T k="marathons.participantEmail" defaultText="Email участника" />}
          />
          <Button
            color="primary"
            className="sm:self-end"
            isLoading={isBusy}
            onPress={() => {
              const next = email.trim();
              if (!next) return;
              onAdd(next);
              setEmail("");
            }}
          >
            <T k="marathons.invite" defaultText="Пригласить" />
          </Button>
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {participants.map((row) => {
          const active = isActive(row);
          return (
            <li
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] bg-brand-gray px-3 py-2"
            >
              <div>
                <p className="font-medium">{row.email || row.name || `#${row.id}`}</p>
                <p className="text-xs text-default-500">
                  {active ? (
                    <T k="marathons.active" defaultText="Активен" />
                  ) : (
                    <T k="marathons.inactive" defaultText="Отключён" />
                  )}
                </p>
              </div>
              <Button
                size="sm"
                variant={active ? "bordered" : "solid"}
                color={active ? "danger" : "primary"}
                isLoading={isBusy}
                onPress={() => onToggle(row, !active)}
              >
                {active ? (
                  <T k="marathons.deactivate" defaultText="Отключить" />
                ) : (
                  <T k="marathons.activate" defaultText="Включить" />
                )}
              </Button>
            </li>
          );
        })}
      </ul>
      {!participants.length && (
        <p className="text-sm text-default-500">
          <T k="marathons.noParticipants" defaultText="Пока нет участников" />
        </p>
      )}
    </div>
  );
};
