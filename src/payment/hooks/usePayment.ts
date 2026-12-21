import { fetchGet, fetchPostJson } from "@/api";
import { SibscribeContext } from "@/subscribe/context";
import type { TPaymentKind, TPlanSize, TSubscribePeriod } from "@/subscribe/types";
import { useCallback, useContext, useEffect, useState } from "react";

export type TCreatePaymentInput = {
  type: TSubscribePeriod;
  period?: TSubscribePeriod;
  size?: TPlanSize;
  kind?: TPaymentKind;
  phone: string;
  promocode?: string;
  email?: string;
};

export const usePayment = () => {
  const { getSubscribe } = useContext(SibscribeContext);
  const [paymentIsLoading, setPaymentIsLoading] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<
    "success" | "error" | undefined
  >();
  const [paymentErrorReason, setPaymentErrorReason] = useState<
    string | undefined
  >();

  const createPayment = useCallback(async (input: TCreatePaymentInput) => {
    setPaymentIsLoading(true);
    setPaymentErrorReason(undefined);
    const period = input.period || input.type;
    const size = input.size || "s";
    const kind = input.kind || "subscribe";
    const res = await fetchPostJson({
      path: "/payment/create-payment",
      isSecure: true,
      data: {
        type: period,
        period,
        size,
        kind,
        phone: input.phone,
        promocode: input.promocode?.trim().toLowerCase(),
        email: input.email,
      },
    });
    try {
      const data = await res.json();
      if (data?.success) {
        setPaymentStatus("success");
      } else {
        setPaymentStatus("error");
        setPaymentErrorReason(data?.reason);
      }
      return data;
      } catch {
        setPaymentStatus("error");
        setPaymentErrorReason(undefined);
    } finally {
      setPaymentIsLoading(false);
    }
  }, []);

  const fetchUpgradeQuote = useCallback(
    async (size: TPlanSize, period: TSubscribePeriod) => {
      const query = `size=${encodeURIComponent(size)}&period=${encodeURIComponent(period)}`;
      const paths = [
        `/payment/upgrade-quote?${query}`,
        `/subscription/upgrade-quote?${query}`,
      ];
      for (const path of paths) {
        try {
          const res = await fetchGet({ path, isSecure: true });
          if (!res?.ok && res?.status === 404) continue;
          const data = await res.json();
          if (data && (data.success || data.surcharge != null || data.unusedDays != null)) {
            return data as Record<string, unknown>;
          }
        } catch {
          // Backend quote may still be landing — caller falls back to local math.
        }
      }
      return null;
    },
    [],
  );

  useEffect(() => {
    if (paymentStatus === "success") {
      getSubscribe();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentStatus]);

  const createPayTodayBill = useCallback(async (internalPaymentId: string) => {
    let res = await fetchGet({
      path: "/payment/createPayTodayBill?paymentId=" + internalPaymentId,
      isSecure: true,
    });
    res = await res.json();
    return res;
  }, []);

  return {
    paymentIsLoading,
    paymentStatus,
    paymentErrorReason,
    createPayment,
    createPayTodayBill,
    fetchUpgradeQuote,
  };
};
