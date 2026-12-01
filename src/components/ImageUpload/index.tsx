import Image from "next/image";
import { FC, useMemo, useState } from "react";
import ReactImageUploading, { ImageListType } from "react-images-uploading";
import Bg from "@/assets/images/image_upload_placeholder.png";
import BgWeb from "@/assets/images/web_search_image_placeholder.png";
import Loupe from "@/assets/icons/loupe.svg";
import {
  Button,
  Modal,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  useDisclosure,
  Input,
  Spinner,
} from "@nextui-org/react";
import Close from "@/assets/icons/close.svg";
import GalleryIcon from "@/assets/icons/gallery.svg";
import { getImageNameFromPath } from "@/app/editor/components/editor/mappers";
import { fetchPostJson } from "@/api";
import { NESTED_OVERLAY_Z_CLASS } from "@/constants/uiLayers";
import { T } from "@/i18n/T";
import i18n from "@/i18n/config";
import { toast } from "react-toastify";

type TProps = {
  label?: string;
  isMultiple?: boolean;
  images: ImageListType;
  setImages: (images: ImageListType) => void;
  initialImages?: string[];
  customPlaceHolder?: JSX.Element;
  onlyPlaceholder?: boolean;
  maxNumber?: number;
  isButton?: boolean;
  title?: string;
  acceptType?: string[];
  fullWidth?: boolean;
  whiteBg?: boolean;
  withInternetSearch?: boolean; // Новый проп
};

export const ImageUpload: FC<TProps> = ({
  label,
  isMultiple = false,
  images,
  setImages,
  customPlaceHolder,
  onlyPlaceholder,
  maxNumber = 12,
  isButton,
  title,
  acceptType = ["jpg", "png", "jpeg", "gif", "webp", "svg", "heic", "heif"],
  fullWidth,
  whiteBg,
  withInternetSearch = true,
}) => {
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<string[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedUrls, setSelectedUrls] = useState<string[]>([]);

  const onChange = (
    imageList: ImageListType,
    addUpdateIndex: number[] | undefined,
  ) => {
    setImages(imageList);
  };

  const handleInternetSearch = async () => {
    if (!searchQuery) return;
    setIsSearching(true);
    try {
      // Использование вашей функции fetchPostJson
      const response = await fetchPostJson({
        path: "/search-images/search",
        isSecure: true,
        data: {
          query: searchQuery,
        },
      });
      const data = await response.json();
      // Предполагаем, что ответ это string[]
      setSearchResults(data.images || []);
    } catch (e) {
      console.error("Search failed", e);
    } finally {
      setIsSearching(false);
    }
  };

  const toggleSelectImage = (url: string) => {
    if (isMultiple) {
      setSelectedUrls((prev) =>
        prev.includes(url) ? prev.filter((u) => u !== url) : [...prev, url],
      );
    } else {
      setSelectedUrls([url]);
    }
  };

  const onConfirmSelection = () => {
    const newImages: ImageListType = selectedUrls.map((url) => ({
      dataURL: url,
    }));

    if (isMultiple) {
      const room = Math.max(0, maxNumber - images.length);
      const accepted = newImages.slice(0, room);
      if (accepted.length < newImages.length) {
        toast.error(i18n.t("editor.tooManyImages", { max: maxNumber }));
      }
      if (!accepted.length) {
        onOpenChange();
        setSelectedUrls([]);
        setSearchResults([]);
        setSearchQuery("");
        return;
      }
      setImages([...images, ...accepted] as never[]);
    } else {
      setImages(newImages as never[]);
    }
    onOpenChange(); // Закрыть модалку
    setSelectedUrls([]);
    setSearchResults([]);
    setSearchQuery("");
  };

  const showPlaceholder = useMemo(() => {
    if (isMultiple || onlyPlaceholder) return true;
    if (!isMultiple && images.length) return false;
    return true;
  }, [isMultiple, images, onlyPlaceholder]);

  const firstImage = images?.[0];

  return (
    <div className="App" style={{ width: fullWidth ? "100%" : "initial" }}>
      <ReactImageUploading
        multiple={isMultiple}
        value={images}
        onChange={onChange}
        maxNumber={maxNumber}
        acceptType={acceptType}
        // Safari often gives an empty MIME type for Photos / iCloud files.
        // Extension check below still rejects non-images.
        allowNonImageType
        onError={(errors) => {
          if (errors?.maxNumber) {
            toast.error(
              i18n.t("editor.tooManyImages", { max: maxNumber }),
            );
            return;
          }
          if (errors?.acceptType) {
            toast.error(i18n.t("editor.unsupportedImageType"));
          }
        }}
        inputProps={{
          // display:none file inputs do not open from a click in Safari.
          style: {
            position: "fixed",
            top: 0,
            left: 0,
            width: 1,
            height: 1,
            opacity: 0,
          },
        }}
      >
        {({
          imageList,
          onImageUpload,
          onImageRemove,
          isDragging,
          dragProps,
        }) => (
          <div
            className="upload__image-wrapper relative"
            style={{ width: fullWidth ? "100%" : "initial" }}
          >
            {!!label && <p className="mb-3">{label}</p>}

            {showPlaceholder && (
              <div className="w-full flex flex-col sm:flex-row flex-wrap gap-3 sm:gap-4 min-w-0">
                {withInternetSearch && !isButton && (
                  <>
                    {/* <Image
                      src={BgWeb}
                      alt="placeholder"
                      width={170}
                      height={170}
                      style={{ cursor: "pointer" }}
                      onClick={onOpen}
                    /> */}
                    <div
                      style={{
                        background: "#fff",
                        borderRadius: 10,
                        cursor: "pointer",
                        minHeight: 160,
                      }}
                      className="flex items-center justify-center flex-col gap-3 sm:gap-4 w-full sm:flex-1 sm:min-w-0 px-4 py-5 border border-default-200 shadow-sm"
                      onClick={onOpen}
                    >
                      <Image
                        src={Loupe}
                        alt="GalleryIcon"
                        className="w-12 h-12 sm:w-[60px] sm:h-[60px] shrink-0"
                      />
                      <p
                        className="text-sm text-center text-[#B7B7B7] leading-snug max-w-[280px]"
                      >
                        <T
                          k="editor.findImageOnInternet"
                          defaultText={"Найти изображение\nв интернете"}
                        />
                      </p>
                    </div>
                  </>
                )}
                <div className="w-full sm:flex-1 sm:min-w-0 min-w-0">
                  <div
                    role="button"
                    tabIndex={0}
                    className="w-full min-w-0 block"
                    style={isDragging ? { color: "red" } : undefined}
                    onClick={onImageUpload}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onImageUpload();
                      }
                    }}
                    {...dragProps}
                  >
                    {customPlaceHolder ? (
                      customPlaceHolder
                    ) : isButton ? (
                      <Button
                        onClick={onImageUpload}
                        {...dragProps}
                        variant="light"
                        className={`${!fullWidth && "w-[375px]"} bg-white`}
                        size="lg"
                        color="primary"
                      >
                        <div className="flex justify-between items-center w-[100%]">
                          <div />
                          <p className="truncate px-2">
                            {firstImage
                              ? firstImage.file?.name ||
                                getImageNameFromPath(firstImage?.path)
                              : title ? (
                                  title
                                ) : (
                                  <T k="editor.addImage" defaultText="Добавить картинку" />
                                )}
                          </p>
                          <div
                            className="shrink-0"
                            onClick={(e) => {
                              e.stopPropagation();
                              onImageRemove(0);
                            }}
                          >
                            {!!firstImage && (
                              <Image priority={false} src={Close} alt="close" />
                            )}
                          </div>
                        </div>
                      </Button>
                    ) : (
                      <div
                        style={{
                          width: "100%",
                          background: "#fff",
                          minHeight: 160,
                          borderRadius: 10,
                        }}
                        className="flex items-center justify-center flex-col gap-3 sm:gap-4 px-4 py-5 border border-default-200 shadow-sm"
                      >
                        <Image
                          src={GalleryIcon}
                          alt="GalleryIcon"
                          className="w-12 h-12 sm:w-[60px] sm:h-[60px] shrink-0"
                        />
                        <p className="text-sm text-center text-[#B7B7B7] leading-snug max-w-[280px]">
                          <T
                            k="editor.clickOrDragImages"
                            defaultText="Нажмите на этот блок или перетащите сюда изображения"
                          />
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {!onlyPlaceholder && (
              <div className="flex gap-4 mt-4 flex-wrap">
                {imageList.map((image, index) => (
                  <div key={index} className="image-item relative">
                    <img
                      src={image.dataURL}
                      alt=""
                      className="object-cover rounded-lg"
                      width={170}
                      height={170}
                    />
                    <div className="image-item__btn-wrapper top-1 right-1 absolute">
                      <Button
                        isIconOnly
                        size="sm"
                        onClick={() => onImageRemove(index)}
                        variant="flat"
                        color="danger"
                        className="rounded-full min-w-unit-6 w-6 h-6"
                      >
                        <Image
                          priority={false}
                          src={Close}
                          alt="close"
                          width={12}
                          height={12}
                        />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </ReactImageUploading>

      {/* Opens on top of the lesson edit modal and the exercise editor
          (both site-overlay-layer / z-70). Default NextUI z-50 plus
          placement "auto" docks this dialog at the bottom, under the parent. */}
      <Modal
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        size="3xl"
        placement="center"
        scrollBehavior="inside"
        shouldBlockScroll={false}
        classNames={{
          base: "!my-4 max-h-[min(85dvh,calc(100dvh-2rem))] sm:!my-6",
          header: "shrink-0",
          body: "min-h-0 overflow-y-auto",
          footer: "shrink-0",
          backdrop: NESTED_OVERLAY_Z_CLASS,
          wrapper: `${NESTED_OVERLAY_Z_CLASS} !items-center`,
        }}
      >
        <ModalContent>
          {(onClose) => (
            <>
              <ModalHeader className="flex flex-col gap-1">
                <T k="editor.searchPhotos" />
              </ModalHeader>
              <ModalBody>
                <div className="flex gap-2">
                  <Input
                    placeholder={i18n.t("editor.searchPlaceholder")}
                    value={searchQuery}
                    onKeyDown={(e) =>
                      e.key === "Enter" && handleInternetSearch()
                    }
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <Button
                    color="primary"
                    onClick={handleInternetSearch}
                    isLoading={isSearching}
                  >
                    <T k="editor.find" />
                  </Button>
                </div>

                <div className="grid grid-cols-3 gap-4 mt-4">
                  {isSearching ? (
                    <div className="col-span-3 flex justify-center py-10">
                      <Spinner />
                    </div>
                  ) : (
                    searchResults.map((url, idx) => (
                      <div
                        key={idx}
                        className={`relative cursor-pointer rounded-lg overflow-hidden border-4 transition-all ${
                          selectedUrls.includes(url)
                            ? "border-primary"
                            : "border-transparent"
                        }`}
                        onClick={() => toggleSelectImage(url)}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt="search result"
                          className="w-full h-[150px] object-contain"
                        />
                        {selectedUrls.includes(url) && (
                          <div className="absolute inset-0 bg-primary/20 flex items-center justify-center">
                            <div className="bg-primary text-white rounded-full p-1 w-[32px] h-[32px] flex items-center justify-center">
                              ✓
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </ModalBody>
              <ModalFooter>
                <Button variant="light" onPress={onClose}>
                  <T k="common.cancel" defaultText="Отмена" />
                </Button>
                <Button
                  color="primary"
                  isDisabled={selectedUrls.length === 0}
                  onPress={onConfirmSelection}
                >
                  <T k="common.add" defaultText="Добавить" /> ({selectedUrls.length})
                </Button>
              </ModalFooter>
            </>
          )}
        </ModalContent>
      </Modal>
    </div>
  );
};
