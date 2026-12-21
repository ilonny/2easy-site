"use client";
import { AuthContext } from "@/auth";
import { usePayment } from "@/payment/hooks/usePayment";
import { usePromocode } from "@/payment/hooks/usePromocode";
import { TPaymentKind, TPlanSize, TSubscribePeriod } from "@/subscribe/types";
import { SibscribeContext } from "@/subscribe/context";
import {
  calcClientUnusedDays,
  calcUpgradeQuote,
  getPlanPrice,
  isPaidPersonalType,
  mergeUpgradeQuote,
  periodFromTypeId,
  readSeatSnapshot,
  resolveUpgradePeriod,
} from "@/subscribe/components/SubscribeTariffs/tariffs";
import { Button, Checkbox, Input } from "@nextui-org/react";
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Controller, useForm } from "react-hook-form";
import InputMask from "react-input-mask";
import { T } from "@/i18n/T";
import i18n from "@/i18n/config";
import {
  createCloudPaymentsWidget,
  loadCloudPayments,
} from "@/payment/lib/cloudpayments";

type TProps = {
  type: TSubscribePeriod;
  size?: TPlanSize;
  kind?: TPaymentKind;
  /** Prefill promocode (e.g. roulette prize) and auto-check. */
  initialPromocode?: string;
};

type TFieldList = {
  name: string;
  login: string;
  phone: string;
  promocode: string;
  privacy: string;
};

export const PaymentForm = (props: TProps) => {
  const { type: requestedType, initialPromocode } = props;
  const size: TPlanSize = props.size || "s";
  const kind: TPaymentKind = props.kind || "subscribe";
  const isUpgrade = kind === "plan_upgrade";
  const { profile } = useContext(AuthContext);
  const { subscription } = useContext(SibscribeContext) as {
    subscription?: {
      subscribe_type_id?: number;
      dateEnd?: string;
      plan_size?: string;
    } | null;
  };

  const seats = readSeatSnapshot(subscription);
  const currentPeriod = periodFromTypeId(subscription?.subscribe_type_id);
  const unusedDays = calcClientUnusedDays(subscription?.dateEnd);
  const paidPeriodEnded = Boolean(subscription?.dateEnd) && unusedDays === 0;
  const midCyclePaid =
    (seats.isPaid || isPaidPersonalType(subscription?.subscribe_type_id)) &&
    !paidPeriodEnded;
  const type: TSubscribePeriod =
    isUpgrade && midCyclePaid
      ? resolveUpgradePeriod(currentPeriod, requestedType)
      : requestedType;
  const fullPrice = getPlanPrice(size, type);
  const localQuote = useMemo(
    () =>
      calcUpgradeQuote({
        currentSize: seats.planSize,
        currentPeriod,
        newSize: size,
        newPeriod: type,
        unusedDays,
      }),
    [currentPeriod, seats.planSize, size, type, unusedDays],
  );

  const [price, setPrice] = useState(isUpgrade ? localQuote.surcharge : fullPrice);
  const [quote, setQuote] = useState(localQuote);

  const {
    control,
    handleSubmit,
    formState: { errors },
    getValues,
    trigger,
    setValue,
  } = useForm<TFieldList>({
    defaultValues: {
      login: profile?.login || "",
      name: profile?.name || "",
      phone: profile?.phone || "",
      promocode: initialPromocode || "",
    },
  });

  const {
    checkPromo,
    promocodeValue,
    promocodeStatus,
    promocodeErrorReason,
    markPromocodeError,
  } = usePromocode();
  const {
    paymentIsLoading,
    paymentStatus,
    paymentErrorReason,
    createPayment,
    createPayTodayBill,
    fetchUpgradeQuote,
  } = usePayment();

  const isRF = useRef(true);
  const [widgetLoadFailed, setWidgetLoadFailed] = useState(false);

  useEffect(() => {
    loadCloudPayments().catch(() => {});
  }, []);

  useEffect(() => {
    if (!isUpgrade) {
      setQuote(localQuote);
      setPrice(fullPrice);
      return;
    }
    setQuote(localQuote);
    setPrice(localQuote.surcharge);
    let cancelled = false;
    void fetchUpgradeQuote(size, type).then((api) => {
      if (cancelled) return;
      const merged = mergeUpgradeQuote(localQuote, api);
      setQuote(merged);
      setPrice(merged.surcharge);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchUpgradeQuote, fullPrice, isUpgrade, localQuote, size, type]);

  useEffect(() => {
    if (!initialPromocode || isUpgrade) return;
    setValue("promocode", initialPromocode);
    void checkPromo(initialPromocode, type, size);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- apply once on mount / code change
  }, [initialPromocode, type, size, isUpgrade]);

  const onSubmit = useCallback(
    async () => {
      setWidgetLoadFailed(false);
      const response = await createPayment({
        type,
        period: type,
        size,
        kind,
        phone: getValues().phone,
        promocode: isUpgrade ? "" : getValues().promocode,
        email: getValues().login,
      });
      if (!response?.success) {
        if (response?.reason) {
          markPromocodeError(response.reason);
        }
        return;
      }

      if (!isRF.current) {
        const isIphone = navigator.userAgent.toLowerCase()?.includes("iphone");
        const isSafari =
          navigator.userAgent.search("Safari") >= 0 &&
          navigator.userAgent.search("Chrome") < 0;
        const payTodayBillData = await createPayTodayBill(response.id);
        if (!payTodayBillData?.payment_link) {
          return;
        }
        if (isIphone || isSafari) {
          window.location.href = payTodayBillData?.payment_link;
          return;
        }
        window?.open(payTodayBillData?.payment_link, "_blank")?.focus();
        return false;
      }

      let cp;
      try {
        cp = await createCloudPaymentsWidget();
      } catch {
        setWidgetLoadFailed(true);
        return;
      }

      const payerEmail = response.email || getValues().login || profile?.login || "";
      const payerPhone = response.paymentModel?.phone || getValues().phone || "";
      const paidAmount = Number(response?.amount ?? price);
      const recurrentAmount = Number(fullPrice);

      const buildReceipt = (amount: number) => {
        const amt = Math.round(Number(amount) * 100) / 100;
        return {
          Items: [
            {
              label: "Подписка 2EASY",
              price: amt,
              quantity: 1,
              amount: amt,
              vat: null,
              method: 4,
              object: 4,
            },
          ],
          email: payerEmail,
          phone: payerPhone,
          isBso: false,
          amounts: {
            electronic: amt,
            advancePayment: 0,
            credit: 0,
            provision: 0,
          },
        };
      };

      let reccurentData;

      if (!isUpgrade && type === "month") {
        window?.ym(103955671, "reachGoal", "create-payment");
        reccurentData = {
          period: 1,
          interval: "Month",
          amount: recurrentAmount,
          receipt: buildReceipt(recurrentAmount),
        };
      }

      if (!isUpgrade && type === "year") {
        window?.ym(103955671, "reachGoal", "create-payment-1year");
        reccurentData = {
          period: 12,
          interval: "Month",
          amount: recurrentAmount,
          receipt: buildReceipt(recurrentAmount),
        };
      }

      if (!isUpgrade && type === "3month") {
        window?.ym(103955671, "reachGoal", "create-payment-3");
        reccurentData = {
          period: 3,
          interval: "Month",
          amount: recurrentAmount,
          receipt: buildReceipt(recurrentAmount),
        };
      }

      const intentData = {
        publicId: response?.publicId,
        publicTerminalId: response?.publicId,
        description: i18n.t("payment.subscriptionPayment", {
          defaultValue: "Оплата подписки 2EASY",
        }),
        amount: paidAmount,
        currency: "RUB",
        email: payerEmail,
        Email: payerEmail,
        receiptEmail: payerEmail,
        emailBehavior: "Required",
        externalId: response.id.toString(),
        userInfo: {
          accountId: response.user_id,
          email: payerEmail,
          phone: payerPhone,
          name: profile?.name,
          surname: profile?.surname || "",
        },
        metadata: {
          response,
          type,
          period: type,
          size,
          kind,
          // Explicit ids — CloudPayments may strip nested response shape
          paymentId: response.id,
          user_id: response.user_id,
        },
        paymentSchema: "Single",
        type,
        receipt: buildReceipt(paidAmount),
        recurrent: reccurentData,
      };

      cp.start(intentData).then((startResult) => {
        console.log("startResult", startResult);
        if (startResult?.status === "success") {
          window?.ym(
            103955671,
            "reachGoal",
            type === "month"
              ? "buy-subscribe-success"
              : type === "3month"
                ? "buy-subscribe-success-3"
                : "buy-subscribe-success-1",
          );
        }
        setTimeout(() => {
          window.location.reload();
        }, 500);
      });
    },
    [
      createPayTodayBill,
      createPayment,
      fullPrice,
      getValues,
      isRF,
      isUpgrade,
      kind,
      markPromocodeError,
      price,
      profile?.login,
      profile?.name,
      profile?.surname,
      size,
      type,
    ],
  );

  const priceWithPromo = useMemo(() => {
    if (!!promocodeValue && !isUpgrade) {
      return price * (promocodeValue / 100);
    }
    return 0;
  }, [isUpgrade, price, promocodeValue]);

  return (
    <>
      <p className="text-primary font-bold text-3xl text-center">
        {isUpgrade ? (
          <T
            k="payment.upgradeTitle"
            defaultText="Апгрейд тарифа {{size}}"
            values={{ size: size.toUpperCase() }}
          />
        ) : (
          <T
            k="payment.subscriptionTitle"
            defaultText="Подписка 2EASY {{type}}"
            values={{ type: `${size.toUpperCase()} ${type}` }}
          />
        )}
      </p>
      <p className="text-center font-bold text-xl">{`${price}₽`}</p>
      {isUpgrade ? (
        <div className="mt-3 rounded-xl bg-brand-gray p-3 text-sm">
          <p>
            <T
              k="payment.upgradeUnusedDays"
              defaultText="Неиспользованные дни: {{days}}"
              values={{ days: quote.unusedDays }}
            />
          </p>
          <p>
            <T
              k="payment.upgradeFormula"
              defaultText="Формула: {{formula}}"
              values={{ formula: quote.formula }}
            />
          </p>
          <p className="font-bold">
            <T
              k="payment.upgradeSurcharge"
              defaultText="Доплата: {{amount}} ₽"
              values={{ amount: quote.surcharge }}
            />
          </p>
        </div>
      ) : null}
      <div className="h-3" />
      <form onSubmit={handleSubmit(onSubmit)}>
        <Controller
          name="name"
          control={control}
          rules={{
            required: i18n.t("payment.nameRequired", {
              defaultValue: "Имя обязательное поле",
            }),
          }}
          render={({ field }) => (
            <Input
              {...field}
              label={i18n.t("common.name", { defaultValue: "Имя" })}
              className="mb-5"
              radius="sm"
              errorMessage={errors?.name?.message}
              isInvalid={!!errors.name?.message}
            />
          )}
        />
        <Controller
          name="login"
          control={control}
          rules={{
            required: i18n.t("payment.emailRequired", {
              defaultValue: "E-mail обязательное поле",
            }),
            pattern: {
              value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
              message: i18n.t("payment.invalidEmail", {
                defaultValue: "Некорректный e-mail",
              }),
            },
          }}
          render={({ field }) => (
            <Input
              {...field}
              radius="sm"
              label={i18n.t("common.email", { defaultValue: "E-mail" })}
              className="mb-5"
              errorMessage={errors?.login?.message}
              isInvalid={!!errors.login?.message}
            />
          )}
        />
        <Controller
          name="phone"
          control={control}
          rules={{
            required: i18n.t("payment.phoneRequired", {
              defaultValue: "Номер телефона обязательное поле",
            }),
          }}
          render={({ field }) => (
            <InputMask
              mask="+9 (999) 999-99-999999"
              alwaysShowMask={false}
              maskChar=" "
              value={getValues().phone}
              onChange={(e) => field.onChange(e.target.value)}
            >
              {(inputProps) => (
                <Input
                  {...inputProps}
                  // {...field}
                  radius="sm"
                  label={i18n.t("common.phone", {
                    defaultValue: "Номер телефона",
                  })}
                  className="mb-5"
                  errorMessage={errors?.phone?.message}
                  isInvalid={!!errors.phone?.message}
                />
              )}
            </InputMask>
          )}
        />
        {!isUpgrade ? (
          <Controller
            name="promocode"
            control={control}
            render={({ field }) => (
              <div>
                <div className="flex items-center justify-between">
                  <Input
                    {...field}
                    label={i18n.t("payment.promocode", {
                      defaultValue: "Промокод",
                    })}
                    radius="sm"
                  />
                  {!!getValues().promocode?.length && (
                    <div className="ml-2">
                      <Button
                        radius="sm"
                        type="button"
                        variant="faded"
                        color="primary"
                        isLoading={promocodeStatus === "loading"}
                        onClick={() =>
                          checkPromo(getValues().promocode, type, size)
                        }
                      >
                        <T k="payment.apply" defaultText="Применить" />
                      </Button>
                    </div>
                  )}
                </div>
                <div>
                  {promocodeStatus === "error" && (
                    <p className="text-small text-red-500">
                      {promocodeErrorReason === "already_used" ? (
                        <T
                          k="payment.promocodeAlreadyUsed"
                          defaultText="Этот промокод уже был использован"
                        />
                      ) : promocodeErrorReason === "own_code" ? (
                        <T
                          k="payment.promocodeOwnCode"
                          defaultText="Нельзя использовать свой реферальный код"
                        />
                      ) : promocodeErrorReason === "not_first_purchase" ? (
                        <T
                          k="payment.promocodeNotFirstPurchase"
                          defaultText="Реферальная скидка действует только на первую оплату"
                        />
                      ) : promocodeErrorReason === "referral_cap" ? (
                        <T
                          k="payment.promocodeReferralCap"
                          defaultText="По этому коду достигнуто ограничение приглашений"
                        />
                      ) : (
                        <T
                          k="payment.promocodeInvalid"
                          defaultText="Промокод не действителен или не существует"
                        />
                      )}
                    </p>
                  )}
                  {promocodeStatus === "success" && (
                    <p className="text-green-500 text-small">
                      <T
                        k="payment.promocodeApplied"
                        defaultText="Промокод применен"
                      />
                    </p>
                  )}
                </div>
              </div>
            )}
          />
        ) : null}
        <div className="h-3"></div>
        <Controller
          name="privacy"
          control={control}
          rules={{
            required: i18n.t("common.requiredFieldShort", {
              defaultValue: "Обязательное поле",
            }),
          }}
          render={({ field }) => (
            <Checkbox
              {...field}
              radius="sm"
              className="mb-5"
              errorMessage={errors?.privacy?.message}
              isInvalid={!!errors.privacy?.message}
            >
              <p className="text-small">
                <T
                  k="payment.acceptTermsPrefix"
                  defaultText="Я принимаю условия"
                />{" "}
                <a
                  className="text-primary"
                  href="/public_offer"
                  target="_blank"
                >
                  <T k="payment.publicOffer" defaultText="публичной оферты" />
                </a>{" "}
                <T k="common.and" defaultText="и" />{" "}
                <a
                  className="text-primary"
                  href="/privacy_policy"
                  target="_blank"
                >
                  <T
                    k="payment.privacyPolicy"
                    defaultText="политики конфиденциальности"
                  />
                </a>{" "}
                <T k="payment.andGiveConsentPrefix" defaultText="и даю свое" />{" "}
                <a
                  className="text-primary"
                  href="/personal_agreement"
                  target="_blank"
                >
                  <T
                    k="payment.personalDataConsent"
                    defaultText="согласие на обработку персональных данных"
                  />
                </a>
              </p>
            </Checkbox>
          )}
        />
        <div className="h-5" />
        {!!promocodeValue && !isUpgrade && (
          <div className="flex items-center justify-between">
            <p>
              <T k="payment.discount" defaultText="Скидка" />
            </p>
            <p className="text-success-600 font-bold">
              -{Number((price - (price - priceWithPromo)).toFixed(1))}₽
            </p>
          </div>
        )}
        <div className="flex items-center justify-between">
          <p>
            <T k="payment.total" defaultText="Итого" />
          </p>
          <p className="font-bold">
            {Number((price - priceWithPromo).toFixed(1))}₽
          </p>
        </div>
        <div className="h-5" />
        <div className="">
          <Button
            size="lg"
            fullWidth
            radius="sm"
            type="button"
            color="primary"
            isLoading={paymentIsLoading}
            onClick={async () => {
              isRF.current = true;
              const isValid = await trigger();
              if (isValid) {
                handleSubmit(onSubmit)();
              } else {
                console.log("Validation failed. Please fix the errors.");
              }
            }}
          >
            <T k="payment.payWithRfCard" defaultText="Оплатить картой РФ" />
          </Button>
          <div
            className="flex justify-center my-4 uppercase text-center"
            style={{}}
          >
            <p
              className="px-4"
              style={{
                color: "rgb(177 176 176)",
                fontWeight: "800",
                fontSize: 14,
                background: "#fff",
              }}
            >
              <T k="common.or" defaultText="или" />
            </p>
          </div>
          <hr
            style={{ height: 4, position: "relative", top: -26, zIndex: -1 }}
          />
          <Button
            size="lg"
            fullWidth
            radius="sm"
            type="button"
            color="secondary"
            variant="bordered"
            isLoading={paymentIsLoading}
            onClick={async () => {
              isRF.current = false;
              const isValid = await trigger();
              setTimeout(async () => {
                if (isValid) {
                  handleSubmit(onSubmit)();
                } else {
                  console.log("Validation failed. Please fix the errors.");
                }
              }, 300);
            }}
          >
            <T
              k="payment.payWithNonRfCard"
              defaultText="Оплатить картой не РФ"
            />
          </Button>
        </div>
        {paymentStatus === "error" && paymentErrorReason !== "already_used" && (
          <p className="text-sm text-red-400">
            <T
              k="common.serverErrorTryLater"
              defaultText="Внутренняя ошибка сервера. Попробуйте позже, или свяжитесь с техподдержкой"
            />
          </p>
        )}
        {widgetLoadFailed && (
          <p className="text-sm text-red-400">
            <T
              k="payment.widgetLoadFailed"
              defaultText="Не удалось загрузить платёжный виджет. Проверьте подключение или попробуйте оплатить картой не РФ"
            />
          </p>
        )}
      </form>
    </>
  );
};
