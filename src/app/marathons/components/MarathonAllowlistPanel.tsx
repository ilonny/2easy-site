"use client";

import { T } from "@/i18n/T";
import { Button, Textarea } from "@nextui-org/react";
import { useState } from "react";
import { parseAllowlistEmails } from "../lib/settings";
import type { TMarathonAllowlistRow } from "../lib/types";

type TProps = {
  rows: TMarathonAllowlistRow[];
  onAdd: (emails: string[]) => void;
  onRemove: (row: TMarathonAllowlistRow) => void;
  isBusy?: boolean;
};

export const MarathonAllowlistPanel = ({
  rows,
  onAdd,
  onRemove,
  isBusy,
}: TProps) => {
  const [raw, setRaw] = useState("");

  return (
    <div className="flex flex-col gap-4">
      <Textarea
        minRows={3}
        label={
          <T
            k="marathons.allowlistHint"
            defaultText="Email через запятую или с новой строки"
          />
        }
        value={raw}
        onValueChange={setRaw}
      />
      <Button
        color="primary"
        className="w-fit"
        isLoading={isBusy}
        onPress={() => {
          const emails = parseAllowlistEmails(raw);
          if (!emails.length) return;
          onAdd(emails);
          setRaw("");
        }}
      >
        <T k="marathons.addEmails" defaultText="Добавить в список" />
      </Button>
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <li
            key={`${row.id || ""}-${row.email}`}
            className="flex items-center justify-between rounded-[12px] bg-brand-gray px-3 py-2"
          >
            <span>{row.email}</span>
            <Button
              size="sm"
              variant="light"
              color="danger"
              onPress={() => onRemove(row)}
            >
              <T k="marathons.remove" defaultText="Убрать" />
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
};
