"use client";

import { T } from "@/i18n/T";

export const BoardEditModeBanner = () => (
  <div className="shrink-0 bg-[#EBE9FE] px-3 py-1.5 text-center text-xs leading-snug text-[#4031C3] sm:px-6 sm:py-2.5 sm:text-base">
    <T k="boards.editingModeBanner" />
  </div>
);
