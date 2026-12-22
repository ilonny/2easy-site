"use client";
import { createContext, useEffect, useMemo, useState } from "react";
import { readFromLocalStorage } from "../utils";
import { TProfile } from "../types";
import { setSentryUser } from "@/lib/sentry";

type TContextValue = {
  isAuthorized: boolean;
  profile?: TProfile;
  setProfile?: (p: TProfile) => void;
  authIsLoading: boolean;
  isStudent?: boolean;
  createLessonModalIsVisible: boolean;
  setCreateLessonModalIsVisible: (val) => void;
};

export const AuthContext = createContext<TContextValue>({
  isAuthorized: false,
  authIsLoading: true,
});

export const AuthContextProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [profile, setProfile] = useState<TProfile>({});
  const [authIsLoading, setAuthIsLoading] = useState(true);

  const [createLessonModalIsVisible, setCreateLessonModalIsVisible] =
    useState(false);

  const isAuthorized = useMemo(() => {
    return !!(profile?.login || profile?.studentId || profile?.email);
  }, [profile?.login, profile?.studentId, profile?.email]);

  useEffect(() => {
    const profile = readFromLocalStorage("profile");
    setAuthIsLoading(false);
    if (profile) {
      const parsed = JSON.parse(profile);
      setProfile(parsed);
      setSentryUser(parsed);
      return;
    }
    setSentryUser(undefined);
  }, []);

  useEffect(() => {
    setSentryUser(profile);
  }, [profile]);
  return (
    <AuthContext.Provider
      value={{
        profile,
        setProfile,
        isAuthorized,
        authIsLoading,
        createLessonModalIsVisible,
        setCreateLessonModalIsVisible,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
