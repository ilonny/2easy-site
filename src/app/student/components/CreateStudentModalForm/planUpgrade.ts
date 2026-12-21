export type TPlanUpgradeRequired = {
  code: "PLAN_UPGRADE_REQUIRED";
  liveCount: number | null;
  liveLimit: number | null;
  recommendedSize: "s" | "m" | "l" | "school" | null;
  needsSchool: boolean;
  message?: string;
};

const asNumber = (value: unknown): number | null => {
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
};

const readCode = (payload: Record<string, unknown>) =>
  String(
    payload.code || payload.error || payload.reason || payload.errorCode || "",
  )
    .trim()
    .toUpperCase();

export const parsePlanUpgradeRequired = (
  payload: unknown,
): TPlanUpgradeRequired | null => {
  if (!payload || typeof payload !== "object") return null;
  const data = payload as Record<string, unknown>;
  const code = readCode(data);
  const message = String(data.message || "");
  const matched =
    code === "PLAN_UPGRADE_REQUIRED" ||
    /PLAN_UPGRADE_REQUIRED/i.test(message);
  if (!matched) return null;

  const liveCount = asNumber(
    data.liveCount ?? data.live_count ?? data.n ?? data.studentCount,
  );
  const liveLimit = asNumber(data.liveLimit ?? data.live_limit ?? data.limit);
  const recommendedRaw = String(
    data.recommendedSize ?? data.recommended_size ?? data.upgradeTo ?? "",
  )
    .trim()
    .toLowerCase();
  const recommendedSize =
    recommendedRaw === "m" ||
    recommendedRaw === "l" ||
    recommendedRaw === "s" ||
    recommendedRaw === "school"
      ? recommendedRaw
      : null;
  const needsSchool =
    recommendedSize === "school" ||
    (liveCount != null && liveCount > 150) ||
    /школьн|school tariff|school plan/i.test(message);

  return {
    code: "PLAN_UPGRADE_REQUIRED",
    liveCount,
    liveLimit,
    recommendedSize: needsSchool ? "school" : recommendedSize,
    needsSchool,
    message: message || undefined,
  };
};
