"use client";

import { ResponsiveTooltip } from "@/components/ResponsiveTooltip";
import { useTranslation } from "react-i18next";

type TProps = {
  k: string;
  defaultText: string;
};

export const MarathonFieldHelp = ({ k, defaultText }: TProps) => {
  const { t } = useTranslation();
  const text = t(k, { defaultValue: defaultText });
  const label = t("marathons.helpLabel", { defaultValue: "Справка" });

  return (
    <ResponsiveTooltip
      content={<span className="block max-w-[260px] text-sm leading-snug">{text}</span>}
      placement="top"
      delay={0}
      closeDelay={80}
    >
      <button
        type="button"
        aria-label={label}
        title={text}
        className="inline-flex size-4 shrink-0 items-center justify-center rounded-full border border-default-400 text-[10px] font-bold leading-none text-default-500"
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
        }}
        onPointerDown={(event) => {
          event.stopPropagation();
        }}
      >
        ?
      </button>
    </ResponsiveTooltip>
  );
};

export const MarathonLabelWithHelp = ({
  labelKey,
  labelDefault,
  helpKey,
  helpDefault,
}: {
  labelKey: string;
  labelDefault: string;
  helpKey: string;
  helpDefault: string;
}) => {
  const { t } = useTranslation();
  return (
    <span className="inline-flex items-center gap-1.5">
      <span>{t(labelKey, { defaultValue: labelDefault })}</span>
      <MarathonFieldHelp k={helpKey} defaultText={helpDefault} />
    </span>
  );
};
