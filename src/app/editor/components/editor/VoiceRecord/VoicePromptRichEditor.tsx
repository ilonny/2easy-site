"use client";

import { FC, useEffect, useState } from "react";
import { EditorState, convertToRaw, ContentState } from "draft-js";
import draftToHtml from "draftjs-to-html";
import dynamic from "next/dynamic";
import "react-draft-wysiwyg/dist/react-draft-wysiwyg.css";
import richTextStyles from "../richTextEditor.module.css";

let htmlToDraft: ((html: string) => {
  contentBlocks: any;
  entityMap: any;
}) | null = null;
if (typeof window === "object") {
  htmlToDraft = require("html-to-draftjs").default;
}

const Editor = dynamic(
  () => import("react-draft-wysiwyg").then(({ Editor }) => Editor),
  { ssr: false },
);

const TOOLBAR = {
  options: ["inline", "blockType", "fontSize", "list", "textAlign", "colorPicker", "remove"],
  fontSize: {
    options: [8, 9, 10, 11, 12, 14, 16, 18, 24, 30, 36, 48, 60, 72, 96],
  },
  colorPicker: {
    colors: [
      "#EEEBFF",
      "#CCBCFF",
      "#191919",
      "#3F28C6",
      "#FFE5F7",
      "#FF7ECC",
      "#FFD2C8",
      "#8EE8FF",
      "#E4FF38",
      "#FFFFBA",
      "#F2F226",
      "rgb(97,189,109)",
      "rgb(26,188,156)",
      "rgb(84,172,210)",
      "rgb(44,130,201)",
      "rgb(147,101,184)",
      "rgb(71,85,119)",
      "rgb(204,204,204)",
      "rgb(65,168,95)",
      "rgb(0,168,133)",
      "rgb(61,142,185)",
      "rgb(41,105,176)",
      "rgb(85,57,130)",
      "rgb(40,50,78)",
      "rgb(0,0,0)",
      "rgb(247,218,100)",
      "rgb(251,160,38)",
      "rgb(235,107,86)",
      "rgb(226,80,65)",
      "rgb(163,143,132)",
      "rgb(239,239,239)",
      "rgb(255,255,255)",
      "rgb(250,197,28)",
      "rgb(243,121,52)",
      "rgb(209,72,65)",
      "rgb(184,49,47)",
      "rgb(124,112,107)",
      "rgb(209,213,216)",
    ],
  },
};

const stateFromHtml = (html: string) => {
  if (!html || !htmlToDraft) return EditorState.createEmpty();
  try {
    const blocks = htmlToDraft(html);
    if (!blocks?.contentBlocks) return EditorState.createEmpty();
    return EditorState.createWithContent(
      ContentState.createFromBlockArray(blocks.contentBlocks, blocks.entityMap),
    );
  } catch {
    return EditorState.createEmpty();
  }
};

type TProps = {
  /** Remount when prompt id changes. */
  promptId: string;
  html: string;
  onChangeHtml: (html: string) => void;
};

export const VoicePromptRichEditor: FC<TProps> = ({
  promptId,
  html,
  onChangeHtml,
}) => {
  const [ready, setReady] = useState(false);
  const [editorState, setEditorState] = useState(() =>
    EditorState.createEmpty(),
  );

  useEffect(() => {
    const t = setTimeout(() => {
      setEditorState(stateFromHtml(html));
      setReady(true);
    }, 50);
    return () => clearTimeout(t);
    // Only hydrate when the prompt row mounts / id changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [promptId]);

  useEffect(() => {
    if (!ready) return;
    const next = draftToHtml(convertToRaw(editorState.getCurrentContent()));
    onChangeHtml(next);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorState, ready]);

  if (!ready) {
    return (
      <div
        className={richTextStyles.shell}
        style={{ minHeight: 120, background: "#fff" }}
      />
    );
  }

  return (
    <div className={richTextStyles.shell}>
      <Editor
        editorState={editorState}
        stripPastedStyles
        toolbar={TOOLBAR}
        toolbarClassName={richTextStyles.toolbar}
        wrapperClassName={richTextStyles.wrapper}
        editorClassName={`${richTextStyles.body} editorClassName`}
        onEditorStateChange={setEditorState}
      />
    </div>
  );
};
