"use client";

import Image from "next/image";
import { Input } from "@/components/ui/input";
import { FormLabel } from "@/components/ui/form";
import { ImagePlus, Loader2, Link2, Star } from "lucide-react";
import {
  handleRenderedImageError,
  resolveRenderedImageSrc,
} from "./product-form-support";

export interface ProductPhotoUploaderProps {
  isDragging: boolean;
  setIsDragging: (v: boolean) => void;
  onUploadFiles: (files: File[]) => void | Promise<void>;
  photoInputId: string;
  imageUrlInput: string;
  setImageUrlInput: (v: string) => void;
  onAddPhotoFromUrl: () => void;
  currentPrimaryPhoto: string | null;
  currentPhotos: string[];
  uploadedPhotoPreviews: Record<string, string>;
  isUploading: boolean;
  onRemovePhoto: (image: string) => void;
  onSetPrimaryPhoto: (image: string) => void;
}

export function ProductPhotoUploader({
  isDragging,
  setIsDragging,
  onUploadFiles,
  photoInputId,
  imageUrlInput,
  setImageUrlInput,
  onAddPhotoFromUrl,
  currentPrimaryPhoto,
  currentPhotos,
  uploadedPhotoPreviews,
  isUploading,
  onRemovePhoto,
  onSetPrimaryPhoto,
}: ProductPhotoUploaderProps) {
  return (
    <div className="flex flex-col gap-3">
  <div
                        className={`w-full rounded-xl border-2 border-dashed p-4 transition-colors ${isDragging ? "border-primary bg-primary/5" : "border-muted-foreground/30 bg-muted/30"}`}
                        onDragOver={(event) => {
                            event.preventDefault()
                            setIsDragging(true)
                        }}
                        onDragLeave={(event) => {
                            event.preventDefault()
                            setIsDragging(false)
                        }}
                        onDrop={async (event) => {
                            event.preventDefault()
                            setIsDragging(false)
                            const files = Array.from(event.dataTransfer.files ?? [])
                            if (files.length > 0) {
                                await onUploadFiles(files)
                            }
                        }}
                    >
    <div className="flex flex-col items-center justify-center gap-2 text-center">
      <ImagePlus className="h-8 w-8 text-muted-foreground" />
      <div>
        <p className="text-sm font-medium">
          Arrastrá una o varias imágenes acá
        </p>
        <p className="text-xs text-muted-foreground">
          O seleccioná archivos desde tu dispositivo
        </p>
      </div>
      <input
                                type="file"
                                name="product-photos"
                                multiple
                                accept="image/png,image/jpeg,image/jpg,image/webp"
                                className="hidden"
                                id={photoInputId}
                                onChange={async (e) => {
                                    const files = Array.from(e.target.files ?? [])
                                    e.target.value = ""
                                    if (files.length > 0) {
                                        await onUploadFiles(files)
                                    }
                                }}
                            />
      <label htmlFor={photoInputId} className="inline-flex items-center justify-center gap-2 px-3 py-2 bg-primary text-primary-foreground rounded-md cursor-pointer hover:bg-primary/90 transition-colors text-sm font-medium">
        <ImagePlus className="h-4 w-4" />
        Seleccionar imágenes
      </label>
    </div>
  </div>

  <div className="flex flex-col gap-2">
    <FormLabel className="text-xs text-muted-foreground">
      Usar imagen desde URL
    </FormLabel>
    <div className="flex gap-2">
      <Input
                                type="url"
                                name="product-image-url"
                                value={imageUrlInput}
                                onChange={(event) => setImageUrlInput(event.target.value)}
                                placeholder="https://ejemplo.com/imagen.webp"
                            />
      <button type="button" className="inline-flex items-center justify-center gap-2 px-3 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors text-sm font-medium" onClick={onAddPhotoFromUrl}>
        <Link2 className="h-4 w-4" />
        Agregar
      </button>
    </div>
  </div>

  <div className="w-full aspect-square max-w-[200px] self-center bg-muted rounded-xl border flex items-center justify-center overflow-hidden">
    {currentPrimaryPhoto ? (
                            <Image
                                src={resolveRenderedImageSrc(currentPrimaryPhoto, uploadedPhotoPreviews) ?? currentPrimaryPhoto}
                                alt="Imagen principal"
                                width={400}
                                height={400}
                                unoptimized={(resolveRenderedImageSrc(currentPrimaryPhoto, uploadedPhotoPreviews) ?? currentPrimaryPhoto).startsWith("blob:")}
                                className="object-cover w-full h-full"
                                onError={(event) =>
                                    handleRenderedImageError(event, currentPrimaryPhoto, uploadedPhotoPreviews)
                                }
                            />
                        ) : (
      <div className="text-sm text-muted-foreground text-center px-4">
        Sin imagen principal
      </div>
    )}
  </div>

  {currentPhotos.length > 0 ? (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {currentPhotos.map((image, index) => {
        const isPrimary = currentPrimaryPhoto === image
        return (
          <div key={`${image}-${index}`} className={`rounded-lg border p-2 space-y-2 ${isPrimary ? "border-primary ring-1 ring-primary/30" : "border-border"}`}>
            <div className="aspect-square rounded-md overflow-hidden bg-muted flex items-center justify-center">
              <Image
                                                src={resolveRenderedImageSrc(image, uploadedPhotoPreviews) ?? image}
                                                alt={`Imagen ${index + 1}`}
                                                width={320}
                                                height={320}
                                                unoptimized={(resolveRenderedImageSrc(image, uploadedPhotoPreviews) ?? image).startsWith("blob:")}
                                                className="w-full h-full object-cover"
                                                onError={(event) =>
                                                    handleRenderedImageError(event, image, uploadedPhotoPreviews)
                                                }
                                            />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-muted-foreground truncate">
                  {isPrimary
                    ? "Principal"
                    : `Imagen ${index + 1}`}
                </span>
                {isPrimary && (
                                                            <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                                        )}
              </div>
              <div className="flex gap-2">
                {!isPrimary && (
                  <button type="button" className="flex-1 text-xs px-2 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => onSetPrimaryPhoto(image)}>
                    Principal
                  </button>
                )}
                <button type="button" className="flex-1 text-xs px-2 py-1.5 rounded-md bg-red-50 text-red-600 hover:bg-red-100 border border-red-200" onClick={() => onRemovePhoto(image)}>
                  Eliminar
                </button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  ) : null}

  {isUploading ? (
    <div className="flex items-center gap-2 text-sm text-muted-foreground justify-center">
      <Loader2 className="h-4 w-4 animate-spin" /> Subiendo
      imágenes…
    </div>
  ) : null}

  <p className="text-xs text-center text-muted-foreground">
    Podés arrastrar imágenes, subir varias a la vez o pegar
    una URL. La imagen principal se usa como portada del
    producto.
  </p>
</div>
  )
}
