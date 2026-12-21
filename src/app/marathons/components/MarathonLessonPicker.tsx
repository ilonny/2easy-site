"use client";

import { fetchGet } from "@/api";
import { withReturnTo } from "@/app/editor/lib/editorBack";
import { CreateLessonModalForm } from "@/app/lessons/components/CreateLessonModalForm";
import {
  catalogFetchParams,
  useCatalogWorkspace,
  withCatalogQuery,
} from "@/app/school/lib/catalogWorkspace";
import { T } from "@/i18n/T";
import {
  Button,
  Chip,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
  Tab,
  Tabs,
} from "@nextui-org/react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { MarathonCover } from "./MarathonCover";
import {
  constructorLessonIdOf,
  filterPickerLessons,
  hasOriginalAttachRows,
  isMarathonCopyRow,
  lessonSourceKind,
  marathonConstructorReturnTo,
  mineCatalogLessons,
  reorderRowIds,
  sourceAlreadyHasCopy,
  sourceAlreadyOriginalAttached,
  twoEasyCatalogLessons,
  type TMarathonPickerLesson,
  type TMarathonPickerSource,
} from "../lib/lessonCopies";
import {
  accessOverrideOf,
  marathonLessonRowId,
} from "../lib/settings";
import type { TMarathonLesson, TMarathonProgressMode } from "../lib/types";

type TAddResult = {
  ok: boolean;
  kind?: "copy" | "original-attach" | "skipped" | "failed";
  attachedLessonId?: number;
  message?: string;
};

type TProps = {
  marathonId: number;
  lessons: TMarathonLesson[];
  isSaving?: boolean;
  progressMode?: TMarathonProgressMode | string;
  onAddSource: (sourceId: number, is2easy?: boolean) => Promise<TAddResult>;
  onRemove: (marathonLessonId: number) => Promise<void> | void;
  onReorder: (marathonLessonIds: number[]) => Promise<void> | void;
  onOpenLesson?: (marathonLessonId: number) => void;
  onCloseLesson?: (marathonLessonId: number) => void;
  onClearOverride?: (marathonLessonId: number) => void;
  isOverrideBusy?: boolean;
};

const overrideLabel = (row: TMarathonLesson) => {
  const override = accessOverrideOf(row);
  if (override === "open") return "Открыт учителем";
  if (override === "closed") return "Закрыт учителем";
  return "По режиму прохождения";
};

const readJson = async (res: Response) => res.json();

export const MarathonLessonPicker = ({
  marathonId,
  lessons,
  isSaving,
  progressMode,
  onAddSource,
  onRemove,
  onReorder,
  onOpenLesson,
  onCloseLesson,
  onClearOverride,
  isOverrideBusy,
}: TProps) => {
  const router = useRouter();
  const workspace = useCatalogWorkspace();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<TMarathonPickerSource>("mine");
  const [mine, setMine] = useState<TMarathonPickerLesson[]>([]);
  const [twoEasy, setTwoEasy] = useState<TMarathonPickerLesson[]>([]);
  const [mineLoaded, setMineLoaded] = useState(false);
  const [twoEasyLoaded, setTwoEasyLoaded] = useState(false);
  const [listLoading, setListLoading] = useState(false);
  const [copyingId, setCopyingId] = useState(0);
  const [copyingSource, setCopyingSource] = useState<TMarathonPickerSource | "">(
    "",
  );

  const busy = Boolean(isSaving || copyingId);

  const loadMine = useCallback(async () => {
    const catalogRes = await fetchGet({
      path: withCatalogQuery("/v2/catalog", workspace),
      isSecure: true,
      ...catalogFetchParams(workspace),
    });
    const catalogData = await readJson(catalogRes);
    if (catalogData?.success !== false && Array.isArray(catalogData?.items)) {
      setMine(mineCatalogLessons(catalogData.items));
      return;
    }
    const lessonsRes = await fetchGet({
      path: withCatalogQuery("/lessons", workspace),
      isSecure: true,
      ...catalogFetchParams(workspace),
    });
    const lessonsData = await readJson(lessonsRes);
    const rows = Array.isArray(lessonsData?.lessons) ? lessonsData.lessons : [];
    setMine(
      mineCatalogLessons(
        rows.filter(
          (row: { user_id?: number; is_marathon_copy?: unknown }) =>
            Number(row.user_id) !== 1,
        ),
      ),
    );
  }, [workspace]);

  const loadTwoEasy = useCallback(async () => {
    const res = await fetchGet({
      path: "/main-page-lessons?disable_limit=1",
    });
    const data = await readJson(res);
    const rows = Array.isArray(data?.lessons) ? data.lessons : [];
    setTwoEasy(twoEasyCatalogLessons(rows));
  }, []);

  const loadPickerLists = useCallback(async () => {
    setListLoading(true);
    try {
      await Promise.all([
        loadMine().then(() => setMineLoaded(true)),
        loadTwoEasy()
          .then(() => setTwoEasyLoaded(true))
          .catch(() => {
            setTwoEasy([]);
            setTwoEasyLoaded(true);
          }),
      ]);
    } catch {
      setMineLoaded(true);
      setTwoEasyLoaded(true);
    } finally {
      setListLoading(false);
    }
  }, [loadMine, loadTwoEasy]);

  useEffect(() => {
    if (!pickerOpen) return;
    void loadPickerLists();
  }, [pickerOpen, loadPickerLists]);

  const activeList = tab === "2easy" ? twoEasy : mine;
  const filtered = useMemo(
    () => filterPickerLessons(activeList, query),
    [activeList, query],
  );

  const openConstructor = (lessonId: number) => {
    if (!lessonId || !marathonId) return;
    router.push(
      withReturnTo(`/editor/${lessonId}`, marathonConstructorReturnTo(marathonId)),
    );
  };

  const addFromPicker = async (
    lesson: TMarathonPickerLesson,
    extraCopy = false,
  ) => {
    if (busy || copyingId) return;
    const sourceId = Number(lesson.id);
    if (!sourceId) return;
    setCopyingId(sourceId);
    setCopyingSource(lesson.source);
    try {
      const result = await onAddSource(sourceId, lesson.source === "2easy");
      if (!result.ok) {
        toast.error(result.message || "Не удалось добавить урок");
        return;
      }
      if (result.kind === "copy") {
        toast.success("Копия добавлена в марафон");
        return;
      }
      if (result.kind === "original-attach") {
        toast.warn(
          "Сервер добавил исходный урок, не копию. Правки каталога изменят марафон.",
        );
        return;
      }
      if (result.kind === "skipped") {
        toast.info(
          extraCopy
            ? "Сервер пропустил повторное добавление этого исходника."
            : "Этот урок уже в марафоне.",
        );
        return;
      }
      toast.error(result.message || "Не удалось добавить урок");
    } finally {
      setCopyingId(0);
      setCopyingSource("");
    }
  };

  const move = (index: number, dir: -1 | 1) => {
    if (busy) return;
    const next = reorderRowIds(lessons, index, dir);
    const current = lessons
      .map((row) => marathonLessonRowId(row))
      .filter((id) => id > 0);
    if (next.join(",") === current.join(",")) return;
    void onReorder(next);
  };

  const removeRow = (rowId: number) => {
    if (busy || !rowId) return;
    void Promise.resolve(onRemove(rowId))
      .then(() => {
        toast.success("Урок убран из марафона. Исходник в каталоге сохранён.");
      })
      .catch((error: Error) => {
        toast.error(error?.message || "Не удалось убрать урок из марафона");
      });
  };

  const originalsBanner = hasOriginalAttachRows(lessons);
  const loaded = tab === "2easy" ? twoEasyLoaded : mineLoaded;
  const emptyActive = loaded && !listLoading && !activeList.length;
  const emptySearch = loaded && !listLoading && !!activeList.length && !filtered.length;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-default-500">
        <T
          k="marathons.copyHint"
          defaultText="В марафон добавляется копия урока. Исходник в каталоге не меняется. Правки здесь не меняют оригинал."
        />
      </p>
      {originalsBanner && (
        <p className="text-sm text-default-500">
          <T
            k="marathons.originalsBanner"
            defaultText="Некоторые уроки ещё не скопированы. Правки исходника изменят марафон."
          />
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          color="primary"
          isDisabled={busy}
          onPress={() => setPickerOpen(true)}
        >
          <T k="marathons.addLesson" defaultText="Добавить урок" />
        </Button>
        <Button
          variant="bordered"
          isDisabled={busy}
          onPress={() => setCreateOpen(true)}
        >
          <T k="marathons.createLesson" defaultText="Создать урок" />
        </Button>
        {busy && <Spinner size="sm" />}
      </div>
      {progressMode === "closed" && (
        <p className="text-sm text-default-500">
          <T
            k="marathons.closedModeHint"
            defaultText="Закрытый режим: участники видят урок только после того, как учитель его откроет."
          />
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {lessons.map((row, index) => {
          const copyId = constructorLessonIdOf(row);
          const rowId = marathonLessonRowId(row);
          const override = accessOverrideOf(row);
          const isCopy = isMarathonCopyRow(row);
          const sourceKind = lessonSourceKind(row);
          return (
            <li
              key={`${rowId || copyId}-${index}`}
              className="flex flex-wrap items-center gap-3 rounded-[14px] bg-brand-gray px-3 py-2"
            >
              <MarathonCover
                src={row.image_path}
                className="size-12 rounded-lg object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <p className="truncate font-medium">
                    {row.title || `#${copyId || rowId}`}
                  </p>
                  <Chip size="sm" variant="flat" color={isCopy ? "primary" : "warning"}>
                    {isCopy ? (
                      <T k="marathons.chipCopy" defaultText="Копия" />
                    ) : (
                      <T k="marathons.chipOriginal" defaultText="Исходник" />
                    )}
                  </Chip>
                </div>
                <p className="text-xs text-default-500">
                  {sourceKind === "2easy" ? (
                    <T k="marathons.source2easy" defaultText="2easy" />
                  ) : sourceKind === "mine" ? (
                    <T k="marathons.sourceMine" defaultText="Мои" />
                  ) : null}
                  {sourceKind ? " · " : ""}
                  <T
                    k={
                      override === "open"
                        ? "marathons.overrideOpen"
                        : override === "closed"
                          ? "marathons.overrideClosed"
                          : "marathons.overrideNone"
                    }
                    defaultText={overrideLabel(row)}
                  />
                </p>
              </div>
              {copyId > 0 && (
                <Button
                  size="sm"
                  variant="bordered"
                  isDisabled={busy}
                  onPress={() => openConstructor(copyId)}
                >
                  <T
                    k="marathons.openConstructor"
                    defaultText="Открыть конструктор"
                  />
                </Button>
              )}
              {progressMode === "closed" && onOpenLesson && rowId > 0 && (
                <Button
                  size="sm"
                  color="primary"
                  variant={override === "open" ? "solid" : "bordered"}
                  isLoading={isOverrideBusy}
                  isDisabled={busy}
                  onPress={() => onOpenLesson(rowId)}
                >
                  <T k="marathons.openForParticipants" defaultText="Открыть" />
                </Button>
              )}
              {progressMode === "closed" && onCloseLesson && rowId > 0 && (
                <Button
                  size="sm"
                  variant={override === "closed" ? "solid" : "bordered"}
                  isLoading={isOverrideBusy}
                  isDisabled={busy}
                  onPress={() => onCloseLesson(rowId)}
                >
                  <T k="marathons.closeForParticipants" defaultText="Закрыть" />
                </Button>
              )}
              {progressMode !== "closed" && override && onClearOverride && rowId > 0 && (
                <Button
                  size="sm"
                  variant="bordered"
                  isLoading={isOverrideBusy}
                  isDisabled={busy}
                  onPress={() => onClearOverride(rowId)}
                >
                  <T k="marathons.clearOverride" defaultText="Сбросить к режиму" />
                </Button>
              )}
              <Button
                size="sm"
                variant="light"
                isDisabled={busy}
                onPress={() => move(index, -1)}
              >
                ↑
              </Button>
              <Button
                size="sm"
                variant="light"
                isDisabled={busy}
                onPress={() => move(index, 1)}
              >
                ↓
              </Button>
              <Button
                size="sm"
                color="danger"
                variant="light"
                onPress={() => removeRow(rowId)}
                isDisabled={busy}
              >
                <T k="marathons.remove" defaultText="Убрать" />
              </Button>
            </li>
          );
        })}
      </ul>
      {!lessons.length && (
        <p className="text-sm text-default-500">
          <T
            k="marathons.noLessons"
            defaultText="Добавьте уроки из своих материалов или каталога 2easy"
          />
        </p>
      )}

      <Modal
        isOpen={pickerOpen}
        onClose={() => {
          if (copyingId) return;
          setPickerOpen(false);
        }}
        size="3xl"
        scrollBehavior="inside"
      >
        <ModalContent>
          <ModalHeader>
            <T k="marathons.pickLesson" defaultText="Выберите урок" />
          </ModalHeader>
          <ModalBody className="gap-3">
            <Tabs
              selectedKey={tab}
              onSelectionChange={(key) =>
                setTab(String(key) === "2easy" ? "2easy" : "mine")
              }
              aria-label="Источник уроков"
            >
              <Tab
                key="mine"
                title={<T k="marathons.tabMine" defaultText="Мои уроки" />}
              />
              <Tab
                key="2easy"
                title={<T k="marathons.tab2easy" defaultText="2easy" />}
              />
            </Tabs>
            <Input
              value={query}
              onValueChange={setQuery}
              placeholder="Поиск"
              aria-label="Поиск"
            />
            {listLoading && (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            )}
            {!listLoading && emptyActive && (
              <p className="text-sm text-default-500">
                {tab === "2easy" ? (
                  <T
                    k="marathons.empty2easy"
                    defaultText="Каталог 2easy пуст или не загрузился."
                  />
                ) : (
                  <T
                    k="marathons.emptyMine"
                    defaultText="Пока нет своих уроков. Создайте урок или возьмите из 2easy."
                  />
                )}
              </p>
            )}
            {!listLoading && emptySearch && (
              <p className="text-sm text-default-500">
                <T k="marathons.emptySearch" defaultText="Ничего не найдено." />
              </p>
            )}
            <ul className="flex max-h-[50vh] flex-col gap-2 overflow-auto">
              {filtered.map((lesson) => {
                const hasCopy = sourceAlreadyHasCopy(lessons, lesson.id);
                const hasOriginal = sourceAlreadyOriginalAttached(
                  lessons,
                  lesson.id,
                );
                const copying =
                  copyingId === lesson.id && copyingSource === lesson.source;
                return (
                  <li key={`${lesson.source}-${lesson.id}`}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-[12px] px-2 py-2 text-left hover:bg-brand-gray disabled:opacity-60"
                      disabled={busy || Boolean(copyingId)}
                      onClick={() => void addFromPicker(lesson, hasCopy)}
                    >
                      <MarathonCover
                        src={lesson.image_path}
                        className="size-12 rounded-lg object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">
                          {lesson.title}
                        </span>
                        <span className="text-xs text-default-500">
                          {lesson.source === "2easy" ? (
                            <T k="marathons.source2easy" defaultText="2easy" />
                          ) : (
                            <T k="marathons.sourceMine" defaultText="Мои" />
                          )}
                        </span>
                      </span>
                      {(hasCopy || hasOriginal) && (
                        <span className="flex shrink-0 flex-col items-end gap-1">
                          <Chip size="sm" variant="flat">
                            {hasCopy ? (
                              <T
                                k="marathons.alreadyHasCopy"
                                defaultText="уже есть копия"
                              />
                            ) : (
                              <T
                                k="marathons.alreadyInMarathon"
                                defaultText="уже в марафоне"
                              />
                            )}
                          </Chip>
                          {hasCopy && (
                            <span className="text-xs text-primary">
                              <T
                                k="marathons.addAnotherCopy"
                                defaultText="Добавить ещё копию"
                              />
                            </span>
                          )}
                        </span>
                      )}
                      {copying && (
                        <span className="text-xs text-default-500">
                          <T k="marathons.copying" defaultText="Копируем…" />
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </ModalBody>
          <ModalFooter className="flex-col items-stretch gap-2 sm:flex-row sm:items-center">
            <p className="flex-1 text-sm text-default-500">
              <T
                k="marathons.pickerCopyWarning"
                defaultText="Будет создана копия. Оригинал останется как есть."
              />
            </p>
            <Button
              variant="light"
              isDisabled={Boolean(copyingId)}
              onPress={() => setPickerOpen(false)}
            >
              <T k="marathons.cancel" defaultText="Отмена" />
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      <CreateLessonModalForm
        isVisible={createOpen}
        setIsVisible={setCreateOpen}
        onSuccess={(createdLessonId) => {
          setCreateOpen(false);
          void (async () => {
            setCopyingId(createdLessonId);
            try {
              const result = await onAddSource(createdLessonId, false);
              if (!result.ok) {
                toast.error(
                  result.message ||
                    "Урок создан, но не удалось добавить его в марафон.",
                );
                return;
              }
              const attachedId = Number(result.attachedLessonId || 0);
              if (result.kind === "copy") {
                toast.success("Копия добавлена в марафон");
              } else if (result.kind === "original-attach") {
                toast.warn(
                  "Сервер добавил исходный урок, не копию. Правки каталога изменят марафон.",
                );
              }
              if (attachedId > 0) {
                openConstructor(attachedId);
                return;
              }
              toast.error(
                "Урок создан, но сервер не вернул id копии для конструктора.",
              );
            } finally {
              setCopyingId(0);
            }
          })();
        }}
      />
    </div>
  );
};
