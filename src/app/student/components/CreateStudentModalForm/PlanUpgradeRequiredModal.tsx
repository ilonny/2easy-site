"use client";

import { Button, Modal, ModalBody, ModalContent, ModalHeader } from "@nextui-org/react";
import { useRouter } from "next/navigation";
import { FC } from "react";
import { T } from "@/i18n/T";
import {
  brandModalClassNames,
  brandPrimaryBtnClassName,
} from "@/components/brandUi";
import { nestedOverlayModalClassNames } from "@/constants/uiLayers";
import type { TPlanUpgradeRequired } from "./planUpgrade";

type TProps = {
  payload: TPlanUpgradeRequired | null;
  onClose: () => void;
};

export const PlanUpgradeRequiredModal: FC<TProps> = ({ payload, onClose }) => {
  const router = useRouter();
  const isOpen = Boolean(payload);

  const goUpgrade = () => {
    onClose();
    if (payload?.needsSchool) {
      router.push("/subscription");
      return;
    }
    const size = payload?.recommendedSize;
    const query =
      size && size !== "school" ? `?upgrade=${size}` : "?upgrade=1";
    router.push(`/subscription${query}`);
  };

  return (
    <Modal
      size="lg"
      isOpen={isOpen}
      onClose={onClose}
      placement="center"
      classNames={{
        ...brandModalClassNames,
        ...nestedOverlayModalClassNames,
      }}
    >
      <ModalContent>
        <ModalHeader>
          <T
            k="students.planUpgradeTitle"
            defaultText="Нужен больший тариф"
          />
        </ModalHeader>
        <ModalBody>
          {payload?.needsSchool ? (
            <p>
              <T
                k="students.planUpgradeSchool"
                defaultText="Сейчас {{count}} учеников. При более чем 150 учениках нужен школьный тариф."
                values={{ count: payload.liveCount ?? "—" }}
              />
            </p>
          ) : (
            <p>
              <T
                k="students.planUpgradeBody"
                defaultText="Достигнут лимит живых учеников: {{count}} / {{limit}}. Чтобы добавить или восстановить ученика, повысьте тариф."
                values={{
                  count: payload?.liveCount ?? "—",
                  limit: payload?.liveLimit ?? "—",
                }}
              />
            </p>
          )}
          <div className="h-3" />
          <Button
            className={`w-full ${brandPrimaryBtnClassName}`}
            onPress={goUpgrade}
          >
            {payload?.needsSchool ? (
              <T
                k="students.planUpgradeSchoolCta"
                defaultText="Перейти к школьному тарифу"
              />
            ) : (
              <T k="students.planUpgradeCta" defaultText="Повысить тариф" />
            )}
          </Button>
          <div className="h-6" />
        </ModalBody>
      </ModalContent>
    </Modal>
  );
};
