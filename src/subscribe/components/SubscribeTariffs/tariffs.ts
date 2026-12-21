import type {
  TPlanSize,
  TSubscribePeriod,
  TSubscriptionBilling,
  TUpgradeQuote,
  TUpgradeTo,
} from "../../types";

export const PLAN_SIZE_ORDER: TPlanSize[] = ["s", "m", "l"];

export const PERIOD_DAYS: Record<TSubscribePeriod, number> = {
  month: 30,
  "3month": 90,
  year: 365,
};

export const PERIOD_TYPE_ID: Record<TSubscribePeriod, number> = {
  month: 2,
  year: 3,
  "3month": 4,
};

export const TYPE_ID_TO_PERIOD: Record<number, TSubscribePeriod | null> = {
  1: null,
  2: "month",
  3: "year",
  4: "3month",
};

export type TPlanSizeLimits = {
  live: number;
  marathon: number;
};

export const PLAN_LIMITS: Record<TPlanSize, TPlanSizeLimits> = {
  s: { live: 30, marathon: 60 },
  m: { live: 60, marathon: 120 },
  l: { live: 150, marathon: 300 },
};

export const TRIAL_LIMITS: TPlanSizeLimits = { live: 5, marathon: 10 };

export const PLAN_PRICES: Record<
  TPlanSize,
  Record<TSubscribePeriod, { price: number; oldPrice?: number }>
> = {
  s: {
    month: { price: 990 },
    "3month": { price: 2490, oldPrice: 2970 },
    year: { price: 8890, oldPrice: 11880 },
  },
  m: {
    month: { price: 1690 },
    "3month": { price: 4290, oldPrice: 5070 },
    year: { price: 15190, oldPrice: 20280 },
  },
  l: {
    month: { price: 3490 },
    "3month": { price: 8790, oldPrice: 10470 },
    year: { price: 31290, oldPrice: 41880 },
  },
};

export const SCHOOL_MARATHON_POOL = 250;

export const SCHOOL_MARATHON_ADDONS = [
  { seats: 100, amount: 690 },
  { seats: 200, amount: 990 },
  { seats: 500, amount: 1990 },
] as const;

/** Legacy period-only list (S prices) kept for older call sites. */
export const tariffs = (
  ["month", "3month", "year"] as TSubscribePeriod[]
).map((type) => ({
  title:
    type === "month"
      ? "Подписка на месяц"
      : type === "3month"
        ? "Подписка на 3 месяца"
        : "Подписка на год",
  color: type === "month" ? "#D2FF88" : type === "3month" ? "#FFA9CC" : "#B5E8FF",
  id: PERIOD_TYPE_ID[type],
  price: PLAN_PRICES.s[type].price,
  oldPrice: PLAN_PRICES.s[type].oldPrice,
  desc:
    type === "month"
      ? "/ в месяц"
      : type === "3month"
        ? "/ каждые 3 месяца"
        : "/ в год",
  type,
}));

export const normalizePlanSize = (value: unknown): TPlanSize => {
  const raw = String(value ?? "")
    .trim()
    .toLowerCase();
  if (raw === "m" || raw === "medium") return "m";
  if (raw === "l" || raw === "large") return "l";
  return "s";
};

export const periodFromTypeId = (
  subscribeTypeId: number | null | undefined,
): TSubscribePeriod => TYPE_ID_TO_PERIOD[Number(subscribeTypeId)] || "month";

export const isPaidPersonalType = (
  subscribeTypeId: number | null | undefined,
) => {
  const id = Number(subscribeTypeId);
  return id === 2 || id === 3 || id === 4;
};

export const getPlanPrice = (size: TPlanSize, period: TSubscribePeriod) =>
  PLAN_PRICES[size][period].price;

export const getPlanOldPrice = (size: TPlanSize, period: TSubscribePeriod) =>
  PLAN_PRICES[size][period].oldPrice;

export const isShorterPeriod = (
  selected: TSubscribePeriod,
  current: TSubscribePeriod,
) => PERIOD_DAYS[selected] < PERIOD_DAYS[current];

/** Mid-cycle upgrade keeps the paid period unless the teacher chose a longer one. */
export const resolveUpgradePeriod = (
  currentPeriod: TSubscribePeriod,
  selectedPeriod: TSubscribePeriod,
): TSubscribePeriod =>
  PERIOD_DAYS[selectedPeriod] > PERIOD_DAYS[currentPeriod]
    ? selectedPeriod
    : currentPeriod;

export const planSizeRank = (size: TPlanSize) => PLAN_SIZE_ORDER.indexOf(size);

export const nextUpgradeSizes = (current: TPlanSize): TPlanSize[] =>
  PLAN_SIZE_ORDER.filter((size) => planSizeRank(size) > planSizeRank(current));

const asNumber = (value: unknown): number | undefined => {
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
};

export const readPlanSize = (
  subscription?: TSubscriptionBilling | null,
): TPlanSize =>
  normalizePlanSize(subscription?.plan_size ?? subscription?.planSize);

const readUpgradeTo = (
  subscription?: TSubscriptionBilling | null,
): TUpgradeTo[] | null => {
  const raw = subscription?.upgradeTo ?? subscription?.upgrade_to;
  if (raw == null) return null;
  const list = Array.isArray(raw) ? raw : [raw];
  return list
    .map((item) => String(item).trim().toLowerCase())
    .filter((item): item is TUpgradeTo =>
      item === "s" || item === "m" || item === "l" || item === "school",
    );
};

export type TSeatSnapshot = {
  planSize: TPlanSize;
  isTrial: boolean;
  isPaid: boolean;
  liveCount: number | null;
  liveLimit: number;
  marathonCount: number | null;
  marathonLimit: number;
  upgradeTo: TPlanSize[];
  needsSchool: boolean;
};

export const readSeatSnapshot = (
  subscription?: TSubscriptionBilling | null,
): TSeatSnapshot => {
  const isPaid = Boolean(
    subscription?.success && isPaidPersonalType(subscription?.subscribe_type_id),
  );
  const isTrial = Boolean(
    subscription?.success && Number(subscription?.subscribe_type_id) === 1,
  );
  const planSize = isPaid ? readPlanSize(subscription) : "s";
  const fallback = isTrial ? TRIAL_LIMITS : PLAN_LIMITS[planSize];
  const liveLimit =
    asNumber(subscription?.liveLimit ?? subscription?.live_limit) ??
    fallback.live;
  const marathonLimit =
    asNumber(subscription?.marathonLimit ?? subscription?.marathon_limit) ??
    fallback.marathon;
  const liveCount =
    asNumber(subscription?.liveCount ?? subscription?.live_count) ?? null;
  const marathonCount =
    asNumber(subscription?.marathonCount ?? subscription?.marathon_count) ??
    null;
  const fromApi = readUpgradeTo(subscription);
  const upgradeTo = (fromApi || (isPaid ? nextUpgradeSizes(planSize) : [])).filter(
    (item): item is TPlanSize => item === "s" || item === "m" || item === "l",
  );
  const needsSchool =
    Boolean(fromApi?.includes("school")) ||
    (liveCount != null && liveCount > 150) ||
    (isPaid && planSize === "l" && liveCount != null && liveCount >= liveLimit);
  return {
    planSize,
    isTrial,
    isPaid,
    liveCount,
    liveLimit,
    marathonCount,
    marathonLimit,
    upgradeTo,
    needsSchool,
  };
};

export const calcClientUnusedDays = (
  dateEnd: string | Date | null | undefined,
  now: Date = new Date(),
) => {
  if (!dateEnd) return 0;
  const end = new Date(dateEnd).getTime();
  if (!Number.isFinite(end) || end <= now.getTime()) return 0;
  return Math.max(0, Math.floor((end - now.getTime()) / 86_400_000));
};

export const calcUpgradeQuote = (input: {
  currentSize: TPlanSize;
  currentPeriod: TSubscribePeriod;
  newSize: TPlanSize;
  newPeriod: TSubscribePeriod;
  unusedDays: number;
}): TUpgradeQuote => {
  const currentPrice = getPlanPrice(input.currentSize, input.currentPeriod);
  const newPrice = getPlanPrice(input.newSize, input.newPeriod);
  const periodDays = PERIOD_DAYS[input.currentPeriod];
  const unusedDays = Math.max(0, Number(input.unusedDays) || 0);
  const samePeriod = input.currentPeriod === input.newPeriod;
  const leftover = (currentPrice * unusedDays) / periodDays;
  const surcharge = samePeriod
    ? Math.round(((newPrice - currentPrice) * unusedDays) / periodDays)
    : Math.round(newPrice - leftover);
  const formula = samePeriod
    ? `round((${newPrice} − ${currentPrice}) × ${unusedDays} / ${periodDays})`
    : `${newPrice} − ${currentPrice} × ${unusedDays} / ${periodDays}`;
  return {
    unusedDays,
    periodDays,
    currentPrice,
    newPrice,
    currentSize: input.currentSize,
    newSize: input.newSize,
    currentPeriod: input.currentPeriod,
    newPeriod: input.newPeriod,
    samePeriod,
    formula,
    surcharge: Math.max(0, surcharge),
    source: "local",
  };
};

export const mergeUpgradeQuote = (
  local: TUpgradeQuote,
  api: Record<string, unknown> | null | undefined,
): TUpgradeQuote => {
  if (!api || typeof api !== "object") return local;
  const unusedDays = asNumber(api.unusedDays ?? api.unused_days);
  const surcharge = asNumber(
    api.surcharge ?? api.amount ?? api.upgradeSurcharge,
  );
  const formula =
    typeof api.formula === "string" && api.formula.trim()
      ? api.formula
      : local.formula;
  if (unusedDays == null && surcharge == null) return local;
  return {
    ...local,
    unusedDays: unusedDays ?? local.unusedDays,
    surcharge: surcharge ?? local.surcharge,
    formula,
    source: "api",
  };
};

export const formatSeatCount = (count: number | null, limit: number) =>
  `${count == null ? "—" : count} / ${limit}`;
