"use client";

import { useEffect, useState } from "react";
import type { Product } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import type { SuggestedProductImage } from "./product-form-support";
import type { ProductFormHandle } from "./product-form-types";

export interface UseProductFormAiPhotosOptions {
  open: boolean;
  form: ProductFormHandle;
  product?: Product | null;
  categories: { id: string; name: string }[];
  brands: { id: string; name: string }[];
  syncPhotoFields: (nextPhotos: string[], preferredPrimary?: string | null) => void;
}

export function useProductFormAiPhotos({
  open,
  form,
  product,
  categories,
  brands,
  syncPhotoFields,
}: UseProductFormAiPhotosOptions) {
  const [isSuggestingImages, setIsSuggestingImages] = useState(false);
  const [isImportingSuggestedImages, setIsImportingSuggestedImages] = useState(false);
  const [isSuggestingFeatures, setIsSuggestingFeatures] = useState(false);
  const [suggestedImageQueries, setSuggestedImageQueries] = useState<string[]>([]);
  const [suggestedImages, setSuggestedImages] = useState<SuggestedProductImage[]>([]);
  const [selectedSuggestedImageUrls, setSelectedSuggestedImageUrls] = useState<Set<string>>(new Set());

  useEffect(() => {
        if (open) return

        setSuggestedImageQueries([])
        setSuggestedImages([])
        setSelectedSuggestedImageUrls(new Set())
    }, [open])

  async function suggestImagesWithAi() {
    const values = form.getValues()
    const name = values.name?.trim()

    if (!name) {
            toast.error("Nombre requerido", {
                description: "Ingresa al menos el nombre del producto antes de pedir sugerencias",
            })
            return
        }

    try {
      setIsSuggestingImages(true)

      const categoryName =
        categories.find((category) => category.id === values.categoryId)
          ?.name ?? null;
      const brandName =
        brands.find((brand) => brand.id === values.brandId)?.name ??
        values.brand ??
        null;

      const result = await apiFetchJson<{
                queries: string[]
                suggestions: SuggestedProductImage[]
            }>("/api/ai/suggest-product-images", {
                method: "POST",
                body: JSON.stringify({
                    name,
                    brandName,
                    model: values.model ?? null,
                    categoryName,
                    description: values.description ?? null,
                }),
            })

      setSuggestedImageQueries(result.queries ?? [])
      setSuggestedImages(result.suggestions ?? [])
      setSelectedSuggestedImageUrls(new Set((result.suggestions ?? []).slice(0, 1).map((item) => item.imageUrl)))

      if (!result.suggestions?.length) {
                toast.warning("Sin sugerencias", {
                    description: "No encontré imágenes útiles con ese nombre. Prueba ajustando marca o modelo.",
                })
            }
    } catch (error) {
            toast.error("No se pudieron sugerir imágenes", {
                description: error instanceof Error ? error.message : "Error desconocido",
            })
        } finally {
            setIsSuggestingImages(false)
        }
  }

  async function suggestFeaturesWithAi() {
    const values = form.getValues()
    const name = values.name?.trim()

    if (!name) {
            toast.error("Nombre requerido", {
                description: "Ingresa al menos el nombre del producto antes de pedir sugerencias de características",
            })
            return
        }

    try {
      setIsSuggestingFeatures(true)

      const categoryName =
        categories.find((category) => category.id === values.categoryId)
          ?.name ?? null;
      const brandName =
        brands.find((brand) => brand.id === values.brandId)?.name ??
        values.brand ??
        null;

      const result = await apiFetchJson<{
                features: string[]
            }>("/api/ai/suggest-product-features", {
                method: "POST",
                body: JSON.stringify({
                    name,
                    brandName,
                    model: values.model ?? null,
                    categoryName,
                    description: values.description ?? null,
                }),
            })

      if (result.features && result.features.length > 0) {
        const currentDescription = values.description ?? ""
        const currentLines = currentDescription
          ? currentDescription.split("\n").filter((line) => line.trim() !== "")
          : []
        const existingFeatures = new Set(
          currentLines.map((line) => line.trim().toUpperCase()),
        )
        const newFeatures = result.features.filter(
          (feature) => !existingFeatures.has(feature.trim().toUpperCase()),
        )
        const newDescription = [...currentLines, ...newFeatures].join("\n")

        form.setValue("description", newDescription, {
          shouldDirty: true,
          shouldValidate: true,
        })

        toast.success("Características sugeridas", {
                    description: `Se agregaron ${newFeatures.length} características sugeridas por IA`,
                })
      } else {
                toast.warning("Sin sugerencias", {
                    description: "No se pudieron generar características para este producto. Intenta con más información.",
                })
            }
    } catch (error) {
            toast.error("No se pudieron sugerir características", {
                description: error instanceof Error ? error.message : "Error desconocido",
            })
        } finally {
            setIsSuggestingFeatures(false)
        }
  }

  function toggleSuggestedImage(url: string) {
        setSelectedSuggestedImageUrls((current) => {
            const next = new Set(current)
            if (next.has(url)) {
                next.delete(url)
            } else {
                next.add(url)
            }
            return next
        })
    }

  async function importSelectedSuggestedImages() {
        const selectedCandidates = suggestedImages.filter((item) => selectedSuggestedImageUrls.has(item.imageUrl))

        if (selectedCandidates.length < 1) {
            toast.error("Selecciona al menos 1 imagen", {
                description: "La importacion guiada por IA requiere minimo 1 imagen seleccionada",
            })
            return
        }

        try {
            setIsImportingSuggestedImages(true)

            const currentPhotos = (form.getValues("photos") as string[] | undefined) ?? []
            const currentPrimary = form.getValues("photo")

            const imported = await apiFetchJson<{
                imported: string[]
                skipped: { url: string; reason: string }[]
            }>("/api/ai/import-product-images", {
                method: "POST",
                body: JSON.stringify({
                    productName: form.getValues("name") || "producto",
                    productCatalogId: product?.catalogProductId ?? null,
                    existingPhotos: currentPhotos,
                    existingPrimaryPhoto: currentPrimary,
                    candidates: selectedCandidates,
                }),
            })

            if (imported.imported.length === 0) {
                toast.error("No se pudieron importar imágenes", {
                    description: imported.skipped[0]?.reason ?? "Intenta con otras sugerencias",
                })
                return
            }

            syncPhotoFields([...currentPhotos, ...imported.imported], currentPrimary ?? imported.imported[0] ?? null)

            toast.success("Imágenes agregadas", {
                description: `${imported.imported.length} imagen(es) importadas al producto`,
            })

            if (imported.skipped.length > 0) {
                toast.warning("Algunas imágenes se omitieron", {
                    description: `${imported.skipped.length} sugerencia(s) no se pudieron importar`,
                })
            }
        } catch (error) {
            toast.error("No se pudieron importar imágenes", {
                description: error instanceof Error ? error.message : "Error desconocido",
            })
        } finally {
            setIsImportingSuggestedImages(false)
        }
    }

  return {
    isSuggestingImages,
    isImportingSuggestedImages,
    isSuggestingFeatures,
    suggestedImageQueries,
    suggestedImages,
    selectedSuggestedImageUrls,
    suggestImagesWithAi,
    suggestFeaturesWithAi,
    toggleSuggestedImage,
    importSelectedSuggestedImages,
  };
}
