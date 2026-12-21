"use client";

import { CatalogPageShell } from "@/components";
import { ImageUpload } from "@/components/ImageUpload";
import { getImageUrl } from "@/app/editor/helpers";
import { useUploadImage } from "@/hooks/useUploadImage";
import { AuthContext } from "@/auth";
import { withLogin } from "@/auth/hooks/withLogin";
import { SibscribeContext } from "@/subscribe/context";
import { readSeatSnapshot } from "@/subscribe/components/SubscribeTariffs/tariffs";
import type { TSubscriptionBilling } from "@/subscribe/types";
import { T } from "@/i18n/T";
import { parseRouteIdNumber } from "@/utils/parseRouteId";
import {
  Button,
  Image,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
} from "@nextui-org/react";
import { ImageListType } from "react-images-uploading";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useContext, useEffect, useState } from "react";
import { toast } from "react-toastify";
import Dino from "@/assets/images/dino.gif";
import { MarathonCover } from "../components/MarathonCover";
import { MarathonAllowlistPanel } from "../components/MarathonAllowlistPanel";
import { MarathonLessonPicker } from "../components/MarathonLessonPicker";
import { MarathonParticipantsPanel } from "../components/MarathonParticipantsPanel";
import { MarathonReviewPanel } from "../components/MarathonReviewPanel";
import { MarathonSettingsForm } from "../components/MarathonSettingsForm";
import {
  useMarathon,
  useMarathonAllowlist,
  useMarathonLessons,
  useMarathonMutations,
  useMarathonParticipants,
  useMarathonProgress,
} from "../hooks/useMarathonApi";
import { marathonCardPath, publicMarathonUrl } from "../lib/paths";
import { marathonAddErrorMessage } from "../lib/lessonCopies";
import {
  canUseOpenLink,
  marathonCoverOf,
  marathonHashOf,
  settingsFromMarathon,
  settingsPayload,
} from "../lib/settings";
import type { TMarathonSettings } from "../lib/types";

type TTab = "lessons" | "participants" | "review" | "allowlist" | "settings";

const TAB_KEYS: TTab[] = [
  "lessons",
  "participants",
  "review",
  "allowlist",
  "settings",
];

const isMarathonTab = (value: string | null): value is TTab =>
  Boolean(value && TAB_KEYS.includes(value as TTab));

export default function MarathonCardPage() {
  withLogin();
  const params = useParams() as { id: string };
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = parseRouteIdNumber(params.id) || 0;
  const { profile, authIsLoading } = useContext(AuthContext);
  const { subscription } = useContext(SibscribeContext) as {
    subscription?: TSubscriptionBilling;
  };
  const seats = readSeatSnapshot(subscription);
  const isTeacher =
    !profile?.isStudent &&
    (Number(profile?.role_id) === 1 || Number(profile?.role_id) === 2);
  const enabled = !authIsLoading && isTeacher && id > 0;
  const marathonQuery = useMarathon(id, enabled);
  const lessonsQuery = useMarathonLessons(id, enabled);
  const participantsQuery = useMarathonParticipants(id, enabled);
  const progressQuery = useMarathonProgress(id, enabled);
  const allowlistQuery = useMarathonAllowlist(id, enabled);
  const mutations = useMarathonMutations(id);
  const { uploadImages } = useUploadImage();
  const queryTab = searchParams.get("tab");
  const [tab, setTabState] = useState<TTab>(
    isMarathonTab(queryTab) ? queryTab : "lessons",
  );

  const setTab = useCallback(
    (next: TTab) => {
      setTabState(next);
      const query = new URLSearchParams(searchParams.toString());
      if (next === "lessons") query.delete("tab");
      else query.set("tab", next);
      const qs = query.toString();
      router.replace(`${marathonCardPath(id)}${qs ? `?${qs}` : ""}`, {
        scroll: false,
      });
    },
    [id, router, searchParams],
  );

  useEffect(() => {
    const next = searchParams.get("tab");
    setTabState(isMarathonTab(next) ? next : "lessons");
  }, [searchParams]);

  const [settings, setSettings] = useState<TMarathonSettings>(
    settingsFromMarathon(null),
  );
  const [images, setImages] = useState<ImageListType>([]);
  const [coverCleared, setCoverCleared] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  useEffect(() => {
    if (marathonQuery.data) {
      setSettings(settingsFromMarathon(marathonQuery.data));
    }
  }, [marathonQuery.data]);

  const hash = marathonHashOf(marathonQuery.data);
  const accessMode = String(
    marathonQuery.data?.access_mode || settings.access_mode,
  );
  const showAllowlist = accessMode === "email_allowlist";

  useEffect(() => {
    if (!showAllowlist && tab === "allowlist") setTab("lessons");
  }, [setTab, showAllowlist, tab]);

  const copyLink = async () => {
    if (!hash) return;
    await navigator.clipboard.writeText(publicMarathonUrl(hash));
    toast.success("Ссылка скопирована");
  };

  const saveSettings = async () => {
    if (!settings.title.trim()) {
      toast.error("Укажите название марафона");
      return;
    }
    const payload: Record<string, unknown> = {
      ...settingsPayload(settings, {
        allowOpenLink: canUseOpenLink(subscription),
      }),
    };
    if (coverCleared && !images.length) {
      payload.image_id = null;
      payload.cover = null;
    } else if (images.length) {
      const uploaded = await uploadImages(images);
      const attachment = uploaded?.attachments?.[0];
      if (attachment?.id) payload.image_id = attachment.id;
      const path = attachment?.path;
      if (typeof path === "string" && path.trim()) {
        payload.cover = getImageUrl(path);
      } else if (
        typeof images[0]?.dataURL === "string" &&
        /^https?:\/\//i.test(images[0].dataURL)
      ) {
        payload.cover = images[0].dataURL;
      }
    }
    const data = await mutations.update.mutateAsync(payload);
    if (data?.success === false) return;
    setImages([]);
    setCoverCleared(false);
    toast.success("Настройки сохранены");
  };

  if (authIsLoading || marathonQuery.isLoading) {
    return (
      <CatalogPageShell title={<T k="marathons.titlePage" defaultText="Марафоны" />}>
        <div className="flex h-[400px] items-center justify-center">
          <Image src={Dino.src} alt="" width={120} height={120} />
        </div>
      </CatalogPageShell>
    );
  }

  if (!isTeacher) {
    return (
      <CatalogPageShell title={<T k="marathons.titlePage" defaultText="Марафоны" />}>
        <p className="text-center">
          <T
            k="marathons.teachersOnly"
            defaultText="Раздел марафонов доступен учителю"
          />
        </p>
      </CatalogPageShell>
    );
  }

  const marathon = marathonQuery.data;
  const coverSrc = coverCleared ? "" : marathonCoverOf(marathon);
  const tabs: [TTab, string][] = [
    ["lessons", "Уроки"],
    ["participants", "Участники"],
    ["review", "Проверка"],
    ...(showAllowlist ? ([["allowlist", "Список email"]] as [TTab, string][]) : []),
    ["settings", "Настройки"],
  ];

  return (
    <CatalogPageShell
      title={marathon?.title || <T k="marathons.titlePage" defaultText="Марафоны" />}
    >
      <div className="flex flex-col items-center gap-3">
        <MarathonCover
          marathon={coverCleared ? null : marathon}
          src={coverSrc}
          className="h-40 w-full max-w-[420px] rounded-[20px] object-cover"
        />
        <p className="text-sm text-default-500">
          {accessMode === "open_link" ? (
            <T k="marathons.accessOpenShort" defaultText="По ссылке" />
          ) : (
            <T
              k="marathons.accessAllowlistShort"
              defaultText="Только email из списка"
            />
          )}
          {" · "}
          {marathon?.is_active === false || marathon?.is_active === 0 ? (
            <T k="marathons.inactive" defaultText="Отключён" />
          ) : (
            <T k="marathons.active" defaultText="Активен" />
          )}
        </p>
        {hash ? (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <code className="rounded-lg bg-brand-gray px-3 py-2 text-sm">
              {publicMarathonUrl(hash)}
            </code>
            <Button color="primary" onPress={() => void copyLink()}>
              <T k="marathons.copyLink" defaultText="Скопировать ссылку" />
            </Button>
          </div>
        ) : (
          <p className="text-sm text-default-500">
            <T
              k="marathons.hashPending"
              defaultText="Публичная ссылка появится после сохранения марафона"
            />
          </p>
        )}
        <div className="flex flex-wrap justify-center gap-2">
          {tabs.map(([key, label]) => (
            <Button
              key={key}
              variant={tab === key ? "solid" : "bordered"}
              color={tab === key ? "primary" : "default"}
              onPress={() => setTab(key)}
            >
              <T k={`marathons.tab.${key}`} defaultText={label} />
            </Button>
          ))}
        </div>
      </div>

      {tab === "lessons" && (
        <MarathonLessonPicker
          marathonId={id}
          lessons={lessonsQuery.data || []}
          progressMode={marathon?.progress_mode}
          isSaving={
            mutations.addLesson.isPending ||
            mutations.removeLesson.isPending ||
            mutations.reorderLessons.isPending
          }
          isOverrideBusy={mutations.setLessonOverride.isPending}
          onOpenLesson={(marathonLessonId) => {
            void mutations.setLessonOverride.mutateAsync({
              marathonLessonId,
              open: true,
            });
          }}
          onCloseLesson={(marathonLessonId) => {
            void mutations.setLessonOverride.mutateAsync({
              marathonLessonId,
              open: false,
            });
          }}
          onClearOverride={(marathonLessonId) => {
            void mutations.setLessonOverride.mutateAsync({
              marathonLessonId,
              open: null,
            });
          }}
          onAddSource={async (sourceId, is2easy) => {
            try {
              const result = await mutations.addLesson.mutateAsync({
                sourceId,
                is2easy,
              });
              return {
                ok: true,
                kind: result.classification.kind,
                attachedLessonId: result.classification.attachedLessonId,
              };
            } catch (error) {
              const err = error as Error & { status?: number; is2easy?: boolean };
              return {
                ok: false,
                message: marathonAddErrorMessage({
                  is2easy: Boolean(is2easy || err.is2easy),
                  status: err.status,
                  serverMessage: err.message,
                }),
              };
            }
          }}
          onRemove={async (marathonLessonId) => {
            await mutations.removeLesson.mutateAsync(marathonLessonId);
          }}
          onReorder={async (marathonLessonIds) => {
            await mutations.reorderLessons.mutateAsync(marathonLessonIds);
          }}
        />
      )}

      {tab === "review" && (
        <MarathonReviewPanel
          marathonId={id}
          participants={
            progressQuery.data?.participants?.length
              ? progressQuery.data.participants
              : participantsQuery.data || []
          }
          lessons={
            progressQuery.data?.lessons?.length
              ? progressQuery.data.lessons.map((row) => {
                  const titled = (lessonsQuery.data || []).find(
                    (lesson) =>
                      Number(lesson.id) === Number(row.id) ||
                      Number(lesson.lesson_id) === Number(row.lesson_id),
                  );
                  return titled
                    ? { ...row, title: titled.title, image_path: titled.image_path }
                    : row;
                })
              : lessonsQuery.data || []
          }
          progress={progressQuery.data?.progress || []}
          teacherReview={Boolean(marathon?.teacher_review)}
          sequentialUnlockOn={marathon?.sequential_unlock_on}
        />
      )}

      {tab === "participants" && (
        <MarathonParticipantsPanel
          participants={participantsQuery.data || []}
          seatUsed={seats.marathonCount}
          seatLimit={seats.marathonLimit}
          isBusy={
            mutations.setParticipantActive.isPending ||
            mutations.addParticipant.isPending
          }
          onAdd={(email) => {
            void mutations.addParticipant.mutateAsync(email);
          }}
          onToggle={(participant, active) => {
            void mutations.setParticipantActive.mutateAsync({
              participantId: participant.id,
              active,
            });
          }}
        />
      )}

      {tab === "allowlist" && showAllowlist && (
        <MarathonAllowlistPanel
          rows={allowlistQuery.data || []}
          isBusy={
            mutations.addAllowlist.isPending ||
            mutations.removeAllowlist.isPending
          }
          onAdd={(emails) => {
            void mutations.addAllowlist.mutateAsync(emails);
          }}
          onRemove={(row) => {
            void mutations.removeAllowlist.mutateAsync(row);
          }}
        />
      )}

      {tab === "settings" && (
        <div className="mx-auto flex w-full max-w-[720px] flex-col gap-6">
          <ImageUpload
            label={
              (
                <T k="marathons.cover" defaultText="Обложка" />
              ) as unknown as string
            }
            images={images}
            setImages={(next) => {
              setImages(next);
              if (next.length) setCoverCleared(false);
            }}
            withInternetSearch
            fullWidth
          />
          {!coverCleared && marathonCoverOf(marathon) && !images.length && (
            <Button
              variant="light"
              color="danger"
              onPress={() => setCoverCleared(true)}
            >
              <T k="marathons.removeCover" defaultText="Убрать обложку" />
            </Button>
          )}
          <MarathonSettingsForm
            value={settings}
            onChange={setSettings}
            subscription={subscription}
          />
          <Button
            color="primary"
            isLoading={mutations.update.isPending}
            onPress={() => void saveSettings()}
          >
            <T k="marathons.save" defaultText="Сохранить" />
          </Button>
          <Button
            color="danger"
            variant="bordered"
            onPress={() => setDeleteOpen(true)}
          >
            <T k="marathons.delete" defaultText="Удалить марафон" />
          </Button>
        </div>
      )}

      <Modal isOpen={deleteOpen} onClose={() => setDeleteOpen(false)}>
        <ModalContent>
          <ModalHeader>
            <T k="marathons.delete" defaultText="Удалить марафон" />
          </ModalHeader>
          <ModalBody>
            <T
              k="marathons.deleteConfirm"
              defaultText="Марафон исчезнет из списка, ссылка перестанет открываться. Это действие нельзя отменить."
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="light" onPress={() => setDeleteOpen(false)}>
              <T k="marathons.cancel" defaultText="Отмена" />
            </Button>
            <Button
              color="danger"
              isLoading={mutations.remove.isPending}
              onPress={() => {
                void mutations.remove.mutateAsync().then(() => {
                  toast.success("Марафон удалён");
                  router.push("/marathons");
                });
              }}
            >
              <T k="marathons.delete" defaultText="Удалить марафон" />
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </CatalogPageShell>
  );
}
