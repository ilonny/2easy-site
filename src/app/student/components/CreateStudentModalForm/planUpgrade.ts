import type { TSubscriptionBilling } from "../../../../subscribe/types";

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

const readPlanSize = (value: unknown): "s" | "m" | "l" => {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase();
  if (raw === "m" || raw === "medium") return "m";
  if (raw === "l" || raw === "large") return "l";
  return "s";
};

const liveLimitFor = (
  subscription: TSubscriptionBilling | null | undefined,
) => {
  const fromApi = asNumber(subscription?.liveLimit ?? subscription?.live_limit);
  if (fromApi != null) return fromApi;
  const typeId = Number(subscription?.subscribe_type_id);
  if (subscription?.success && typeId === 1) return 5;
  const size = readPlanSize(subscription?.plan_size ?? subscription?.planSize);
  return size === "m" ? 60 : size === "l" ? 150 : 30;
};

const nextUpgradeSize = (
  subscription: TSubscriptionBilling | null | undefined,
): "s" | "m" | "l" | "school" | null => {
  const raw = subscription?.upgradeTo ?? subscription?.upgrade_to;
  const list = (Array.isArray(raw) ? raw : raw != null ? [raw] : [])
    .map((item) => String(item).trim().toLowerCase())
    .filter(
      (item): item is "s" | "m" | "l" | "school" =>
        item === "s" || item === "m" || item === "l" || item === "school",
    );
  if (list[0]) return list[0];
  const size = readPlanSize(subscription?.plan_size ?? subscription?.planSize);
  if (size === "s") return "m";
  if (size === "m") return "l";
  return "school";
};

export const planUpgradeFromSubscription = (
  subscription?: TSubscriptionBilling | null,
  options?: {
    isSchool?: boolean;
    liveCountFallback?: number | null;
  },
): TPlanUpgradeRequired | null => {
  if (options?.isSchool || subscription?.isSchoolSubscription) return null;
  const liveCount =
    asNumber(subscription?.liveCount ?? subscription?.live_count) ??
    (options?.liveCountFallback != null ? options.liveCountFallback : null);
  const liveLimit = liveLimitFor(subscription);
  if (liveCount == null || liveCount < liveLimit) return null;
  const size = readPlanSize(subscription?.plan_size ?? subscription?.planSize);
  const needsSchool =
    liveCount > 150 ||
    nextUpgradeSize(subscription) === "school" ||
    (size === "l" && liveCount >= liveLimit);
  return {
    code: "PLAN_UPGRADE_REQUIRED",
    liveCount,
    liveLimit,
    recommendedSize: needsSchool ? "school" : nextUpgradeSize(subscription),
    needsSchool,
  };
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
