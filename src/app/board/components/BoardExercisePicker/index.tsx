"use client";

import { ChooseTemplateModal } from "@/app/editor/components/create/ChooseTemplateModal";
import type { TTemplate } from "@/app/editor/components/create/ChooseTemplateModal/templates";
import { EditorRootModal } from "@/app/editor/components/editor/EditorRootModal";
import { getImageUrl } from "@/app/editor/helpers";
import { EditorContext } from "@/app/editor/context";
import {
  titleFromEx,
  typeLabelFromEx,
  type TBoardExItem,
} from "@/app/board/hooks/useBoardExerciseCatalog";
import { useLessons } from "@/app/lessons/hooks/useLessons";
import type { TLesson } from "@/app/lessons/types";
import { AuthContext } from "@/auth";
import Bg from "@/assets/images/create_lesson_bg_card.png";
import {
  Button,
  Checkbox,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Spinner,
} from "@nextui-org/react";
import { OVERLAY_ABOVE_HEADER_Z_CLASS } from "@/constants/uiLayers";
import {
  FC,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "react-toastify";
import styles from "./styles.module.css";

type TTab = "current" | "mine" | "twoseasy" | "create";

type TProps = {
  isOpen: boolean;
  onClose: () => void;
  boardLessonId: number;
  primaryList: TBoardExItem[];
  primaryLoading?: boolean;
  fetchLessonList: (lessonId: number) => Promise<TBoardExItem[] | void>;
  onPickMany: (exList: TBoardExItem[]) => void;
  onCreated: (exId: number, lessonId: number) => void;
};

const TWOeASY_USER_ID = 1;

const parseTags = (tags?: string) =>
  (tags || "")
    .split(",")
    .map((tag) => tag.trim().replaceAll("[", "").replaceAll("]", ""))
    .filter(Boolean)
    .slice(0, 4);

const lessonMatchesQuery = (lesson: TLesson, query: string) => {
  if (!query) return true;
  const haystack =
    `${lesson.title || ""} ${lesson.description || ""} ${lesson.tags || ""}`.toLowerCase();
  return haystack.includes(query);
};

export const BoardExercisePicker: FC<TProps> = ({
  isOpen,
  onClose,
  boardLessonId,
  primaryList,
  primaryLoading,
  fetchLessonList,
  onPickMany,
  onCreated,
}) => {
  const { profile } = useContext(AuthContext);
  const teacherUserId = Number(profile?.user_id || profile?.id || 0);
  const [tab, setTab] = useState<TTab>(boardLessonId ? "current" : "mine");
  const [query, setQuery] = useState("");
  const [lessonQuery, setLessonQuery] = useState("");
  const [templateOpen, setTemplateOpen] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [chosenTemplate, setChosenTemplate] = useState<TTemplate | null>(null);
  const [chosenExToEdit, setChosenExToEdit] = useState<TBoardExItem | null>(
    null,
  );
  const [selectedLessonId, setSelectedLessonId] = useState(0);
  const [remoteList, setRemoteList] = useState<TBoardExItem[]>([]);
  const [remoteLoading, setRemoteLoading] = useState(false);
  const [selectedById, setSelectedById] = useState<
    Record<number, TBoardExItem>
  >({});
  const { setLessonIdOverride } = useContext(EditorContext);
  // Own cabinet lessons only — do not pull every course lesson from the catalog.
  const { lessons, getLessons, lessonsListIslLoading } = useLessons(
    undefined,
    undefined,
    true,
    false,
  );

  const createLessonId = boardLessonId || selectedLessonId;
  /** Snapshot of exercise ids before create — editors often call onSuccess() without id. */
  const idsBeforeCreateRef = useRef<Set<number>>(new Set());

  const selectedCount = useMemo(
    () => Object.keys(selectedById).length,
    [selectedById],
  );

  const clearSelection = useCallback(() => {
    setSelectedById({});
  }, []);

  const toggleEx = useCallback(
    (ex: TBoardExItem, resolveLessonId?: number) => {
      const id = Number(ex.id) || 0;
      if (!id) return;
      setSelectedById((prev) => {
        const next = { ...prev };
        if (next[id]) {
          delete next[id];
          return next;
        }
        next[id] = {
          ...ex,
          lesson_id: ex.lesson_id || resolveLessonId || boardLessonId || 0,
        };
        return next;
      });
    },
    [boardLessonId],
  );

  const setListSelection = useCallback(
    (items: TBoardExItem[], select: boolean, resolveLessonId?: number) => {
      setSelectedById((prev) => {
        const next = { ...prev };
        for (const ex of items) {
          const id = Number(ex.id) || 0;
          if (!id) continue;
          if (select) {
            next[id] = {
              ...ex,
              lesson_id: ex.lesson_id || resolveLessonId || boardLessonId || 0,
            };
          } else {
            delete next[id];
          }
        }
        return next;
      });
    },
    [boardLessonId],
  );

  const startCreate = useCallback(
    (lessonIdArg?: number) => {
      const lessonId = Number(lessonIdArg || createLessonId || 0);
      setChosenExToEdit(null);
      setChosenTemplate(null);
      if (lessonId > 0) {
        setSelectedLessonId(lessonId);
        setLessonIdOverride(lessonId);
      }
      setTemplateOpen(true);
    },
    [createLessonId, setLessonIdOverride],
  );

  useEffect(() => {
    if (!isOpen) return;
    setTab(boardLessonId ? "current" : "mine");
    setQuery("");
    setLessonQuery("");
    setSelectedLessonId(0);
    setRemoteList([]);
    setSelectedById({});
    void getLessons();
  }, [boardLessonId, getLessons, isOpen]);

  const isLessonBrowseTab = tab === "mine" || tab === "twoseasy";

  useEffect(() => {
    if (!isOpen || !selectedLessonId || !isLessonBrowseTab) return;
    let cancelled = false;
    setRemoteLoading(true);
    void fetchLessonList(selectedLessonId)
      .then((list) => {
        if (cancelled) return;
        if (Array.isArray(list)) setRemoteList(list);
      })
      .finally(() => {
        if (!cancelled) setRemoteLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchLessonList, isLessonBrowseTab, isOpen, selectedLessonId]);

  useEffect(() => {
    if (editorOpen && createLessonId) {
      setLessonIdOverride(createLessonId);
    }
    return () => {
      if (!editorOpen) setLessonIdOverride(null);
    };
  }, [createLessonId, editorOpen, setLessonIdOverride]);

  const filteredCurrent = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return primaryList;
    return primaryList.filter((ex) =>
      `${ex.title || ""} ${ex.type}`.toLowerCase().includes(q),
    );
  }, [primaryList, query]);

  const filteredRemote = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return remoteList;
    return remoteList.filter((ex) =>
      `${ex.title || ""} ${ex.type}`.toLowerCase().includes(q),
    );
  }, [query, remoteList]);

  const myLessons = useMemo(() => {
    return (lessons || []).filter((lesson) => {
      const ownerId = Number(lesson?.user_id || 0);
      if (!Number(lesson?.id)) return false;
      if (ownerId === TWOeASY_USER_ID) return false;
      if (teacherUserId > 0) return ownerId === teacherUserId;
      return ownerId !== TWOeASY_USER_ID;
    });
  }, [lessons, teacherUserId]);

  const twoEasyLessons = useMemo(() => {
    return (lessons || []).filter(
      (lesson) =>
        Number(lesson?.id) > 0 &&
        Number(lesson?.user_id || 0) === TWOeASY_USER_ID,
    );
  }, [lessons]);

  const browseLessons = tab === "twoseasy" ? twoEasyLessons : myLessons;

  const selectedLesson = useMemo(
    () =>
      (lessons || []).find(
        (lesson) => Number(lesson.id) === selectedLessonId,
      ) || null,
    [lessons, selectedLessonId],
  );

  const openCreateFlow = useCallback(() => {
    setTab("create");
    setQuery("");
    setLessonQuery("");
    if (boardLessonId || selectedLessonId) {
      // Creating into a 2easy catalog lesson is not allowed — only board/own.
      const selectedOwner = Number(selectedLesson?.user_id || 0);
      if (
        boardLessonId ||
        (selectedLessonId && selectedOwner !== TWOeASY_USER_ID)
      ) {
        startCreate();
        return;
      }
    }
    setSelectedLessonId(0);
  }, [boardLessonId, selectedLesson?.user_id, selectedLessonId, startCreate]);

  const onChooseTemplate = useCallback(
    async (template: TTemplate) => {
      const lessonId = Number(createLessonId || 0);
      if (lessonId > 0) {
        try {
          const list = await fetchLessonList(lessonId);
          idsBeforeCreateRef.current = new Set(
            (Array.isArray(list) ? list : [])
              .map((ex) => Number(ex.id) || 0)
              .filter(Boolean),
          );
        } catch {
          idsBeforeCreateRef.current = new Set();
        }
      } else {
        idsBeforeCreateRef.current = new Set();
      }
      setChosenTemplate(template);
      setTemplateOpen(false);
      setEditorOpen(true);
    },
    [createLessonId, fetchLessonList],
  );

  const handleCreated = useCallback(
    async (id?: number) => {
      setEditorOpen(false);
      setChosenTemplate(null);
      setChosenExToEdit(null);
      setLessonIdOverride(null);

      const lessonId = Number(createLessonId || 0);
      let exId = Number(id) || 0;

      // Most constructor editors call onSuccess() with no args. Recover the
      // freshly created exercise id from the lesson list instead of silently
      // skipping place-on-board.
      if (!exId && lessonId > 0) {
        try {
          const list = await fetchLessonList(lessonId);
          if (Array.isArray(list) && list.length) {
            const before = idsBeforeCreateRef.current;
            const created = list
              .filter((ex) => {
                const nextId = Number(ex.id) || 0;
                return nextId > 0 && !before.has(nextId);
              })
              .sort((a, b) => Number(b.id) - Number(a.id))[0];
            exId = Number(created?.id) || 0;
            if (!exId) {
              exId = Math.max(...list.map((ex) => Number(ex.id) || 0), 0);
            }
          }
        } catch (error) {
          console.error(error);
        }
      }

      if (!exId || !lessonId) {
        toast(
          "Задание сохранено в урок, но не удалось поставить на доску. Выберите его во вкладке урока.",
          { type: "warning" },
        );
        onClose();
        return;
      }

      onCreated(exId, lessonId);
      onClose();
    },
    [
      createLessonId,
      fetchLessonList,
      onClose,
      onCreated,
      setLessonIdOverride,
    ],
  );

  const lastSortIndex = useMemo(() => {
    const list = isLessonBrowseTab ? remoteList : primaryList;
    if (!list.length) return 0;
    return Math.max(...list.map((ex) => Number(ex.sortIndex || 0))) + 1;
  }, [isLessonBrowseTab, primaryList, remoteList]);

  const openLessonBrowseTab = useCallback((next: "mine" | "twoseasy") => {
    setTab(next);
    setQuery("");
    setLessonQuery("");
    setSelectedLessonId(0);
    setRemoteList([]);
  }, []);

  const handleAddSelected = useCallback(() => {
    const list = Object.values(selectedById);
    if (!list.length) return;
    onPickMany(list);
    onClose();
  }, [onClose, onPickMany, selectedById]);

  const renderLessonCards = (
    mode: "pick-for-list" | "pick-for-create",
    source: TLesson[],
    emptyText: string,
  ) => {
    const q = lessonQuery.trim().toLowerCase();
    const list = source.filter((lesson) => lessonMatchesQuery(lesson, q));
    return (
      <>
        <Input
          size="sm"
          placeholder="Поиск урока по названию, тегу или описанию…"
          value={lessonQuery}
          onValueChange={setLessonQuery}
          autoFocus
        />
        {lessonsListIslLoading ? (
          <div className={styles.center}>
            <Spinner size="sm" />
          </div>
        ) : list.length === 0 ? (
          <p className={styles.hint}>{emptyText}</p>
        ) : (
          <ul className={styles.lessonList}>
            {list.map((lesson) => {
              const tags = parseTags(lesson.tags);
              const imageSrc = lesson.image_path
                ? getImageUrl(lesson.image_path)
                : Bg.src;
              return (
                <li key={lesson.id}>
                  <button
                    type="button"
                    className={styles.lessonCard}
                    onClick={() => {
                      const lessonId = Number(lesson.id);
                      setSelectedLessonId(lessonId);
                      setQuery("");
                      if (mode === "pick-for-create") {
                        startCreate(lessonId);
                      }
                    }}
                  >
                    <span
                      className={styles.lessonCover}
                      style={{ backgroundImage: `url(${imageSrc})` }}
                      aria-hidden
                    />
                    <span className={styles.lessonBody}>
                      <span className={styles.lessonTitle}>
                        {lesson.title || `Урок ${lesson.id}`}
                      </span>
                      {tags.length ? (
                        <span className={styles.lessonTags}>
                          {tags.map((tag) => (
                            <span key={tag} className={styles.lessonTag}>
                              {tag}
                            </span>
                          ))}
                        </span>
                      ) : null}
                      {lesson.description ? (
                        <span className={styles.lessonDesc}>
                          {lesson.description.length > 120
                            ? `${lesson.description.slice(0, 120)}…`
                            : lesson.description}
                        </span>
                      ) : (
                        <span className={styles.lessonDescMuted}>
                          Без описания
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
  };

  const renderExerciseList = (
    items: TBoardExItem[],
    loadingList: boolean | undefined,
    emptyText: string,
    resolveLessonId?: number,
  ) => {
    const selectedInList = items.filter(
      (ex) => selectedById[Number(ex.id) || 0],
    );
    const allSelected =
      items.length > 0 && selectedInList.length === items.length;
    const someSelected =
      selectedInList.length > 0 && selectedInList.length < items.length;

    return (
      <>
        <Input
          size="sm"
          placeholder="Поиск задания по названию…"
          value={query}
          onValueChange={setQuery}
        />
        {loadingList ? (
          <div className={styles.center}>
            <Spinner size="sm" />
          </div>
        ) : items.length === 0 ? (
          <p className={styles.hint}>{emptyText}</p>
        ) : (
          <>
            <div className={styles.selectAllRow}>
              <Checkbox
                size="sm"
                isSelected={allSelected}
                isIndeterminate={someSelected}
                onValueChange={(checked) => {
                  setListSelection(items, checked, resolveLessonId);
                }}
              >
                Выбрать все
              </Checkbox>
              {selectedInList.length > 0 ? (
                <span className={styles.selectAllMeta}>
                  {selectedInList.length} из {items.length}
                </span>
              ) : null}
            </div>
            <ul className={styles.list}>
              {items.map((ex) => {
                const id = Number(ex.id) || 0;
                const isChosen = !!selectedById[id];
                return (
                  <li key={ex.id}>
                    <button
                      type="button"
                      className={`${styles.row} ${isChosen ? styles.rowSelected : ""}`}
                      onClick={() => toggleEx(ex, resolveLessonId)}
                    >
                      <Checkbox
                        size="sm"
                        isSelected={isChosen}
                        classNames={{
                          base: "pointer-events-none shrink-0",
                        }}
                        aria-hidden
                      />
                      <span className={styles.rowTitle}>
                        {ex.title || titleFromEx(ex)}
                      </span>
                      <span className={styles.rowMeta}>
                        {typeLabelFromEx(ex.type)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </>
    );
  };

  const renderBrowseTab = (sourceEmpty: string) =>
    selectedLessonId && selectedLesson ? (
      <>
        <div className={styles.selectedLessonBar}>
          <button
            type="button"
            className={styles.backBtn}
            onClick={() => {
              setSelectedLessonId(0);
              setRemoteList([]);
              setQuery("");
            }}
          >
            ← Назад к урокам
          </button>
          <div className={styles.selectedLessonMeta}>
            <span
              className={styles.selectedLessonCover}
              style={{
                backgroundImage: `url(${
                  selectedLesson.image_path
                    ? getImageUrl(selectedLesson.image_path)
                    : Bg.src
                })`,
              }}
              aria-hidden
            />
            <div>
              <div className={styles.selectedLessonTitle}>
                {selectedLesson.title || `Урок ${selectedLesson.id}`}
              </div>
              {parseTags(selectedLesson.tags).length ? (
                <div className={styles.lessonTags}>
                  {parseTags(selectedLesson.tags).map((tag) => (
                    <span key={tag} className={styles.lessonTag}>
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>
        {boardLessonId && selectedLessonId !== boardLessonId ? (
          <p className={styles.hint}>
            При добавлении задание скопируется в текущий урок — иначе ученики
            его не откроют.
          </p>
        ) : null}
        {renderExerciseList(
          filteredRemote,
          remoteLoading,
          "В уроке нет интерактивных заданий.",
          selectedLessonId,
        )}
      </>
    ) : (
      <>
        <p className={styles.hint}>
          Найдите урок и выберите его — покажем список интерактивных заданий.
        </p>
        {renderLessonCards("pick-for-list", browseLessons, sourceEmpty)}
      </>
    );

  const showSelectionFooter = tab !== "create";

  return (
    <>
      <Modal
        isOpen={isOpen && !templateOpen && !editorOpen}
        onClose={onClose}
        size="3xl"
        scrollBehavior="inside"
        classNames={{
          wrapper: OVERLAY_ABOVE_HEADER_Z_CLASS,
          backdrop: OVERLAY_ABOVE_HEADER_Z_CLASS,
        }}
      >
        <ModalContent>
          <ModalHeader>Интерактивное задание на доску</ModalHeader>
          <ModalBody className={styles.body}>
            <div className={styles.tabs}>
              {boardLessonId ? (
                <button
                  type="button"
                  className={`${styles.tab} ${tab === "current" ? styles.tabActive : ""}`}
                  onClick={() => {
                    setTab("current");
                    setQuery("");
                  }}
                >
                  Из этого урока
                </button>
              ) : null}
              <button
                type="button"
                className={`${styles.tab} ${tab === "mine" ? styles.tabActive : ""}`}
                onClick={() => openLessonBrowseTab("mine")}
              >
                Мои уроки
              </button>
              <button
                type="button"
                className={`${styles.tab} ${tab === "twoseasy" ? styles.tabActive : ""}`}
                onClick={() => openLessonBrowseTab("twoseasy")}
              >
                Уроки 2EASY
              </button>
              <button
                type="button"
                className={`${styles.tab} ${tab === "create" ? styles.tabActive : ""}`}
                onClick={openCreateFlow}
              >
                Создать
              </button>
            </div>

            {tab === "create" ? (
              <div className={styles.createBlock}>
                {boardLessonId ? (
                  <>
                    <p className={styles.hint}>
                      Новое интерактивное задание сохранится в текущий урок
                      (ответы общие с плеером).
                    </p>
                    <Button color="primary" onPress={() => startCreate()}>
                      Выбрать шаблон
                    </Button>
                  </>
                ) : (
                  <>
                    <p className={styles.hint}>
                      Выберите свой урок, в который сохранить новое
                      интерактивное задание — откроется классический конструктор
                      с выбором шаблона.
                    </p>
                    {renderLessonCards(
                      "pick-for-create",
                      myLessons,
                      "У вас пока нет своих уроков.",
                    )}
                  </>
                )}
              </div>
            ) : null}

            {tab === "current"
              ? renderExerciseList(
                  filteredCurrent,
                  primaryLoading,
                  "В уроке пока нет интерактивных заданий.",
                )
              : null}

            {tab === "mine"
              ? renderBrowseTab("У вас пока нет своих уроков.")
              : null}

            {tab === "twoseasy"
              ? renderBrowseTab("Уроки 2EASY не найдены.")
              : null}
          </ModalBody>
          {showSelectionFooter ? (
            <ModalFooter className={styles.footer}>
              <span className={styles.footerCount}>
                Выбрано: {selectedCount}
              </span>
              <div className={styles.footerActions}>
                <Button
                  size="sm"
                  variant="light"
                  isDisabled={selectedCount === 0}
                  onPress={clearSelection}
                >
                  Сбросить
                </Button>
                <Button
                  size="sm"
                  color="primary"
                  isDisabled={selectedCount === 0}
                  onPress={handleAddSelected}
                >
                  Добавить {selectedCount > 0 ? selectedCount : ""}
                </Button>
              </div>
            </ModalFooter>
          ) : null}
        </ModalContent>
      </Modal>

      <ChooseTemplateModal
        isVisible={templateOpen}
        setIsVisible={setTemplateOpen}
        onChooseTemplate={onChooseTemplate}
      />
      <EditorRootModal
        isVisible={editorOpen}
        setIsVisible={(visible) => {
          setEditorOpen(visible);
          if (!visible) {
            setChosenTemplate(null);
            setChosenExToEdit(null);
            setLessonIdOverride(null);
          }
        }}
        type={chosenTemplate?.type || (chosenExToEdit?.type as TTemplate["type"])}
        chosenExToEdit={chosenExToEdit || undefined}
        lastSortIndex={lastSortIndex}
        onSuccess={handleCreated}
        onBack={() => {
          setEditorOpen(false);
          setTemplateOpen(true);
        }}
      />
    </>
  );
};
