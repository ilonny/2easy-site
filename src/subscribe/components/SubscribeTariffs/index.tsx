/* eslint-disable jsx-a11y/alt-text */
/* eslint-disable @next/next/no-img-element */
"use client";

import { RegistrationForm } from "@/app/registration";
import { AuthContext } from "@/auth";
import { PaymentForm } from "@/payment";
import { SibscribeContext } from "@/subscribe/context";
import type {
  TPaymentKind,
  TPlanSize,
  TSubscribePeriod,
  TSubscriptionBilling,
} from "@/subscribe/types";
import {
  Button,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
} from "@nextui-org/react";
import SubscribePurpleImage from "@/assets/images/subscribe_purple.png";
import tariff_checked_2 from "@/assets/icons/tariff_checked_2.svg";

import { FC, useCallback, useContext, useState } from "react";

import { SubscribeFreeBlock } from "../SubscribeFreeBlock";
import {
  PLAN_LIMITS,
  PLAN_SIZE_ORDER,
  getPlanOldPrice,
  getPlanPrice,
  isShorterPeriod,
  periodFromTypeId,
  planSizeRank,
  readSeatSnapshot,
  resolveUpgradePeriod,
} from "./tariffs";
import { SubscribeCancel } from "../SubscribeCancel";
import { T } from "@/i18n/T";
import { useTranslation } from "react-i18next";

type TProps = {
  hideTitle?: boolean;
  hideTopBlocks?: boolean;
  hideTariffsTitle?: boolean;
  fullWidth?: boolean;
};

const PERIOD_CARDS: Array<{
  type: TSubscribePeriod;
  color: string;
  highlightWidth: Record<number, string>;
}> = [
  { type: "month", color: "#D2FF88", highlightWidth: { 0: "54%" } },
  { type: "3month", color: "#FFA9CC", highlightWidth: { 1: "60%" } },
  { type: "year", color: "#B5E8FF", highlightWidth: { 2: "46%" } },
];

export const SubscribeTariffs: FC<TProps> = ({
  hideTitle = false,
  hideTopBlocks = false,
  hideTariffsTitle = false,
  fullWidth = false,
}) => {
  const { i18n } = useTranslation();
  const isEn = (i18n.resolvedLanguage || i18n.language || "")
    .toLowerCase()
    .startsWith("en");
  const { profile } = useContext(AuthContext);
  const { subscription } = useContext(SibscribeContext) as {
    subscription?: TSubscriptionBilling | null;
  };
  const seats = readSeatSnapshot(subscription);
  const hasTariff = seats.isPaid;
  const currentPeriod = periodFromTypeId(subscription?.subscribe_type_id);

  const [regModalIsOpened, setRegModalIsOpened] = useState(false);
  const [paymentOpened, setPaymentOpened] = useState(false);
  const [selectedType, setSelectedType] = useState<TSubscribePeriod>("month");
  const [selectedSize, setSelectedSize] = useState<TPlanSize>("s");
  const [selectedKind, setSelectedKind] = useState<TPaymentKind>("subscribe");
  const [sizeChoice, setSizeChoice] = useState<TPlanSize | null>(null);
  const planSize = sizeChoice ?? (hasTariff ? seats.planSize : "s");

  const limits = PLAN_LIMITS[planSize];

  const onClickTariff = useCallback(
    (type: TSubscribePeriod, kind: TPaymentKind) => {
      if (!profile?.login) {
        setRegModalIsOpened(true);
        return;
      }

      const checkoutPeriod =
        kind === "plan_upgrade" && hasTariff
          ? resolveUpgradePeriod(currentPeriod, type)
          : type;
      setSelectedSize(planSize);
      setSelectedType(checkoutPeriod);
      setSelectedKind(kind);
      setPaymentOpened(true);
      window?.ym(103955671, "reachGoal", "open-subscribe-modal");
    },
    [currentPeriod, hasTariff, planSize, profile?.login],
  );

  const visiblePeriods = hasTariff
    ? PERIOD_CARDS.filter((card) => !isShorterPeriod(card.type, currentPeriod))
    : PERIOD_CARDS;

  return (
    <div>
      {!hideTitle && (
        <>
          <h1 className="text-center font-semibold max-w-[800px] text-[24px] lg:text-[38px] m-auto leading-[120%]">
            <T k="subscription.title" />
          </h1>
          <div className="h-4"></div>
          <p className="max-w-[650px] m-auto text-center font-normal text-[18px]">
            <T k="subscription.description" />
          </p>
          <div className="h-4"></div>
        </>
      )}

      {!hideTopBlocks && (
        <>
          <div
            className="
        flex
        items-stretch
        justify-center
        gap-4
        flex-wrap
        wrap
      "
          ></div>
          <div className="h-4" />
          <div
            className="p-4 sm:p-6 lg:p-10 min-h-[260px] sm:min-h-[320px] md:min-h-[380px] lg:min-h-[406px]"
            style={{
              width: "100%",
              maxWidth: 793,
              background: `url(${SubscribePurpleImage.src}) center center no-repeat`,
              backgroundSize: "cover",
              margin: "auto",
              borderRadius: 20,
            }}
          >
            <div
              className="
          px-4
          py-2
        "
              style={{
                color: "#D2FF88",
                background: "rgb(107, 97, 205)",
                display: "inline-block",
                borderRadius: 100,
                fontSize: 14,
              }}
            >
              <T k="subscription.subscriptionBadge" />
            </div>
            <div className="h-4"></div>
            <p
              className="
            text-white
          "
              style={{
                maxWidth: 482,
                fontWeight: 600,
                fontSize: 22,
                lineHeight: "120%",
              }}
            >
              <T k="subscription.tariffIncludes" />
            </p>
            <div className="h-4"></div>
            <div
              style={{
                width: "100%",
                height: 1,
                background: "rgba(255, 255, 255, 0.3)",
              }}
            ></div>
            <div className="h-4"></div>
            <div style={{ maxWidth: 410 }}>
              <div className="flex gap-2 mb-2">
                <img src={tariff_checked_2.src} />
                <p className="text-white">
                  <T k="subscription.constructorAccess" />
                </p>
              </div>
              <div className="flex gap-2 mb-2">
                <img src={tariff_checked_2.src} />
                <p className="text-white"><T k="subscription.allLessonPlans" /></p>
              </div>
              <div className="flex gap-2 mb-2">
                <img src={tariff_checked_2.src} />
                <p className="text-white">
                  <T k="subscription.allGames" />
                </p>
              </div>
              <div className="flex gap-2 mb-2">
                <img src={tariff_checked_2.src} />
                <p className="text-white"><T k="subscription.newMaterials" /></p>
              </div>
              <div className="flex gap-2 mb-2">
                <img src={tariff_checked_2.src} />
                <p className="text-white">
                  <T k="subscription.grammarSection" />
                </p>
              </div>
              <div className="flex gap-2 mb-2">
                <img src={tariff_checked_2.src} />
                <p className="text-white">
                  <T
                    k="tariffs.featureLiveStudents"
                    defaultText="{{count}} онлайн-учеников"
                    values={{ count: limits.live }}
                  />
                </p>
              </div>
              <div className="flex gap-2 mb-2">
                <img src={tariff_checked_2.src} />
                <p className="text-white">
                  <T
                    k="tariffs.featureMarathonParticipants"
                    defaultText="{{count}} участников марафонов"
                    values={{ count: limits.marathon }}
                  />
                </p>
              </div>
            </div>
          </div>
          <div className="h-10"></div>
          {!profile?.login && (
            <>
              <SubscribeFreeBlock />
              <div className="h-10"></div>
            </>
          )}
        </>
      )}

      <div>
        {!hideTariffsTitle && (
          <>
            <h1 className="text-center font-semibold max-w-[800px] text-[24px] lg:text-[38px] m-auto leading-[120%]">
              {hasTariff ? <T k="subscription.yourTariff" /> : <T k="subscription.tariffs" />}
            </h1>
            <div className="h-4" />
          </>
        )}
        <div className="mb-4 flex justify-center">
          <div className="flex gap-1 rounded-[10px] bg-brand-gray p-2">
            {PLAN_SIZE_ORDER.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setSizeChoice(item)}
                className={`flex h-[38px] min-w-[52px] items-center justify-center rounded-lg px-3 text-xs font-bold leading-none tracking-brand text-brand-black transition-colors ${
                  item === planSize ? "bg-white" : "hover:bg-white/60"
                }`}
              >
                {item.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
        {hasTariff && isShorterPeriod("month", currentPeriod) ? (
          <p className="mb-4 text-center text-sm text-default-500">
            <T
              k="tariffs.upgradeKeepsPeriod"
              defaultText="Апгрейд сохраняет текущий период подписки. Более короткий период можно оформить после окончания оплаченного срока."
            />
          </p>
        ) : null}
        <div className="flex flex-wrap wrap justify-center items-start gap-4">
          {visiblePeriods.map((card, index) => {
            const price = getPlanPrice(planSize, card.type);
            const oldPrice = getPlanOldPrice(planSize, card.type);
            const highlight =
              card.highlightWidth[index] ||
              card.highlightWidth[PERIOD_CARDS.findIndex((item) => item.type === card.type)] ||
              "54%";
            const showUpgrade =
              hasTariff &&
              planSizeRank(planSize) >= planSizeRank(seats.planSize) &&
              (planSize !== seats.planSize ||
                isShorterPeriod(currentPeriod, card.type));
            return (
              <div
                className="p-4 lg:p-6 bg-white w-[100%] max-w-[387px]"
                style={{ maxWidth: fullWidth ? "100%" : 387, borderRadius: 20, boxShadow: '0px 8px 24px 0px #9089A426' }}
                key={card.type}
              >
                <div className="relative">
                  <p
                    style={{
                      fontSize: 22,
                      fontWeight: 600,
                      position: "relative",
                      zIndex: 2,
                      display: "inline-block",
                    }}
                  >
                    <span
                      style={{
                        position: "absolute",
                        ...(isEn ? { left: -10 } : { right: -10 }),
                        top: 0,
                        background: card.color,
                        width: highlight,
                        height: 30,
                        zIndex: 1,
                      }}
                    />
                    <span
                      style={{
                        position: "relative",
                        zIndex: 2,
                      }}
                    >
                      {card.type === "month"
                        ? <T k="subscription.tariffMonth" />
                        : card.type === "3month"
                          ? <T k="subscription.tariff3Months" />
                          : <T k="subscription.tariffYear" />}
                    </span>
                  </p>
                </div>
                <div className="h-2"></div>
                <div className="flex items-end gap-2">
                  {oldPrice && (
                    <span
                      style={{
                        fontSize: 22,
                        fontWeight: 600,
                        color: "#C9C9C9",
                        textDecoration: "line-through",
                      }}
                    >
                      {oldPrice} ₽
                    </span>
                  )}
                  <span
                    style={{
                      fontSize: 22,
                      fontWeight: 600,
                      color: "#292929",
                    }}
                  >
                    {price} ₽
                  </span>
                  <span
                    style={{
                      fontSize: 16,
                      fontWeight: 400,
                      color: "#292929",
                    }}
                  >
                    {card.type === "month"
                      ? <T k="subscription.perMonth" />
                      : card.type === "3month"
                        ? <T k="subscription.per3Months" />
                        : <T k="subscription.perYear" />}
                  </span>
                </div>
                <div className="mt-3 flex flex-col gap-1 text-sm text-[#292929]">
                  <p>
                    <T
                      k="tariffs.featureLiveStudents"
                      defaultText="{{count}} онлайн-учеников"
                      values={{ count: limits.live }}
                    />
                  </p>
                  <p>
                    <T
                      k="tariffs.featureMarathonParticipants"
                      defaultText="{{count}} участников марафонов"
                      values={{ count: limits.marathon }}
                    />
                  </p>
                </div>
                {!hasTariff ? (
                  <>
                    <div className="h-4"></div>
                    <Button
                      style={{ float: "right" }}
                      size="lg"
                      color="primary"
                      onClick={() => onClickTariff(card.type, "subscribe")}
                    >
                      <span
                        style={{
                          fontSize: 14,
                          lineHeight: "120%",
                          letterSpacing: 1,
                          textTransform: "uppercase",
                        }}
                      >
                        <T k="subscription.subscribe" />
                      </span>
                    </Button>
                  </>
                ) : showUpgrade ? (
                  <>
                    <div className="h-4"></div>
                    <Button
                      style={{ float: "right" }}
                      size="lg"
                      color="primary"
                      onClick={() =>
                        onClickTariff(
                          resolveUpgradePeriod(currentPeriod, card.type),
                          "plan_upgrade",
                        )
                      }
                    >
                      <T k="tariffs.upgrade" defaultText="Upgrade" />
                    </Button>
                  </>
                ) : planSize === seats.planSize ? (
                  <SubscribeCancel />
                ) : (
                  <p className="mt-4 text-right text-sm text-default-500">
                    <T k="tariffs.active" />
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <Modal
        size="lg"
        isOpen={regModalIsOpened}
        onClose={() => setRegModalIsOpened(false)}
      >
        <ModalContent>
          <ModalHeader></ModalHeader>
          <ModalBody>
            <RegistrationForm />
            <div className="h-10" />
          </ModalBody>
        </ModalContent>
      </Modal>
      <Modal
        size="lg"
        isOpen={paymentOpened}
        onClose={() => setPaymentOpened(false)}
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalHeader></ModalHeader>
          <ModalBody>
            <PaymentForm
              type={selectedType}
              size={selectedSize}
              kind={selectedKind}
            />
            <div className="h-10" />
          </ModalBody>
        </ModalContent>
      </Modal>
    </div>
  );
};
