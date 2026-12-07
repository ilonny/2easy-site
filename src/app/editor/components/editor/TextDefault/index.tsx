"use client";
import { ImageUpload } from "@/components/ImageUpload";
import { useExData } from "../hooks/useExData";
import { CreateExWithAiButton } from "../CreateExWithAiButton";
import { TitleExInput } from "../TitleExInput";
import { TTextDefaultData } from "./types";
import { FC, useEffect, useState } from "react";
import GalleryIcon from "@/assets/icons/gallery.svg";
import Image from "next/image";
import { Button } from "@nextui-org/react";
import { useUploadTextDefaultEx } from "../hooks/useUploadTextDefaultEx";
import { TextDefaultExView } from "../../view/TextDefaultExView";
import { EditorState, convertToRaw, ContentState } from "draft-js";
import "react-draft-wysiwyg/dist/react-draft-wysiwyg.css";
import dynamic from "next/dynamic";
import draftToHtml from "draftjs-to-html";
import { T } from "@/i18n/T";
import richTextStyles from "../richTextEditor.module.css";

let htmlToDraft = null;
if (typeof window === "object") {
  htmlToDraft = require("html-to-draftjs").default;
}

const Editor = dynamic(
  () =>
    import("react-draft-wysiwyg").then(({ Editor }) => {
      return Editor;
    }),
  {
    ssr: false,
  }
);

// const htmlToDraft = dynamic(() => import("html-to-draftjs"), { ssr: false });

const defaultValuesStub: TTextDefaultData = {
  title: "Let's read!",
  titleColor: "#3F28C6",
  subtitle: "Read the article",
  description: "Answer the questions below",
  images: [],
  editorImages: [],
  viewType: "carousel",
  content: "",
};

type TProps = {
  onSuccess: (id?: number) => void;
  defaultValues?: any;
  lastSortIndex: number;
  currentSortIndexToShift?: number;
};

export const TextDefaultEx: FC<TProps> = ({
  onSuccess,
  defaultValues,
  lastSortIndex,
  currentSortIndexToShift,
}) => {
  const { isLoading, saveTextDefaultEx, success, createdId } =
    useUploadTextDefaultEx(lastSortIndex, currentSortIndexToShift);
  const { data, changeData, resetData } = useExData<TTextDefaultData>(
    defaultValues || defaultValuesStub
  );
  const [images, setImages] = useState<TTextDefaultData["images"]>(
    defaultValues?.images || []
  );

  const [editorImages, setEditorImages] = useState<TTextDefaultData["images"]>(
    defaultValues?.editorImages || []
  );

  const [editorState, setEditorState] = useState(EditorState.createEmpty());

  useEffect(() => {
    !data?.id &&
      resetData({
        title: "Let's read!",
        titleColor: "#3F28C6",
        subtitle: "Read the article",
        description: "Answer the questions below",
        images: [],
        editorImages: [],
        viewType: "carousel",
        content: "",
      });
  }, [resetData]);

  useEffect(() => {
    changeData("images", images);
    changeData("editorImages", editorImages);
  }, [images, changeData, editorImages]);

  useEffect(() => {
    if (success) {
      onSuccess?.(createdId || undefined);
      resetData(defaultValuesStub);
    }
  }, [createdId, onSuccess, success, resetData]);

  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setTimeout(() => {
      setIsLoaded(true);
      setEditorState(
        data.content
          ? EditorState.createWithContent(
              ContentState.createFromBlockArray(htmlToDraft(data?.content))
            )
          : EditorState.createEmpty()
      );
    }, 300);
  }, []);

  useEffect(() => {
    const htmlContent = draftToHtml(
      convertToRaw(editorState.getCurrentContent())
    );
    changeData("content", htmlContent);
  }, [editorState, changeData]);

  if (!isLoaded) {
    return null;
  }
  return (
    <div>
      <div className="flex flex-col md:flex-row flex-wrap gap-4 md:gap-0">
        <div className="w-full md:w-1/2 md:pr-2 min-w-0">
          <TitleExInput
            label={<T k="editor.taskTitle" defaultText="Заголовок задания" />}
            value={data.title}
            setValue={(val) => changeData("title", val)}
            onColorChange={(color: string) => changeData("titleColor", color)}
            selectedColor={data.titleColor}
          />
          <div className="h-4" />
          <TitleExInput
            label={<T k="editor.taskSubtitle" defaultText="Подзаголовок задания" />}
            value={data.subtitle}
            setValue={(val) => changeData("subtitle", val)}
          />
          <div className="h-4" />
          <TitleExInput
            isTextarea
            label={<T k="editor.description" defaultText="Описание" />}
            value={data.description}
            setValue={(val) => changeData("description", val)}
          />
        </div>
        <div className="w-full md:w-1/2 md:pl-2 min-w-0">
          <p className="font-light mb-2">
            <T k="editor.imageForTask" defaultText="Изображение для задания" />
          </p>
          <ImageUpload
            images={images}
            setImages={setImages}
            customPlaceHolder={
              <div
                style={{
                  width: "100%",
                  background: "#fff",
                  height: 200,
                  borderRadius: 10,
                }}
                className="flex items-center justify-center flex-col gap-4"
              >
                <Image src={GalleryIcon} alt="GalleryIcon" />
                <p
                  className="text-small text-center max-w-[250px]"
                  style={{ color: "#B7B7B7" }}
                >
                  <T
                    k="editor.dragImagesHere"
                    defaultText="Нажмите на этот блок или перетащите сюда изображения"
                  />
                </p>
              </div>
            }
          />
          <CreateExWithAiButton
            type="text-default"
            currentData={data as any}
            onApply={(generated) => {
              const nextContent = String(generated.content || "");
              resetData({
                ...generated,
                id: (data as any)?.id,
                sortIndex: (data as any)?.sortIndex,
              } as any);
              setImages(Array.isArray(generated.images) ? generated.images : images);
              setEditorImages(
                Array.isArray(generated.editorImages)
                  ? generated.editorImages
                  : editorImages
              );
              setEditorState(
                nextContent
                  ? EditorState.createWithContent(
                      ContentState.createFromBlockArray(htmlToDraft(nextContent))
                    )
                  : EditorState.createEmpty()
              );
            }}
          />
          <div className="h-4" />
        </div>
      </div>
      <div className="h-5" />
      <div className={richTextStyles.shell}>
        <Editor
          editorState={editorState}
          stripPastedStyles={true}
          toolbar={{
            options: [
              "inline",
              "blockType",
              "fontSize",
              // "fontFamily",
              "list",
              "textAlign",
              "colorPicker",
              // "link",
              "remove",
            ],
            fontSize: {
              options: [
                8, 9, 10, 11, 12, 14, 16, 18, 24, 30, 36, 48, 60, 72, 96,
              ],
              className: undefined,
              component: undefined,
              dropdownClassName: undefined,
            },
            colorPicker: {
              // icon: color,
              className: undefined,
              component: undefined,
              popupClassName: undefined,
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
          }}
          toolbarClassName={richTextStyles.toolbar}
          wrapperClassName={richTextStyles.wrapper}
          editorClassName={`${richTextStyles.body} editorClassName`}
          onEditorStateChange={setEditorState}
        />
      </div>
      <div className="h-8" />
      <div className="flex justify-center">
        <ImageUpload
          images={editorImages}
          setImages={setEditorImages}
          isButton
          onlyPlaceholder
        />
      </div>
      <div className="h-10" />
      <div>
        <p className="font-light mb-2">
          <T k="editor.preview" defaultText="Превью" />
        </p>
        <div
          style={{
            border: "1px solid #3F28C6",
            borderRadius: 4,
            background: "#fff",
          }}
        >
          <TextDefaultExView data={data} isPreview />
        </div>
        <div className="h-5" />
        <div className="flex justify-center">
          <Button
            color="primary"
            className="w-full max-w-[310px] min-w-0 lg:min-w-[310px]"
            size="lg"
            onClick={() => saveTextDefaultEx(data)}
            isLoading={isLoading}
          >
            <T k="common.save" defaultText="Сохранить" />
          </Button>
        </div>
      </div>
      <div className="h-10" />
    </div>
  );
};
