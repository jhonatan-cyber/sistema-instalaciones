"use client"

import { useEffect, useState } from "react"
import { Package } from "lucide-react"
import { toast } from "sonner"
import { ModalLayout } from "@/components/ui/modal-layout"
import { Form } from "@/components/ui/form"
import type { Product } from "@/lib/types"
import { apiFetchJson } from "@/lib/api-config"
import { ProductCompatibilityEditor } from "./product-compatibility-editor"
import { ProductBasicFields } from "./product-basic-fields"
import { ProductPricingFields } from "./product-pricing-fields"
import { ProductDescriptionField } from "./product-description-field"
import { ProductImagesField } from "./product-images-field"
import { useProductCatalog } from "./use-product-form-catalog"
import { useProductFormPhotos } from "./use-product-form-photos"
import { useProductFormAiPhotos } from "./use-product-form-ai-photos"
import { useProductFormSubmit } from "./use-product-form-submit"

interface ProductFormDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    product?: Product | null
    /** Si se pasa, el formulario usará esta categoría y ocultará el selector */
    categoryId?: string | null
    onSuccess: (product: Product) => void
}

export function ProductFormDialog({
    open,
    onOpenChange,
    product,
    categoryId,
    onSuccess,
}: ProductFormDialogProps) {
  const [priceMultiplier, setPriceMultiplier] = useState<number | null>(null);
  useEffect(() => {
    if (!open) return
    let cancelled = false;
    setPriceMultiplier(null);
    apiFetchJson<{ data: { customerPriceMultiplier: number } }>(
      "/api/settings/pricing",
    )
      .then((result) => {
        if (!cancelled) setPriceMultiplier(result.data.customerPriceMultiplier);
      })
      .catch(() => {
        if (!cancelled)
          toast.error("No se pudo cargar el multiplicador de precios");
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  const {
    form,
    categories,
    subcategories,
    brands,
    suppliers,
    selectedCategoryId,
    brandOpen,
    setBrandOpen,
    brandSearch,
    setBrandSearch,
    updateSubcategories,
  } = useProductCatalog({ categoryId, product });

  const photos = useProductFormPhotos({ open, form });

  const aiPhotos = useProductFormAiPhotos({
    open,
    form,
    product,
    categories,
    brands,
    syncPhotoFields: photos.syncPhotoFields,
  });

  const { isSubmitting, onSubmit } = useProductFormSubmit({
    onOpenChange,
    onSuccess,
    product,
    categoryId,
    isUploading: photos.isUploading,
    normalizePhotos: photos.normalizePhotos,
    isTemporaryPhotoUrl: photos.isTemporaryPhotoUrl,
    form,
    setImageUrlInput: photos.setImageUrlInput,
  });

  const currentPhotos = (form.watch("photos") as string[] | undefined) ?? []
  const associatedLibraryAssets = photos.libraryAssets.filter((asset) => currentPhotos.includes(asset.path))
  const isEditMode = Boolean(product)
  const formId = "product-dialog-form"

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? "Editar Producto" : "Nuevo Producto"}
      description={
                isEditMode
                    ? "Modifica la información del producto"
                    : "Completa el formulario para agregar un nuevo producto al inventario"
            }
      icon={<Package className="h-5 w-5" />}
      formId={formId}
      maxWidth="5xl"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable={true}
      isSubmitting={
        isSubmitting ||
        photos.isUploading ||
        aiPhotos.isSuggestingImages ||
        aiPhotos.isImportingSuggestedImages ||
        aiPhotos.isSuggestingFeatures
      }
      submitLabel={isEditMode ? "Actualizar" : "Registrar"}
      cancelLabel="Cancelar"
      onCancel={() => onOpenChange(false)}
    >
      <div className="space-y-5">
        <Form {...form}>
          <form id={formId} onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <div className="mb-4 rounded-xl border border-blue-100 bg-blue-50/50 dark:border-blue-800/50 dark:bg-blue-950/40 p-4">
              <div className="flex gap-3">
                <div className="mt-0.5 rounded-full bg-blue-100 dark:bg-blue-900/60 p-1 text-blue-600 dark:text-blue-400">
                  <Package className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-blue-900 dark:text-blue-200">
                    {isEditMode
                      ? "Gestión de Catálogo Central"
                      : "Nuevo Producto en Catálogo"}
                  </h4>
                  <p className="text-xs text-blue-700 dark:text-blue-300 mt-1 leading-relaxed">
                    {isEditMode
                                            ? "Los cambios en Nombre, Código, Marca y Precios se sincronizarán en TODAS las sucursales. El stock se gestiona por sucursal."
                                            : "Este producto se registrará una sola vez. El sistema habilitará el inventario en todas las sucursales para que puedas ingresar stock."}
                  </p>
                </div>
              </div>
            </div>
            <ProductCompatibilityEditor
              open={open}
              catalogProductId={product?.catalogProductId ?? null}
            />
            <div className="space-y-5">
              <ProductBasicFields
                form={form}
                categories={categories}
                subcategories={subcategories}
                brands={brands}
                selectedCategoryId={selectedCategoryId}
                brandOpen={brandOpen}
                setBrandOpen={setBrandOpen}
                brandSearch={brandSearch}
                setBrandSearch={setBrandSearch}
                updateSubcategories={updateSubcategories}
              />
              <ProductPricingFields
                form={form}
                suppliers={suppliers}
                priceMultiplier={priceMultiplier}
              />
            </div>
            <ProductDescriptionField
              form={form}
              isSuggestingFeatures={aiPhotos.isSuggestingFeatures}
              onSuggestFeatures={aiPhotos.suggestFeaturesWithAi}
            />
            <ProductImagesField
              form={form}
              isSuggestingImages={aiPhotos.isSuggestingImages}
              isImportingSuggestedImages={aiPhotos.isImportingSuggestedImages}
              suggestedImageQueries={aiPhotos.suggestedImageQueries}
              suggestedImages={aiPhotos.suggestedImages}
              selectedSuggestedImageUrls={aiPhotos.selectedSuggestedImageUrls}
              onSuggestImages={aiPhotos.suggestImagesWithAi}
              onToggleSuggestedImage={aiPhotos.toggleSuggestedImage}
              onImportSelected={aiPhotos.importSelectedSuggestedImages}
              isLoadingLibrary={photos.isLoadingLibrary}
              associatedLibraryAssets={associatedLibraryAssets}
              isDragging={photos.isDragging}
              setIsDragging={photos.setIsDragging}
              onUploadFiles={photos.uploadFiles}
              photoInputId={photos.photoInputId}
              imageUrlInput={photos.imageUrlInput}
              setImageUrlInput={photos.setImageUrlInput}
              onAddPhotoFromUrl={photos.addPhotoFromUrl}
              uploadedPhotoPreviews={photos.uploadedPhotoPreviews}
              isUploading={photos.isUploading}
              onRemovePhoto={photos.removePhoto}
              onSetPrimaryPhoto={photos.setPrimaryPhoto}
            />
          </form>
        </Form>
      </div>
    </ModalLayout>
  );
}
