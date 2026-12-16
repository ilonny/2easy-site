import { fetchGet, fetchPostJson } from "@/api";
import { useCallback, useMemo, useRef, useState } from "react";
import { getImageUrl } from "../helpers";
import { parseRouteIdNumber } from "@/utils/parseRouteId";
import {
  catalogFetchParams,
  useCatalogWorkspace,
} from "@/app/school/lib/catalogWorkspace";

const mapImageExData = (data: string) => {
  const parsedData = data ? JSON.parse(data) : {};
  const source = parsedData?.attachments || parsedData?.images;
  if (Array.isArray(source)) {
    parsedData.images = source.map((a: { path?: string; dataURL?: string }) => {
      const path = a?.path || a?.dataURL;
      return {
        ...a,
        path: a?.path || path,
        dataURL: path ? getImageUrl(path) : a?.dataURL,
      };
    });
  }
  return parsedData;
};

const mapTextDefaultExData = (data: string) => {
  const parsedData = data ? JSON.parse(data) : {};

  if (parsedData?.bgAttachments) {
    parsedData.images = parsedData.bgAttachments?.map((a) => {
      return {
        ...a,
        dataURL: getImageUrl(a.path),
      };
    });
  }
  if (parsedData?.editorAttachments) {
    parsedData.editorImages = parsedData.editorAttachments?.map((a) => {
      return {
        ...a,
        dataURL: getImageUrl(a.path),
      };
    });
  }
  return parsedData;
};

const mapText2ColExData = (data: string) => {
  const parsedData = data ? JSON.parse(data) : {};

  if (parsedData?.bgAttachments) {
    parsedData.images = parsedData.bgAttachments?.map((a) => {
      return {
        ...a,
        dataURL: getImageUrl(a.path),
      };
    });
  }
  if (parsedData?.editorAttachments) {
    parsedData.editorImages = parsedData.editorAttachments?.map((a) => {
      return {
        ...a,
        dataURL: getImageUrl(a.path),
      };
    });
  }

  if (parsedData?.secondEditorAttachments) {
    parsedData.secondEditorImages = parsedData.secondEditorAttachments?.map(
      (a) => {
        return {
          ...a,
          dataURL: getImageUrl(a.path),
        };
      },
    );
  }
  return parsedData;
};

const mapTextStickerExData = (data: string) => {
  const parsedData = data ? JSON.parse(data) : {};

  if (parsedData?.bgAttachments) {
    parsedData.images = parsedData.bgAttachments?.map((a) => {
      return {
        ...a,
        dataURL: getImageUrl(a.path),
      };
    });
  }

  return parsedData;
};

const mapAudioExData = (data: string) => {
  const parsedData = data ? JSON.parse(data) : {};

  if (parsedData?.bgAttachments) {
    parsedData.images = parsedData.bgAttachments?.map((a) => {
      return {
        ...a,
        dataURL: getImageUrl(a.path),
      };
    });
  }
  if (parsedData?.editorAttachments) {
    parsedData.editorImages = parsedData.editorAttachments?.map((a) => {
      return {
        ...a,
        dataURL: getImageUrl(a.path),
      };
    });
  }
  return parsedData;
};

const mapNoteExData = (data: string) => {
  const parsedData = data ? JSON.parse(data) : {};

  return parsedData;
};

const mapFillGapsSelectEx = (data: string) => {
  const parsedData = data ? JSON.parse(data) : {};

  if (parsedData?.bgAttachments) {
    parsedData.images = parsedData.bgAttachments?.map((a) => {
      return {
        ...a,
        dataURL: getImageUrl(a.path),
      };
    });
  }

  return parsedData;
};

const mapFillGapsNewExData = (data: string) => {
  const parsedData = data ? JSON.parse(data) : {};

  if (Array.isArray(parsedData?.images)) {
    parsedData.images = parsedData.images.map((img) => {
      const path = img?.path || img?.dataURL;
      return {
        ...img,
        path: img?.path || path,
        dataURL: path ? getImageUrl(path) : img?.dataURL,
      };
    });
  }

  return parsedData;
};

const getDataMapper = (type: string) => {
  switch (type) {
    case "image":
      return mapImageExData;
    case "text-default":
      return mapTextDefaultExData;
    case "text-2-col":
      return mapText2ColExData;
    case "text-sticker":
      return mapTextStickerExData;
    case "text-checklist":
      return mapTextDefaultExData;
    case "video":
      return mapTextDefaultExData;
    case "audio":
      return mapAudioExData;
    case "note":
      return mapNoteExData;
    case "fill-gaps-select":
      return mapFillGapsSelectEx;
    case "fill-gaps-input":
      return mapFillGapsSelectEx;
    case "fill-gaps-drag":
      return mapFillGapsSelectEx;
    case "match-word-word":
      return mapFillGapsSelectEx;
    case "match-word-column":
      return mapFillGapsSelectEx;
    case "match-word-image":
      return mapImageExData;
    case "int":
      return mapTextDefaultExData;
    case "FILL_GAPS_NEW":
      return mapFillGapsNewExData;
    case "UNSCRAMBLE_WORDS":
      return mapFillGapsNewExData;
    case "TRUE_FALSE":
      return mapFillGapsNewExData;
    case "TABLES":
      return mapFillGapsNewExData;
    case "free-input-form":
    case "voice-record":
    case "test":
      return mapImageExData;
    default:
      return mapImageExData;
  }
};

export const useExList = (
  lesson_id?: number | string,
  isPresentationMode?: boolean,
) => {
  const [exListIsLoading, setExListIsLoading] = useState(false);
  const [exList, setExList] = useState([]);
  const catalogWorkspace = useCatalogWorkspace();
  const workspaceFetch = useMemo(
    () => catalogFetchParams(catalogWorkspace),
    [
      catalogWorkspace.workspaceScope,
      catalogWorkspace.schoolId,
      catalogWorkspace.teacherUserId,
    ],
  );

  const inFlightRef = useRef<Promise<any> | null>(null);
  const inFlightKeyRef = useRef<string>("");

  const getExList = useCallback(
    async (_lesson_id?: number | string, hash?: string) => {
      const effectiveLessonId = parseRouteIdNumber(_lesson_id ?? lesson_id);
      if (!effectiveLessonId) return;

      const key = `${effectiveLessonId}:${hash || ""}:${isPresentationMode ? 1 : 0}`;
      if (inFlightRef.current && inFlightKeyRef.current === key) {
        return inFlightRef.current;
      }

      inFlightKeyRef.current = key;
      setExListIsLoading(true);

      const p = (async () => {
        try {
          const params = new URLSearchParams();
          params.set("lesson_id", String(effectiveLessonId));
          if (hash) params.set("hash", String(hash));
          const listRes = await fetchGet({
            path: `/ex/list?${params.toString()}`,
            isSecure: true,
            ...workspaceFetch,
          });
          const list = await listRes?.json();
          if (!list?.map) return;
          let mappedList = list
            ?.map((l) => {
              const dataMapper = getDataMapper(l.type);
              return {
                ...l,
                data: dataMapper(l.data),
                sortIndex: l.sortIndex,
              };
            })
            ?.sort((a, b) => {
              if (a.sortIndex < b.sortIndex) return -1;
              if (a.sortIndex > b.sortIndex) return 1;
              return 0;
            });
          if (isPresentationMode) {
            mappedList = mappedList.filter(
              (l) =>
                l.is_visible === null ||
                l.is_visible === "1" ||
                l.is_visible === 1,
            );
          }
          setExList(mappedList || []);
        } finally {
          if (inFlightRef.current === p) {
            inFlightRef.current = null;
            inFlightKeyRef.current = "";
          }
          setExListIsLoading(false);
        }
      })();

      inFlightRef.current = p;
      return p;
    },
    [isPresentationMode, lesson_id, workspaceFetch],
  );

  const changeSortIndex = useCallback(
    async (exId: number, newSortIndex: number) => {
      await fetchPostJson({
        path: "/ex/change-sort-index",
        isSecure: true,
        data: {
          id: exId,
          sortIndex: newSortIndex,
        },
        ...workspaceFetch,
      });
    },
    [workspaceFetch],
  );

  const deleteEx = useCallback(async (exId: number) => {
    await fetchPostJson({
      path: "/ex/delete",
      isSecure: true,
      data: {
        id: exId,
      },
      ...workspaceFetch,
    });
  }, [workspaceFetch]);

  return {
    exListIsLoading,
    exList,
    getExList,
    changeSortIndex,
    deleteEx,
    setExList,
  };
};
