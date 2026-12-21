import { checkResponse, fetchPostJson } from "@/api";
import {
  Button,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalHeader,
} from "@nextui-org/react";
import { FC, useCallback, useContext, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { T } from "@/i18n/T";
import i18n from "@/i18n/config";
import { isOutlookEmail } from "@/utils/isOutlookEmail";
import { toast } from "react-toastify";
import {
  brandInputClassNames,
  brandModalClassNames,
  brandPrimaryBtnClassName,
} from "@/components/brandUi";
import { nestedOverlayModalClassNames } from "@/constants/uiLayers";
import {
  parsePlanUpgradeRequired,
  planUpgradeFromSubscription,
  type TPlanUpgradeRequired,
} from "./planUpgrade";
import { PlanUpgradeRequiredModal } from "./PlanUpgradeRequiredModal";
import { SibscribeContext } from "@/subscribe/context";
import type { TSubscriptionBilling } from "@/subscribe/types";

type TProps = {
  isVisible: boolean;
  setIsVisible: (val: boolean) => void;
  onSuccess: () => void;
  chosenStudent?: any;
};

type TFieldList = {
  name: string;
  email: string;
  tag: string;
};

export const CreateStudentModalForm: FC<TProps> = ({
  isVisible,
  setIsVisible,
  onSuccess,
  chosenStudent,
}) => {
  const {
    control,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm<TFieldList>({
    defaultValues: chosenStudent ? chosenStudent : {},
  });
  const [upgradeRequired, setUpgradeRequired] =
    useState<TPlanUpgradeRequired | null>(null);
  const { subscription } = useContext(SibscribeContext) as {
    subscription?: TSubscriptionBilling | null;
  };

  const onSubmit = useCallback(
    async (_data) => {
      if (!_data?.id) {
        const localUpgrade = planUpgradeFromSubscription(subscription);
        if (localUpgrade) {
          setIsVisible(false);
          setUpgradeRequired(localUpgrade);
          return;
        }
      }
      const lessonRes = await fetchPostJson({
        path: _data?.id ? "/student/edit" : "/student/create",
        isSecure: true,
        data: {
          ..._data,
          email: _data.email?.trim(),
        },
      });
      const lesson = await lessonRes.json();
      if (lesson.success) {
        window?.ym(103955671, "reachGoal", "student-create");
        if (!_data?.id) {
          toast(i18n.t("students.credentialsSent"), { type: "success" });
        }
        onSuccess();
      } else {
        const upgrade = !_data?.id ? parsePlanUpgradeRequired(lesson) : null;
        if (upgrade) {
          setIsVisible(false);
          setUpgradeRequired(upgrade);
          return;
        }
        checkResponse(lesson);
      }
    },
    [onSuccess, setIsVisible, subscription]
  );

  const title = watch("name");

  return (
    <>
    <Modal
      size="xl"
      isOpen={isVisible}
      onClose={() => setIsVisible(false)}
      placement="center"
      scrollBehavior="inside"
      // The start-lesson sheet uses site-overlay-layer (z-70) and covers the
      // viewport. Default z-50 plus placement "auto" leaves this form behind it.
      classNames={{
        ...brandModalClassNames,
        ...nestedOverlayModalClassNames,
        base: `${brandModalClassNames.base} !my-4 max-h-[min(85dvh,calc(100dvh-2rem))]`,
      }}
    >
      <ModalContent>
        <ModalHeader>
          <p>{title ? title : <T k="students.newStudent" />}</p>
        </ModalHeader>
        <ModalBody>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Controller
              name="name"
              control={control}
              rules={{ required: i18n.t("students.nameRequired") }}
              render={({ field }) => (
                <Input
                  {...field}
                  label={<T k="students.fullName" />}
                  className="mb-5"
                  radius="lg"
                  size="lg"
                  variant="flat"
                  classNames={brandInputClassNames}
                  errorMessage={errors?.name?.message}
                  isInvalid={!!errors.name?.message}
                />
              )}
            />
            <Controller
              name="email"
              control={control}
              rules={{
                required: i18n.t("auth.emailRequired"),
                validate: (value) =>
                  isOutlookEmail(value)
                    ? i18n.t("auth.outlookEmailBlocked")
                    : true,
              }}
              render={({ field }) => (
                <Input
                  {...field}
                  label="E-mail*"
                  className="mb-5"
                  radius="lg"
                  size="lg"
                  variant="flat"
                  classNames={brandInputClassNames}
                  errorMessage={errors?.email?.message}
                  isInvalid={!!errors.email?.message}
                  description={<T k="students.emailHint" />}
                />
              )}
            />
            <Controller
              name="tag"
              control={control}
              render={({ field }) => (
                <Input
                  {...field}
                  label={<T k="students.noteLabel" />}
                  className="mb-5"
                  radius="lg"
                  size="lg"
                  variant="flat"
                  classNames={brandInputClassNames}
                  errorMessage={errors?.tag?.message}
                  isInvalid={!!errors.tag?.message}
                />
              )}
            />
            <div className="h-5" />
            <Button
              type="submit"
              className={`w-full ${brandPrimaryBtnClassName}`}
              size="lg"
            >
              {chosenStudent?.id ? <T k="common.save" /> : <T k="students.addStudent" />}
            </Button>
            <div className="h-10" />
          </form>
        </ModalBody>
      </ModalContent>
    </Modal>
    <PlanUpgradeRequiredModal
      payload={upgradeRequired}
      onClose={() => setUpgradeRequired(null)}
    />
    </>
  );
};
