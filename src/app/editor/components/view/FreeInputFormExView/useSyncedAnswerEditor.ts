import { useCallback, useEffect, useRef, useState } from "react";
import { EditorState } from "draft-js";
import {
  editorStateFromAnswer,
  htmlFromEditorState,
  normalizeAnswerValue,
} from "./draftAnswer";

type TParams = {
  value?: string;
  onChange: (html: string) => void;
  readOnly?: boolean;
};

/**
 * Keeps draft-js state in sync with a remote string value without
 * stealing focus / wiping in-progress edits.
 */
export const useSyncedAnswerEditor = ({
  value,
  onChange,
  readOnly = false,
}: TParams) => {
  const [editorState, setEditorState] = useState(() =>
    editorStateFromAnswer(value)
  );

  const focusedRef = useRef(false);
  const lastEmittedRef = useRef(normalizeAnswerValue(value));
  const valueAtFocusRef = useRef(normalizeAnswerValue(value));
  const pendingRemoteRef = useRef<string | null>(null);
  const isInternalChangeRef = useRef(false);
  const editorStateRef = useRef(editorState);
  editorStateRef.current = editorState;

  const applyExternalValue = useCallback((next: string) => {
    lastEmittedRef.current = next;
    pendingRemoteRef.current = null;
    isInternalChangeRef.current = true;
    setEditorState(editorStateFromAnswer(next));
  }, []);

  /** True only while this editor still owns document focus. */
  const isActivelyFocused = useCallback(() => {
    if (!focusedRef.current) return false;
    if (typeof document === "undefined") return focusedRef.current;
    const active = document.activeElement as HTMLElement | null;
    if (!active) return false;
    // Draft leaves focusedRef true if blur is skipped (e.g. board modal open).
    return !!active.closest?.(
      ".public-DraftEditor-content, .rdw-editor-main, [contenteditable=\"true\"]"
    );
  }, []);

  useEffect(() => {
    const next = normalizeAnswerValue(value);
    const displayed = htmlFromEditorState(editorStateRef.current);
    const alreadyShowing = displayed === next;

    if (isActivelyFocused()) {
      pendingRemoteRef.current = next;
      return;
    }

    // Stale focus flag: clear and fall through to apply.
    if (focusedRef.current) {
      focusedRef.current = false;
    }

    if (next === lastEmittedRef.current && alreadyShowing) return;
    applyExternalValue(next);
  }, [value, applyExternalValue, isActivelyFocused]);

  const onEditorStateChange = useCallback(
    (nextState: EditorState) => {
      setEditorState(nextState);
      if (isInternalChangeRef.current) {
        isInternalChangeRef.current = false;
        return;
      }
      if (readOnly) return;

      const html = htmlFromEditorState(nextState);
      if (html === lastEmittedRef.current) return;
      lastEmittedRef.current = html;
      onChange(html);
    },
    [onChange, readOnly]
  );

  const onFocus = useCallback(() => {
    focusedRef.current = true;
    valueAtFocusRef.current = lastEmittedRef.current;
    // Keep pendingRemoteRef — clearing it dropped board→lesson updates when
    // the lesson editor refocused after the board modal closed.
  }, []);

  const onBlur = useCallback(() => {
    focusedRef.current = false;
    const pending = pendingRemoteRef.current;
    pendingRemoteRef.current = null;

    // Apply remote only if the user didn't edit while focused.
    if (
      pending != null &&
      pending !== lastEmittedRef.current &&
      lastEmittedRef.current === valueAtFocusRef.current
    ) {
      applyExternalValue(pending);
      return;
    }

    // If React value already moved and the draft DOM is stale, force sync.
    const next = normalizeAnswerValue(value);
    const displayed = htmlFromEditorState(editorStateRef.current);
    if (next !== displayed) {
      applyExternalValue(next);
    }
  }, [applyExternalValue, value]);

  return {
    editorState,
    onEditorStateChange,
    onFocus,
    onBlur,
  };
};
