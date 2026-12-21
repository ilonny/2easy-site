import { readFromLocalStorage, writeToLocalStorage } from "@/auth/utils";
import {
  isMarathonSessionProfile,
  MARATHON_HASH_STORAGE_KEY,
  marathonHashFromProfile,
} from "@/app/marathons/lib/paths";

export { isMarathonSessionProfile, marathonHashFromProfile };

export const readMarathonHash = (profile?: unknown) => {
  const fromProfile = marathonHashFromProfile(profile);
  if (fromProfile) return fromProfile;
  // Storage is only a hash fallback for an already identified marathon profile.
  if (
    String((profile as { origin?: string } | null | undefined)?.origin || "")
      .trim()
      .toLowerCase() === "marathon"
  ) {
    return String(readFromLocalStorage(MARATHON_HASH_STORAGE_KEY) || "").trim();
  }
  return "";
};

export const writeMarathonHash = (hash: string) => {
  writeToLocalStorage(MARATHON_HASH_STORAGE_KEY, hash || "");
};

export const clearMarathonSession = () => {
  writeToLocalStorage(MARATHON_HASH_STORAGE_KEY, "");
};

export const isMarathonParticipantProfile = (profile?: {
  isStudent?: boolean;
  studentId?: number;
  marathonHash?: string;
  origin?: string;
} | null) => isMarathonSessionProfile(profile);
