export type TSubscribePeriod = "month" | "3month" | "year";

export type TPlanSize = "s" | "m" | "l";

export type TPaymentKind = "subscribe" | "plan_upgrade";

export type TUpgradeTo = TPlanSize | "school";

export type TSubscriptionBilling = {
  success?: boolean;
  subscribe_type_id?: number;
  dateEnd?: string | Date | null;
  plan_size?: string | null;
  planSize?: string | null;
  liveCount?: number | null;
  live_count?: number | null;
  liveLimit?: number | null;
  live_limit?: number | null;
  marathonCount?: number | null;
  marathon_count?: number | null;
  marathonLimit?: number | null;
  marathon_limit?: number | null;
  upgradeTo?: TUpgradeTo[] | TUpgradeTo | null;
  upgrade_to?: TUpgradeTo[] | TUpgradeTo | null;
  hasPersonalSubscription?: boolean;
  isSchoolSubscription?: boolean;
};

export type TUpgradeQuote = {
  unusedDays: number;
  periodDays: number;
  currentPrice: number;
  newPrice: number;
  currentSize: TPlanSize;
  newSize: TPlanSize;
  currentPeriod: TSubscribePeriod;
  newPeriod: TSubscribePeriod;
  samePeriod: boolean;
  formula: string;
  surcharge: number;
  source: "api" | "local";
};
