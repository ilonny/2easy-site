"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";

export type TImageDrawSession = {
  sessionId: number;
  isHomework: boolean;
  activeStudentId: number;
};

const ImageDrawSessionContext = createContext<TImageDrawSession>({
  sessionId: 0,
  isHomework: false,
  activeStudentId: 0,
});

export const ImageDrawSessionProvider = ({
  sessionId,
  isHomework,
  activeStudentId = 0,
  children,
}: {
  sessionId: number;
  isHomework: boolean;
  activeStudentId?: number;
  children: ReactNode;
}) => {
  const value = useMemo(
    () => ({
      sessionId,
      isHomework,
      activeStudentId,
    }),
    [sessionId, isHomework, activeStudentId],
  );
  return (
    <ImageDrawSessionContext.Provider value={value}>
      {children}
    </ImageDrawSessionContext.Provider>
  );
};

export const useImageDrawSession = () => useContext(ImageDrawSessionContext);
