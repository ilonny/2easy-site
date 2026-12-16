"use client";

import { FC, useCallback, useEffect, useState } from "react";
import { Button } from "@nextui-org/react";
import Image from "next/image";
import Close from "@/assets/icons/close.svg";
import GalleryIcon from "@/assets/icons/gallery.svg";
import { ImageUpload } from "@/components/ImageUpload";
import { ImageListType } from "react-images-uploading";
import { uuidv4 } from "@/app/editor/helpers";
import { T } from "@/i18n/T";
import { useExData } from "../hooks/useExData";
import { TitleExInput } from "../TitleExInput";
import { useUploadVoiceRecordEx } from "../hooks/useUploadVoiceRecordEx";
import { VoiceRecordExView } from "../../view/VoiceRecordExView";
import { VoicePromptRichEditor } from "./VoicePromptRichEditor";
import {
  MAX_VOICE_PROMPTS,
  TVoiceRecordData,
} from "./types";

const makeDefault = (): TVoiceRecordData => ({
  title: "Let's practice!",
  titleColor: "#3F28C6",
  subtitle: "",
  description: "",
  images: [],
  prompts: [{ id: uuidv4(), text: "" }],
});

type TProps = {
  onSuccess: (id?: number) => void;
  defaultValues?: Partial<TVoiceRecordData>;
  lastSortIndex: number;
  currentSortIndexToShift?: number;
};

export const VoiceRecordEx: FC<TProps> = ({
  onSuccess,
  defaultValues,
  lastSortIndex,
  currentSortIndexToShift,
}) => {
  const { isLoading, saveVoiceRecordEx, success, createdId } =
    useUploadVoiceRecordEx(lastSortIndex, currentSortIndexToShift);
  const defaults: TVoiceRecordData = defaultValues?.id
    ? {
        title: String(defaultValues.title ?? "Let's practice!"),
        titleColor: String(defaultValues.titleColor ?? "#3F28C6"),
        subtitle: String(defaultValues.subtitle ?? ""),
        description: String(defaultValues.description ?? ""),
        id: defaultValues.id,
        sortIndex: defaultValues.sortIndex,
        images: Array.isArray(defaultValues.images)
          ? defaultValues.images
          : [],
        prompts:
          defaultValues.prompts?.length
            ? defaultValues.prompts
            : [{ id: uuidv4(), text: "" }],
      }
    : makeDefault();

  const { data, changeData, resetData } = useExData<TVoiceRecordData>(defaults);
  const [images, setImages] = useState<ImageListType>(
    (defaults.images as ImageListType) || [],
  );

  useEffect(() => {
    changeData("images", images || []);
  }, [changeData, images]);

  useEffect(() => {
    if (!data?.id && !defaultValues?.id) {
      resetData(makeDefault());
      setImages([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (success) {
      onSuccess?.(createdId || undefined);
      resetData(makeDefault());
      setImages([]);
    }
  }, [createdId, onSuccess, resetData, success]);

  const onDeletePrompt = useCallback(
    (index: number) => {
      if (data.prompts.length <= 1) return;
      changeData(
        "prompts",
        data.prompts.filter((_, i) => i !== index),
      );
    },
    [changeData, data.prompts],
  );

  const addPrompt = useCallback(() => {
    if (data.prompts.length >= MAX_VOICE_PROMPTS) return;
    changeData("prompts", [
      ...data.prompts,
      { id: uuidv4(), text: "" },
    ]);
  }, [changeData, data.prompts]);

  const onChangePromptHtml = useCallback(
    (index: number, text: string) => {
      const next = [...data.prompts];
      if (next[index]?.text === text) return;
      next[index] = { ...next[index], text };
      changeData("prompts", next);
    },
    [changeData, data.prompts],
  );

  return (
    <div>
      <div className="flex flex-wrap">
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
            label={
              <T k="editor.taskSubtitle" defaultText="Подзаголовок задания" />
            }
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
            images={images || []}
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
        </div>
      </div>

      <div className="h-6" />

      {data.prompts.map((prompt, index) => (
        <div className="mb-5 w-full" key={prompt.id}>
          <div className="flex justify-between items-center min-h-[40px]">
            <p className="font-light mb-2">
              <T
                k="editor.voicePrompt"
                defaultText="Вопрос {{n}}"
                values={{ n: index + 1 }}
              />
            </p>
            {data.prompts.length > 1 && (
              <Button
                isIconOnly
                variant="light"
                className="hover:!bg-transparent"
                onClick={() => onDeletePrompt(index)}
              >
                <Image src={Close} alt="" />
              </Button>
            )}
          </div>
          <VoicePromptRichEditor
            promptId={prompt.id}
            html={prompt.text}
            onChangeHtml={(html) => onChangePromptHtml(index, html)}
          />
        </div>
      ))}

      {data.prompts.length < MAX_VOICE_PROMPTS && (
        <div className="flex justify-center w-full mt-2">
          <Button
            variant="light"
            color="primary"
            size="lg"
            onClick={addPrompt}
            className="w-[300px]"
          >
            <T k="editor.addMore" defaultText="+ Добавить еще" />
          </Button>
        </div>
      )}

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
          <VoiceRecordExView data={data} isPreview />
        </div>
        <div className="h-5" />
        <div className="flex justify-center">
          <Button
            color="primary"
            className="w-full max-w-[310px] min-w-0 lg:min-w-[310px]"
            size="lg"
            onClick={() =>
              saveVoiceRecordEx({ ...data, images: images || [] })
            }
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
