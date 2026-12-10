"use client"

import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { ProductAiImageSuggestions } from "./product-ai-image-suggestions";
import { ProductLibraryImages } from "./product-library-images";
import { ProductPhotoUploader } from "./product-photo-uploader";
import type { ProductAssetOption, SuggestedProductImage } from "./product-form-support";
import type { ProductFormHandle } from "./product-form-types";

export interface ProductImagesFieldProps {
  form: ProductFormHandle;
  isSuggestingImages: boolean;
  isImportingSuggestedImages: boolean;
  suggestedImageQueries: string[];
  suggestedImages: SuggestedProductImage[];
  selectedSuggestedImageUrls: Set<string>;
  onSuggestImages: () => void | Promise<void>;
  onToggleSuggestedImage: (url: string) => void;
  onImportSelected: () => void | Promise<void>;
  isLoadingLibrary: boolean;
  associatedLibraryAssets: ProductAssetOption[];
  isDragging: boolean;
  setIsDragging: (v: boolean) => void;
  onUploadFiles: (files: File[]) => void | Promise<void>;
  photoInputId: string;
  imageUrlInput: string;
  setImageUrlInput: (v: string) => void;
  onAddPhotoFromUrl: () => void;
  uploadedPhotoPreviews: Record<string, string>;
  isUploading: boolean;
  onRemovePhoto: (image: string) => void;
  onSetPrimaryPhoto: (image: string) => void;
}

export function ProductImagesField(props: ProductImagesFieldProps) {
  const { form } = props;
  const currentPhotos = (form.watch("photos") as string[] | undefined) ?? [];
  const currentPrimaryPhoto = (form.watch("photo") as string | null | undefined) ?? null;
  return (
<FormField
  control={form.control}
  name="photos"
  render={() => (
    <FormItem>
      <FormLabel>Imágenes del producto</FormLabel>
      <FormControl>
                  <div className="flex flex-col gap-3">
                    <ProductAiImageSuggestions
                      isSuggestingImages={props.isSuggestingImages}
                      isImportingSuggestedImages={props.isImportingSuggestedImages}
                      suggestedImageQueries={props.suggestedImageQueries}
                      suggestedImages={props.suggestedImages}
                      selectedSuggestedImageUrls={props.selectedSuggestedImageUrls}
                      onSuggestImages={props.onSuggestImages}
                      onToggleSuggestedImage={props.onToggleSuggestedImage}
                      onImportSelected={props.onImportSelected}
                    />
                    <ProductLibraryImages
                      isLoadingLibrary={props.isLoadingLibrary}
                      associatedLibraryAssets={props.associatedLibraryAssets}
                      currentPhotos={currentPhotos}
                      currentPrimaryPhoto={currentPrimaryPhoto}
                      uploadedPhotoPreviews={props.uploadedPhotoPreviews}
                    />
                    <ProductPhotoUploader
                      isDragging={props.isDragging}
                      setIsDragging={props.setIsDragging}
                      onUploadFiles={props.onUploadFiles}
                      photoInputId={props.photoInputId}
                      imageUrlInput={props.imageUrlInput}
                      setImageUrlInput={props.setImageUrlInput}
                      onAddPhotoFromUrl={props.onAddPhotoFromUrl}
                      currentPrimaryPhoto={currentPrimaryPhoto}
                      currentPhotos={currentPhotos}
                      uploadedPhotoPreviews={props.uploadedPhotoPreviews}
                      isUploading={props.isUploading}
                      onRemovePhoto={props.onRemovePhoto}
                      onSetPrimaryPhoto={props.onSetPrimaryPhoto}
                    />
                  </div>
      </FormControl>
      <FormMessage />
    </FormItem>
  )}
/>
  )
}
