import {
  TDictionarySource,
  TDictionarySourceInput,
} from "../types";

export const dictionarySourceIdentity = (input?: TDictionarySourceInput) => {
  const sourceKind =
    typeof input === "object" && input ? input.kind : "crm";
  const sourceStudentId =
    typeof input === "number"
      ? input
      : input?.kind === "crm"
        ? Number(input.studentId) || 0
        : 0;
  const sourceHash =
    typeof input === "object" && input?.kind === "marathon" ? input.hash : "";

  return { sourceKind, sourceStudentId, sourceHash };
};

export const resolveDictionarySource = (
  input?: TDictionarySourceInput,
): TDictionarySource | null => {
  if (typeof input === "number") {
    return input ? { kind: "crm", studentId: input } : null;
  }

  if (!input || typeof input !== "object") {
    return null;
  }

  if (input.kind === "crm") {
    return input.studentId ? { kind: "crm", studentId: input.studentId } : null;
  }

  if (input.kind === "marathon") {
    const hash = String(input.hash || "").trim();
    return hash ? { kind: "marathon", hash } : null;
  }

  return null;
};

export const dictionarySourceKey = (source: TDictionarySource | null) => {
  if (!source) {
    return "";
  }

  return source.kind === "crm"
    ? `crm:${source.studentId}`
    : `marathon:${source.hash}`;
};

export const isDictionarySourceReady = (source: TDictionarySource | null) =>
  !!source;

export const isMarathonDictionarySource = (
  source: TDictionarySource | null,
): source is Extract<TDictionarySource, { kind: "marathon" }> =>
  source?.kind === "marathon";

const marathonDictionaryBasePath = (hash: string) =>
  `/marathon/public/${encodeURIComponent(hash)}/dictionary`;

export const dictionaryListPath = (source: TDictionarySource) =>
  source.kind === "crm"
    ? `/dictionary/${source.studentId}`
    : marathonDictionaryBasePath(source.hash);

export const dictionaryCreatePath = dictionaryListPath;

export const dictionaryDeletePath = dictionaryListPath;

export const dictionaryLearnedPath = (source: TDictionarySource) =>
  source.kind === "crm"
    ? `/dictionary/${source.studentId}/learned`
    : `${marathonDictionaryBasePath(source.hash)}/learned`;

export const crmStudentIdFromSource = (source: TDictionarySource | null) =>
  source?.kind === "crm" ? source.studentId : 0;
