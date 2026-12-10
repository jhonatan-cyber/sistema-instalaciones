"use client";

import { useState } from "react";
import type { Product } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import type { ProductInput } from "@/modules/products/application/validations/product";
import type { ProductFormHandle } from "./product-form-types";

export interface UseProductFormSubmitOptions {
  onOpenChange: (open: boolean) => void;
  onSuccess?: (product: Product) => void;
  product?: Product | null;
  categoryId?: string | null;
  isUploading: boolean;
  normalizePhotos: (values: Array<string | null | undefined>) => string[];
  isTemporaryPhotoUrl: (value: string | null | undefined) => boolean;
  form: ProductFormHandle;
  setImageUrlInput: (value: string) => void;
}

export function useProductFormSubmit({
  onOpenChange,
  onSuccess,
  product,
  categoryId,
  isUploading,
  normalizePhotos,
  isTemporaryPhotoUrl,
  form,
  setImageUrlInput,
}: UseProductFormSubmitOptions) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function onSubmit(data: ProductInput) {
    try {
      setIsSubmitting(true)

      const normalizedPhotos = normalizePhotos([
                data.photo ?? undefined,
                ...((data.photos as string[] | undefined) ?? []),
            ]).filter((image) => !isTemporaryPhotoUrl(image))

      if (isUploading) {
                toast.error("Imagen en proceso", {
                    description: "Espera a que termine la subida antes de guardar el producto",
                })
                setIsSubmitting(false)
                return
            }

      data.photos = normalizedPhotos
      data.photo =
        data.photo && normalizedPhotos.includes(data.photo)
          ? data.photo
          : (normalizedPhotos[0] ?? null);

      if (!data.code) data.code = `PROD-${Date.now().toString().slice(-6)}`
      if (!data.categoryId && categoryId) data.categoryId = categoryId

      if (
        data.supplierId === "" ||
        data.supplierId === undefined ||
        data.supplierId === "none"
      )
        data.supplierId = null
      if (
        data.branchId === "" ||
        data.branchId === undefined ||
        data.branchId === "none"
      )
        data.branchId = null
      if (data.brandId === "" || data.brandId === undefined)
                data.brandId = null
      if (typeof data.nextArrivalDate === "string") {
                const normalizedDate = data.nextArrivalDate.trim()
                // Use Bolivia noon (UTC-4) so the stored UTC timestamp always falls
                // on the correct calendar day regardless of server timezone.
                data.nextArrivalDate = normalizedDate
                    ? new Date(`${normalizedDate}T12:00:00-04:00`).toISOString()
                    : null
            }

      const url = product ? `/api/products/${product.id}` : "/api/products"
      const method = product ? "PATCH" : "POST"

      const saved = await apiFetchJson<Product>(url, {
                method,
                body: JSON.stringify(data),
                headers: { "Content-Type": "application/json" },
            })

      onSuccess?.(saved)
      onOpenChange(false)
      form.reset()
      setImageUrlInput("")

      // Toast de éxito
      toast.success(
                product ? "Producto actualizado" : "Producto creado",
                {
                    description: `${saved.name} se ${product ? "actualizó" : "creó"} correctamente`,
                    duration: 3000,
                }
            )
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Error al guardar producto"

      // Verificar diferentes tipos de errores
      if (
        errorMessage.includes("Ya existe un producto con el código") ||
                errorMessage.includes("Ya existe otro producto con el código")
      ) {
                toast.error("Código duplicado", {
                    description: errorMessage,
                    duration: 6000,
                })
            } else if (
        errorMessage.includes("Datos inválidos") ||
        errorMessage.includes("Invalid data")
      ) {
                toast.error("Datos inválidos", {
                    description: "Por favor revisa los campos del formulario",
                    duration: 4000,
                })
            } else if (
        errorMessage.includes("No autorizado") ||
        errorMessage.includes("Unauthorized")
      ) {
                toast.error("Sin permisos", {
                    description: "No tienes permisos para realizar esta acción",
                    duration: 4000,
                })
            } else {
                toast.error(" Error al guardar", {
                    description: errorMessage,
                    duration: 4000,
                })
            }
    } finally {
            setIsSubmitting(false)
        }
  }

  return { isSubmitting, onSubmit };
}
