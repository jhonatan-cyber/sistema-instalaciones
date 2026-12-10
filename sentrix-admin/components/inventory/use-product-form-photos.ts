"use client";

import { useEffect, useId, useRef, useState } from "react";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import type { ProductAssetOption } from "./product-form-support";
import type { ProductFormHandle } from "./product-form-types";

export function useProductFormPhotos({ open, form }: { open: boolean; form: ProductFormHandle }) {
  const [isUploading, setIsUploading] = useState(false)
  const [imageUrlInput, setImageUrlInput] = useState("")
  const [libraryAssets, setLibraryAssets] = useState<ProductAssetOption[]>([])
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [uploadedPhotoPreviews, setUploadedPhotoPreviews] = useState<Record<string, string>>({})
  const temporaryPhotoUrlsRef = useRef<Set<string>>(new Set())
  const photoInputId = useId()

  useEffect(() => {
        if (!open) return

        let ignore = false

        async function loadLibraryAssets() {
            try {
                setIsLoadingLibrary(true)
                const response = await apiFetchJson<{ data: ProductAssetOption[] }>("/api/products/assets")
                if (!ignore) {
                    setLibraryAssets(response.data ?? [])
                }
            } catch {
                if (!ignore) {
                    setLibraryAssets([])
                }
            } finally {
                if (!ignore) {
                    setIsLoadingLibrary(false)
                }
            }
        }

        void loadLibraryAssets()

        return () => {
            ignore = true
        }
    }, [open])

  useEffect(() => {
        if (open) return

        temporaryPhotoUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
        temporaryPhotoUrlsRef.current.clear()
        setUploadedPhotoPreviews({})
    }, [open])

  function normalizePhotos(values: Array<string | null | undefined>) {
        return Array.from(
            new Set(
                values
                    .filter((value): value is string => typeof value === "string")
                    .map((value) => value.trim())
                    .filter(Boolean)
            )
        )
    }

  function isTemporaryPhotoUrl(value: string | null | undefined) {
        return typeof value === "string" && value.startsWith("blob:")
    }

  function createTemporaryPhotoUrl(file: File) {
        const url = URL.createObjectURL(file)
        temporaryPhotoUrlsRef.current.add(url)
        return url
    }

  function revokeTemporaryPhotoUrl(url: string | null | undefined) {
    if (
      typeof url !== "string" ||
      !isTemporaryPhotoUrl(url) ||
      !temporaryPhotoUrlsRef.current.has(url)
    )
      return

    URL.revokeObjectURL(url)
    temporaryPhotoUrlsRef.current.delete(url)
  }

  function syncPhotoFields(
    nextPhotos: string[],
    preferredPrimary?: string | null,
  ) {
    const normalized = normalizePhotos(nextPhotos)
    const primaryPhoto =
      preferredPrimary && normalized.includes(preferredPrimary)
        ? preferredPrimary
        : (normalized[0] ?? null);

    form.setValue("photos", normalized, {
      shouldDirty: true,
      shouldValidate: true,
    });
    form.setValue("photo", primaryPhoto, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  async function uploadFile(file: File): Promise<string | undefined> {
        try {
            const formData = new FormData()
            formData.append("file", file, file.name)

            const res = await fetch("/api/uploads/product-photo", {
                method: "POST",
                body: formData,
            })

            const json = await res.json()
            if (!res.ok) {
                toast.error("Error subiendo imagen", {
                    description: json?.message || "No se pudo subir la imagen",
                })
                return undefined
            }

            return json.path as string
        } catch  {
            toast.error("Error subiendo imagen", {
                description: "Ocurrió un problema al subir la imagen",
            })
            return undefined
        }
    }

  async function uploadFiles(files: File[]) {
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp"]
    const validFiles = files.filter((file) => allowed.includes(file.type))

    if (validFiles.length !== files.length) {
            toast.error("Hay archivos no soportados", {
                description: "Solo se permiten imágenes PNG, JPG, JPEG o WEBP",
            })
        }

    if (validFiles.length === 0) return

    const previewUrls = validFiles.map(createTemporaryPhotoUrl)
    const previousPhotos = (form.getValues("photos") as string[] | undefined) ?? []
    const previousPrimaryPhoto = form.getValues("photo")

    syncPhotoFields(
            [...previousPhotos, ...previewUrls],
            previousPrimaryPhoto ?? previewUrls[0],
        )

    try {
      setIsUploading(true)
      const uploadedPaths = await Promise.all(validFiles.map((file) => uploadFile(file)))
      const currentPhotos = (form.getValues("photos") as string[] | undefined) ?? []
      const currentPrimaryPhoto = form.getValues("photo")

      const nextPhotos = currentPhotos.flatMap((image) => {
                const previewIndex = previewUrls.indexOf(image)
                if (previewIndex === -1) return [image]

                const uploadedPath = uploadedPaths[previewIndex]
                return uploadedPath ? [uploadedPath] : []
            })

      const primaryPreviewIndex = previewUrls.indexOf(currentPrimaryPhoto ?? "")
      const nextPrimaryPhoto =
        primaryPreviewIndex === -1
          ? currentPrimaryPhoto
          : (uploadedPaths[primaryPreviewIndex] ?? nextPhotos[0] ?? null);

      const uploadedPreviewPairs = uploadedPaths.reduce<Record<string, string>>((acc, uploadedPath, index) => {
                if (uploadedPath) acc[uploadedPath] = previewUrls[index]
                return acc
            }, {})

      setUploadedPhotoPreviews((current) => ({
        ...current,
        ...uploadedPreviewPairs,
      }));
      syncPhotoFields(nextPhotos, nextPrimaryPhoto)
    } finally {
            setIsUploading(false)
        }
  }

  function addPhotoFromUrl() {
        const normalizedUrl = imageUrlInput.trim()

        if (!normalizedUrl) return

        const isValidUrl = /^https?:\/\/.+/i.test(normalizedUrl) || normalizedUrl.startsWith("/")
        if (!isValidUrl) {
            toast.error("URL inválida", {
                description: "Ingresá una URL http(s) válida o una ruta pública que empiece con /",
            })
            return
        }

        const currentPhotos = (form.getValues("photos") as string[] | undefined) ?? []
        syncPhotoFields([...currentPhotos, normalizedUrl], form.getValues("photo") ?? normalizedUrl)
        setImageUrlInput("")
    }

  function removePhoto(image: string) {
    const currentPhotos = (form.getValues("photos") as string[] | undefined) ?? []
    const nextPhotos = currentPhotos.filter((value) => value !== image)
    const currentPrimary = form.getValues("photo")
    syncPhotoFields(
      nextPhotos,
      currentPrimary === image ? (nextPhotos[0] ?? null) : currentPrimary,
    );
    revokeTemporaryPhotoUrl(uploadedPhotoPreviews[image])
    revokeTemporaryPhotoUrl(image)
    setUploadedPhotoPreviews((current) => {
            const {  ...rest } = current
            return rest
        })
  }

  function setPrimaryPhoto(image: string) {
        const currentPhotos = (form.getValues("photos") as string[] | undefined) ?? []
        syncPhotoFields(currentPhotos, image)
    }

  return {
    isUploading,
    imageUrlInput,
    setImageUrlInput,
    libraryAssets,
    isLoadingLibrary,
    isDragging,
    setIsDragging,
    uploadedPhotoPreviews,
    photoInputId,
    normalizePhotos,
    syncPhotoFields,
    isTemporaryPhotoUrl,
    uploadFiles,
    addPhotoFromUrl,
    removePhoto,
    setPrimaryPhoto,
  };
}
