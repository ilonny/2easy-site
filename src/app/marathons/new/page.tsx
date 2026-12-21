"use client";

import { fetchGet } from "@/api";
import { CatalogPageShell } from "@/components";
import { ImageUpload } from "@/components/ImageUpload";
import { getImageUrl } from "@/app/editor/helpers";
import { useUploadImage } from "@/hooks/useUploadImage";
import { AuthContext } from "@/auth";
import { withLogin } from "@/auth/hooks/withLogin";
import { SibscribeContext } from "@/subscribe/context";
import { T } from "@/i18n/T";
import { Button } from "@nextui-org/react";
import { ImageListType } from "react-images-uploading";
import { useRouter } from "next/navigation";
import { useContext, useState } from "react";
import { toast } from "react-toastify";
import { MarathonSettingsForm } from "../components/MarathonSettingsForm";
import { useMarathonMutations } from "../hooks/useMarathonApi";
import { marathonApi } from "../lib/apiPaths";
import {
  canUseOpenLink,
  DEFAULT_MARATHON_SETTINGS,
  marathonHashOf,
  settingsPayload,
  unwrapList,
  unwrapMarathon,
} from "../lib/settings";
import type { TMarathon, TMarathonSettings } from "../lib/types";

export default function NewMarathonPage() {
  withLogin();
  const router = useRouter();
  const { profile } = useContext(AuthContext);
  const { subscription } = useContext(SibscribeContext) as {
    subscription?: { subscribe_type_id?: number };
  };
  const { create } = useMarathonMutations();
  const { uploadImages } = useUploadImage();
  const [images, setImages] = useState<ImageListType>([]);
  const [settings, setSettings] = useState<TMarathonSettings>({
    ...DEFAULT_MARATHON_SETTINGS,
    access_mode: canUseOpenLink(subscription) ? "open_link" : "email_allowlist",
  });

  const isTeacher =
    !profile?.isStudent &&
    (Number(profile?.role_id) === 1 || Number(profile?.role_id) === 2);

  const onSubmit = async () => {
    if (!settings.title.trim()) {
      toast.error("Укажите название марафона");
      return;
    }
    let image_id: number | undefined;
    let cover: string | undefined;
    if (images?.length) {
      const uploaded = await uploadImages(images);
      const attachment = uploaded?.attachments?.[0];
      image_id = attachment?.id;
      const path = attachment?.path;
      if (typeof path === "string" && path.trim()) {
        cover = getImageUrl(path);
      } else if (
        typeof images[0]?.dataURL === "string" &&
        /^https?:\/\//i.test(images[0].dataURL)
      ) {
        cover = images[0].dataURL;
      }
    }
    const data = await create.mutateAsync({
      ...settingsPayload(settings, {
        allowOpenLink: canUseOpenLink(subscription),
      }),
      image_id,
      ...(cover ? { cover } : {}),
    });
    if (data?.success === false) return;
    const created = unwrapMarathon(data);
    let createdId = Number(
      created?.id || data?.marathon?.id || data?.id || data?.created?.id || 0,
    );
    const createdHash = marathonHashOf(created);
    if (!createdId && createdHash) {
      const listRes = await fetchGet({ path: marathonApi.list, isSecure: true });
      const listData = await listRes.json();
      const match = unwrapList<TMarathon>(listData, [
        "marathons",
        "list",
        "data",
      ]).find((row) => marathonHashOf(row) === createdHash);
      createdId = Number(match?.id || 0);
    }
    if (createdId) {
      toast.success("Марафон создан");
      router.push(`/marathons/${createdId}`);
      return;
    }
    toast.error("Марафон создан, но карточку открыть не удалось");
    router.push("/marathons");
  };

  if (!isTeacher && profile?.email) {
    return (
      <CatalogPageShell title={<T k="marathons.create" defaultText="Создать марафон" />}>
        <p className="text-center">
          <T
            k="marathons.teachersOnly"
            defaultText="Раздел марафонов доступен учителю"
          />
        </p>
      </CatalogPageShell>
    );
  }

  return (
    <CatalogPageShell
      title={<T k="marathons.create" defaultText="Создать марафон" />}
    >
      <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
        <ImageUpload
          label={
            (
              <T k="marathons.cover" defaultText="Обложка" />
            ) as unknown as string
          }
          images={images}
          setImages={setImages}
          withInternetSearch
          fullWidth
        />
        <MarathonSettingsForm
          value={settings}
          onChange={setSettings}
          subscription={subscription}
        />
        <Button
          color="primary"
          size="lg"
          isLoading={create.isPending}
          onPress={() => void onSubmit()}
        >
          <T k="marathons.save" defaultText="Сохранить" />
        </Button>
      </div>
    </CatalogPageShell>
  );
}
