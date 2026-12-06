"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  ProductSchema,
  type ProductInput,
} from "@/modules/products/application/validations/product";
import { useEffect, useState, useId, useRef } from "react"
import type { Product, Category, Supplier, Branch, Brand } from "@/lib/types"
import { calculateCustomerPrice } from "@/lib/product-pricing";
import { apiFetchJson } from "@/lib/api-config"
import {
  ImagePlus,
  Loader2,
  Link2,
  Package,
  Star,
  ChevronsUpDown,
  Check,
  Sparkles,
  Download,
  ExternalLink,
  FolderOpen,
} from "lucide-react";
import { toast } from "sonner"
import { ModalLayout } from "@/components/ui/modal-layout"

import {
    Form,
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form"

import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command"
import {
    ModalSafePopover,
    ModalSafePopoverContent,
    ModalSafePopoverTrigger,
} from "@/components/ui/modal-safe-popover"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import {
    DescriptionListEditor,
    handleRenderedImageError,
    resolveRenderedImageSrc,
    type ProductAssetOption,
    type SuggestedProductImage,
} from "./product-form-support"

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
  const [categories, setCategories] = useState<Category[]>([])
  const [subcategories, setSubcategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [branches, setBranches] = useState<Branch[]>([])
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isSuggestingImages, setIsSuggestingImages] = useState(false)
  const [isImportingSuggestedImages, setIsImportingSuggestedImages] = useState(false)
  const [isSuggestingFeatures, setIsSuggestingFeatures] = useState(false)
  const [imageUrlInput, setImageUrlInput] = useState("")
  const [suggestedImageQueries, setSuggestedImageQueries] = useState<string[]>([])
  const [suggestedImages, setSuggestedImages] = useState<SuggestedProductImage[]>([])
  const [selectedSuggestedImageUrls, setSelectedSuggestedImageUrls] = useState<Set<string>>(new Set())
  const [libraryAssets, setLibraryAssets] = useState<ProductAssetOption[]>([])
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [brandOpen, setBrandOpen] = useState(false)
  const [brandSearch, setBrandSearch] = useState("")
  const [uploadedPhotoPreviews, setUploadedPhotoPreviews] = useState<Record<string, string>>({})
  const temporaryPhotoUrlsRef = useRef<Set<string>>(new Set())
  const photoInputId = useId()

  const form = useForm<ProductInput>({
        resolver: zodResolver(ProductSchema),
        defaultValues: {
            code: "",
            name: "",
            sn: undefined,
            categoryId: categoryId ?? "",
            purchasePrice: 0,
            salePrice: 0,
            stock: 0,
            minimumStock: 0,
            unit: "unidad",
            supplierId: "",
            branchId: "",
            brandId: undefined,
            brand: undefined,
            model: undefined,
            nextArrivalDate: undefined,
            description: undefined,
            photo: undefined,
            photos: [],
        },
    })

  useEffect(() => {
        fetchCategories()
        fetchSuppliers()
        fetchBranches()
        fetchBrands()
    }, [])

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
        setSuggestedImageQueries([])
        setSuggestedImages([])
        setSelectedSuggestedImageUrls(new Set())
    }, [open])

  // Cargar subcategorías cuando cambian las categorías o el producto
  useEffect(() => {
    if (categories.length > 0 && product) {
      loadSubcategoriesForEdit(
        product.subcategoryId
                ? product.categoryId
                : (product.parentId ?? product.categoryId),
      );
    }
  }, [categories, product]);

  useEffect(() => {
    if (product) {
      const productPhotos = Array.isArray(product.photos)
                ? (product.photos as string[])
                : []
      const selectedLeafCategoryId = product.subcategoryId ?? product.categoryId
      const selectedParentCategoryId = product.subcategoryId
                ? product.categoryId
                : (product.parentId ?? product.categoryId)
      const normalizedPhotos = Array.from(
        new Set(
          [product.photo ?? undefined, ...productPhotos].filter(
            (value): value is string => typeof value === "string" && value.trim().length > 0,
          ),
        ),
      );
      form.reset({
                code: product.code,
                name: product.name,
                sn: product.sn ?? undefined,
                categoryId: selectedLeafCategoryId,
                parentId: product.subcategoryId ? selectedParentCategoryId : null,
                purchasePrice: product.purchasePrice,
                salePrice: product.salePrice,
                stock: product.stock,
                minimumStock: product.minimumStock,
                unit: product.unit ?? "unidad",
                supplierId: product.supplierId ?? "",
                branchId: product.branchId ?? "",
                brandId: product.brandId ?? undefined,
                brand: product.brand ?? undefined,
                model: product.model ?? undefined,
                nextArrivalDate: product.nextArrivalDate
                    ? new Date(product.nextArrivalDate).toISOString().slice(0, 10)
                    : undefined,
                description: product.description ?? undefined,
                photo: product.photo ?? normalizedPhotos[0] ?? undefined,
                photos: normalizedPhotos,
            })
      // Cargar subcategorías si hay una categoría asignada
      if (selectedParentCategoryId) {
                const parentCat = categories.find((c) => c.id === selectedParentCategoryId)
                if (parentCat && parentCat.children) {
                    setSubcategories(parentCat.children.filter((c) => c.active))
                } else {
                    setSubcategories([])
                }
            }
      setSelectedCategoryId(selectedParentCategoryId)
    } else {
            form.reset({
                code: "",
                name: "",
                sn: undefined,
                categoryId: categoryId ?? "",
                parentId: null,
                purchasePrice: 0,
                salePrice: 0,
                stock: 0,
                minimumStock: 0,
                unit: "unidad",
                supplierId: "",
                branchId: "",
                brandId: undefined,
                brand: undefined,
                model: undefined,
                nextArrivalDate: undefined,
                description: undefined,
                photo: undefined,
                photos: [],
                active: true,
            })
            setSubcategories([])
            setSelectedCategoryId(categoryId ?? "")
            if (categoryId) {
                updateSubcategories(categoryId)
            }
        }
  }, [product, form, categoryId, categories]);

  async function fetchCategories() {
        try {
            const response = await apiFetchJson<{ data: Category[]; count: number } | Category[]>(
                "/api/categories"
            )

            const list = Array.isArray(response)
                ? (response as Category[])
                : Array.isArray(response.data)
                    ? (response.data as Category[])
                    : []

            setCategories(list.filter((c) => c.active))
        } catch {
            return
        }
    }

  async function fetchSuppliers() {
        try {
            const data = await apiFetchJson<Supplier[]>("/api/suppliers")
            setSuppliers(Array.isArray(data) ? data : [])
        } catch {
            return
        }
    }

  async function fetchBranches() {
        try {
            const data = await apiFetchJson<Branch[]>("/api/branches")
            setBranches(Array.isArray(data) ? data : [])
        } catch {
            return
        }
    }

  async function fetchBrands() {
        try {
            const response = await apiFetchJson<{ data: Brand[]; count: number } | Brand[]>(
                "/api/brands"
            )

            const list = Array.isArray(response)
                ? (response as Brand[])
                : Array.isArray(response.data)
                    ? (response.data as Brand[])
                    : []

            setBrands(list.filter((b) => b.active))
        } catch {
            return
        }
    }

  function updateSubcategories(categoryId: string) {
    setSelectedCategoryId(categoryId)
    form.setValue("parentId", null, {
      shouldDirty: true,
      shouldValidate: true,
    });

    // Buscar las subcategorías de la categoría seleccionada
    const parentCategory = categories.find((c) => c.id === categoryId)
    if (
      parentCategory &&
      parentCategory.children &&
      parentCategory.children.length > 0
    ) {
            setSubcategories(parentCategory.children)
        } else {
                    setSubcategories([])
                }
  }

  function loadSubcategoriesForEdit(categoryId: string) {
    // Cargar subcategorías para modo edición (solo activas)
    const parentCategory = categories.find((c) => c.id === categoryId)
    if (
      parentCategory &&
      parentCategory.children &&
      parentCategory.children.length > 0
    ) {
            setSubcategories(parentCategory.children.filter((c) => c.active))
        }
  }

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
        } catch (e) {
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
            const { [image]: _removed, ...rest } = current
            return rest
        })
  }

  function setPrimaryPhoto(image: string) {
        const currentPhotos = (form.getValues("photos") as string[] | undefined) ?? []
        syncPhotoFields(currentPhotos, image)
    }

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

      onSuccess(saved)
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

  const currentPhotos = (form.watch("photos") as string[] | undefined) ?? []
  const currentPrimaryPhoto = form.watch("photo") ?? null
  const associatedLibraryAssets = libraryAssets.filter((asset) => currentPhotos.includes(asset.path))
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
        isUploading ||
        isSuggestingImages ||
        isImportingSuggestedImages ||
        isSuggestingFeatures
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
                                            ? "Los cambios en Nombre, Código, Marca y Precios se sincronizarán en TODAS las sucursales automáticamente." 
                                            : "Este producto se registrará una sola vez. El sistema habilitará el inventario en todas las sucursales con stock en 0."}
                  </p>
                </div>
              </div>
            </div>
            {/* Campos del producto: información básica */}
            <div className="space-y-5">
              {/* Fila 1: Código + Nombre */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="code"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Código *</FormLabel>
                      <FormControl>
                        <Input placeholder="PROD-001" className="h-10 rounded-full" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="sn"
                  render={({ field }) => {
                    const { value, onChange, ...rest } = field
                    return (
                      <FormItem>
                        <FormLabel>SN / Código único</FormLabel>
                        <FormControl>
                          <Input
                                                        placeholder="Número de serie (opcional)"
                                                        className="h-10 rounded-full uppercase"
                                                        {...rest}
                                                        value={value ?? ""}
                                                        onChange={(e) => onChange(e.target.value.toUpperCase())}
                                                    />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />

                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Nombre *</FormLabel>
                      <FormControl>
                        <Input placeholder="Nombre del producto" className="h-10 rounded-full" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Categoría */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="categoryId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Categoría *</FormLabel>
                      <Select
                                        onValueChange={(value) => {
                                            field.onChange(value)
                                            updateSubcategories(value)
                                        }}
                                        value={selectedCategoryId || field.value?.toString() || ""}
                                    >
                        <FormControl>
                          <SelectTrigger className="h-10 rounded-full w-full">
                            <SelectValue placeholder="Seleccionar categoría" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {categories
                            .filter((c) => !c.parentId)
                            .map((category) => (
                              <SelectItem key={category.id} value={category.id.toString()}>
                                {category.name}
                              </SelectItem>
                            ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                {/* Subcategorías - opcionales */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <FormLabel>Subcategoría</FormLabel>
                    {selectedCategoryId && subcategories.length > 0 && (
                      <p className="text-xs text-muted-foreground">
                        {
                          categories.find((c) => c.id === selectedCategoryId)
                            ?.name
                        }
                      </p>
                    )}
                  </div>
                  <Select
                    disabled={!selectedCategoryId || subcategories.length === 0}
                    onValueChange={(value) => {
                      if (value === "none") {
                        form.setValue("categoryId", selectedCategoryId, {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                        form.setValue("parentId", null, {
                          shouldDirty: true,
                          shouldValidate: true,
                        });
                        return
                      }

                      form.setValue("categoryId", value, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                      form.setValue("parentId", selectedCategoryId, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                    value={
                      form.watch("parentId")
                        ? form.watch("categoryId")?.toString() || "none"
                        : "none"
                    }
                  >
                    <SelectTrigger className="h-10 rounded-full w-full">
                      <SelectValue
                                                placeholder={
                                                    !selectedCategoryId
                                                        ? "Selecciona una categoría primero"
                                                        : subcategories.length === 0
                                                            ? "Sin subcategorías disponibles"
                                                            : "Seleccionar subcategoría"
                                                }
                                            />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">Sin subcategoría</SelectItem>
                      {subcategories.map((sub) => (
                        <SelectItem key={sub.id} value={sub.id.toString()}>
                          {sub.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Fila 3: Marca + Modelo */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="brandId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Marca</FormLabel>
                      <ModalSafePopover open={brandOpen} onOpenChange={setBrandOpen}>
                        <ModalSafePopoverTrigger asChild>
                          <FormControl>
                            <Button
                                                        variant="outline"
                                                        role="combobox"
                                                        className={cn(
                                                            "h-10 rounded-full w-full justify-between font-normal",
                                                            !field.value && "text-muted-foreground"
                                                        )}
                                                    >
                              {field.value
                                ? brands.find(
                                    (b) =>
                                      b.id.toString() ===
                                      field.value?.toString(),
                                  )?.name
                                : "Seleccionar marca"}
                              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                          </FormControl>
                        </ModalSafePopoverTrigger>
                        <ModalSafePopoverContent className="w-[280px] p-0">
                          <Command>
                            <CommandInput
                                                        placeholder="Buscar marca..."
                                                        value={brandSearch}
                                                        onValueChange={setBrandSearch}
                                                    />
                            <CommandList>
                              <CommandEmpty>
                                No se encontró ninguna marca.
                              </CommandEmpty>
                              <CommandGroup>
                                {brands
                                                                .filter((b) =>
                                    b.name
                                      .toLowerCase()
                                      .includes(brandSearch.toLowerCase()),
                                  )
                                  .map((brand) => (
                                    <CommandItem
                                                                        key={brand.id}
                                                                        value={brand.name}
                                                                        onSelect={() => {
                                                                            field.onChange(brand.id.toString())
                                                                            setBrandOpen(false)
                                                                            setBrandSearch("")
                                                                        }}
                                                                    >
                                      <Check
                                        className={cn(
                                          "mr-2 h-4 w-4",
                                          field.value?.toString() ===
                                            brand.id.toString()
                                            ? "opacity-100"
                                            : "opacity-0",
                                        )}
                                      />
                                      {brand.name}
                                    </CommandItem>
                                  ))}
                              </CommandGroup>
                            </CommandList>
                          </Command>
                        </ModalSafePopoverContent>
                      </ModalSafePopover>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="model"
                  render={({ field }) => {
                    const { value, onChange, ...rest } = field
                    return (
                      <FormItem>
                        <FormLabel>Modelo</FormLabel>
                        <FormControl>
                          <Input
                                                    placeholder="Modelo"
                                                    className="rounded-full uppercase"
                                                    {...rest}
                                                    value={value ?? ""}
                                                    onChange={(e) => onChange(e.target.value.toUpperCase())}
                                                />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />

                <FormField
                  control={form.control}
                  name="nextArrivalDate"
                  render={({ field }) => {
                    const currentValue =
                                        typeof field.value === "string"
                                            ? field.value.slice(0, 10)
                                            : ""

                    return (
                      <FormItem>
                        <FormLabel>Próxima llegada</FormLabel>
                        <FormControl>
                          <Input
                                                    type="date"
                                                    className="rounded-full"
                                                    value={currentValue}
                                                    onChange={(e) => field.onChange(e.target.value || null)}
                                                />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
              </div>

              {/* Fila 4: Precio Compra + Precio Venta */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="purchasePrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Precio de Compra *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="rounded-full"
                          {...field}
                          value={field.value || ""}
                          onChange={(e) => {
                            const value =
                              e.target.value === ""
                                ? 0
                                : parseFloat(e.target.value);
                            field.onChange(isNaN(value) ? 0 : value);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="salePrice"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Precio de Instalador *</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          step="0.01"
                          placeholder="0.00"
                          className="rounded-full"
                          {...field}
                          value={field.value || ""}
                          onChange={(e) => {
                            const value =
                              e.target.value === ""
                                ? 0
                                : parseFloat(e.target.value);
                            field.onChange(isNaN(value) ? 0 : value);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="customer-price-preview"
                  className="text-sm font-medium"
                >
                  Precio de Cliente (calculado)
                </label>
                <Input
                  id="customer-price-preview"
                  readOnly
                  value={
                    priceMultiplier !== null
                      ? calculateCustomerPrice(
                          form.watch("salePrice") || 0,
                          priceMultiplier,
                        ).toFixed(2)
                      : ""
                  }
                  placeholder="Cargando configuración..."
                />
                <p className="text-xs text-muted-foreground">
                  Precio de instalador × {priceMultiplier ?? "…"}. Cambia el
                  multiplicador en Configuraciones → Precios.
                </p>
              </div>

              {/* Fila 5: Stock Mínimo + Proveedor */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="minimumStock"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Stock Mínimo</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          placeholder="0"
                          className="rounded-full"
                          {...field}
                          value={field.value || ""}
                          onChange={(e) => {
                            const value =
                              e.target.value === ""
                                ? 0
                                : parseInt(e.target.value);
                            field.onChange(isNaN(value) ? 0 : value);
                          }}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="supplierId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Proveedor (opcional)</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value?.toString() || "none"}>
                        <FormControl>
                          <SelectTrigger className="h-10 rounded-full w-full">
                            <SelectValue placeholder="Seleccionar proveedor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="none">Ninguno</SelectItem>
                          {suppliers.map((s) => (
                            <SelectItem key={s.id} value={s.id.toString()}>
                              {s.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Descripción como lista */}
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between">
                    <FormLabel>Descripción</FormLabel>
                    <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={suggestFeaturesWithAi}
                                        disabled={isSuggestingFeatures}
                                        className="h-8 px-3 text-xs"
                                    >
                      <Sparkles className="h-3 w-3 mr-1" />
                      {isSuggestingFeatures ? "Generando..." : "Sugerir con IA"}
                    </Button>
                  </div>
                  <FormControl>
                    <DescriptionListEditor
                                        value={field.value ?? ""}
                                        onChange={field.onChange}
                                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Imágenes - debajo de descripción, ancho completo */}
            <FormField
              control={form.control}
              name="photos"
              render={() => (
                <FormItem>
                  <FormLabel>Imágenes del producto</FormLabel>
                  <FormControl>
                    <div className="flex flex-col gap-3">
                      <div className="rounded-xl border bg-card p-3 space-y-3">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div>
                            <p className="text-sm font-semibold flex items-center gap-2">
                              <Sparkles className="h-4 w-4 text-purple-500" />
                              Sugerencias de imagen con IA
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Busca imagenes reales del producto y te deja
                              importar desde 1 imagen al catalogo.
                            </p>
                          </div>
                          <Button
                                                    type="button"
                                                    variant="outline"
                                                    className="rounded-full"
                                                    onClick={suggestImagesWithAi}
                                                    disabled={isSuggestingImages || isImportingSuggestedImages}
                                                >
                            {isSuggestingImages ? (
                              <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Buscando...
                              </>
                            ) : (
                              <>
                                <Sparkles className="mr-2 h-4 w-4" />
                                Sugerir imágenes
                              </>
                            )}
                          </Button>
                        </div>

                        {suggestedImageQueries.length > 0 ? (
                          <div className="flex flex-wrap gap-2">
                            {suggestedImageQueries.map((query) => (
                              <span key={query} className="rounded-full border px-2.5 py-1 text-[11px] text-muted-foreground">
                                {query}
                              </span>
                            ))}
                          </div>
                        ) : null}

                        {suggestedImages.length > 0 ? (
                          <div className="space-y-3">
                            <div className="flex items-center justify-between gap-3 flex-wrap">
                              <p className="text-xs text-muted-foreground">
                                {selectedSuggestedImageUrls.size}{" "}
                                seleccionada(s). Elige al menos 1 para
                                importarlas.
                              </p>
                              <Button
                                type="button"
                                className="rounded-full"
                                onClick={importSelectedSuggestedImages}
                                disabled={
                                  isImportingSuggestedImages ||
                                  selectedSuggestedImageUrls.size < 1
                                }
                              >
                                {isImportingSuggestedImages ? (
                                  <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Importando...
                                  </>
                                ) : (
                                  <>
                                    <Download className="mr-2 h-4 w-4" />
                                    Importar seleccionadas
                                  </>
                                )}
                              </Button>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                              {suggestedImages.map((item) => {
                                const selected = selectedSuggestedImageUrls.has(item.imageUrl)
                                return (
                                  <div
                                                                    key={item.id}
                                                                    className={`rounded-lg border p-2 space-y-2 cursor-pointer transition-colors ${selected ? "border-primary ring-1 ring-primary/30 bg-primary/5" : "border-border hover:border-primary/40"}`}
                                                                    onClick={() => toggleSuggestedImage(item.imageUrl)}
                                                                >
                                    <div className="aspect-square rounded-md overflow-hidden bg-muted">
                                      <img
                                                                            src={item.thumbnailUrl}
                                                                            alt={item.title}
                                                                            width={320}
                                                                            height={320}
                                                                            className="h-full w-full object-cover"
                                                                        />
                                    </div>
                                    <div className="space-y-1">
                                      <p className="text-xs font-medium line-clamp-2 min-h-[2.5rem]">
                                        {item.title}
                                      </p>
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] text-muted-foreground truncate">
                                          {item.sourceDomain}
                                        </span>
                                        <a
                                                                                href={item.sourcePage}
                                                                                target="_blank"
                                                                                rel="noreferrer"
                                                                                onClick={(event) => event.stopPropagation()}
                                                                                className="text-muted-foreground hover:text-foreground"
                                                                                aria-label={`Abrir fuente de ${item.title}`}
                                                                            >
                                          <ExternalLink className="h-3.5 w-3.5" />
                                        </a>
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                                                                item.matchLabel === "high"
                                                                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                                                                    : item.matchLabel === "medium"
                                                                                        ? "bg-amber-50 text-amber-700 border border-amber-200"
                                                                                        : "bg-slate-100 text-slate-600 border border-slate-200"
                                                                            }`}>
                                          Match {item.matchLabel}
                                        </span>
                                        <span className="rounded-full px-2 py-0.5 text-[10px] border bg-muted/40 text-muted-foreground">
                                          Score {item.totalScore}
                                        </span>
                                      </div>
                                      {item.reasons.length > 0 && (
                                        <p className="text-[10px] text-muted-foreground line-clamp-2">
                                          {item.reasons.join(" · ")}
                                        </p>
                                      )}
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[10px] text-muted-foreground truncate">
                                          {item.query}
                                        </span>
                                        <span className={`text-[10px] font-medium ${selected ? "text-primary" : "text-muted-foreground"}`}>
                                          {selected ? "Seleccionada" : "Elegir"}
                                        </span>
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ) : null}
                      </div>

                      <div className="rounded-xl border bg-card p-3 space-y-3">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div>
                            <p className="text-sm font-semibold flex items-center gap-2">
                              <FolderOpen className="h-4 w-4 text-amber-500" />
                              Imagenes asociadas en carpeta local
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              Muestra solo las imagenes de este producto que
                              existen en `public/img/products`.
                            </p>
                          </div>
                        </div>

                        {isLoadingLibrary ? (
                          <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Cargando imagenes locales...
                          </div>
                        ) : associatedLibraryAssets.length === 0 ? (
                          <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                            Este producto no tiene imagenes asociadas
                            disponibles en `public/img/products`.
                          </div>
                        ) : (
                          <ScrollArea className="max-h-72">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pr-3">
                              {associatedLibraryAssets.map((asset) => {
                                const isSelected = currentPhotos.includes(asset.path)
                                return (
                                  <div
                                                                    key={asset.path}
                                                                    className={`rounded-lg border p-2 space-y-2 transition-colors ${
                                                                        isSelected
                                                                            ? "border-primary ring-1 ring-primary/30 bg-primary/5"
                                                                            : "border-border"
                                                                    }`}
                                                                >
                                    <div className="aspect-square rounded-md overflow-hidden bg-muted flex items-center justify-center">
                                      <img
                                                                            src={resolveRenderedImageSrc(asset.path, uploadedPhotoPreviews) ?? asset.path}
                                                                            alt={asset.name}
                                                                            width={320}
                                                                            height={320}
                                                                            className="w-full h-full object-cover"
                                                                            onError={(event) =>
                                                                                handleRenderedImageError(event, asset.path, uploadedPhotoPreviews)
                                                                            }
                                                                        />
                                    </div>
                                    <div className="space-y-2">
                                      <p className="text-[11px] text-muted-foreground truncate">
                                        {asset.name}
                                      </p>
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] text-muted-foreground truncate">
                                          {isSelected
                                            ? "Asociada al producto"
                                            : "Disponible"}
                                        </span>
                                        {currentPrimaryPhoto === asset.path && (
                                                                                <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                                                                            )}
                                      </div>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </ScrollArea>
                        )}
                      </div>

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
                                                    await uploadFiles(files)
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
                                                            await uploadFiles(files)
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
                          <button type="button" className="inline-flex items-center justify-center gap-2 px-3 py-2 bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors text-sm font-medium" onClick={addPhotoFromUrl}>
                            <Link2 className="h-4 w-4" />
                            Agregar
                          </button>
                        </div>
                      </div>

                      <div className="w-full aspect-square max-w-[200px] self-center bg-muted rounded-xl border flex items-center justify-center overflow-hidden">
                        {currentPrimaryPhoto ? (
                                                <img
                                                    src={resolveRenderedImageSrc(currentPrimaryPhoto, uploadedPhotoPreviews) ?? currentPrimaryPhoto}
                                                    alt="Imagen principal"
                                                    width={400}
                                                    height={400}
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
                                  <img
                                                                    src={resolveRenderedImageSrc(image, uploadedPhotoPreviews) ?? image}
                                                                    alt={`Imagen ${index + 1}`}
                                                                    width={320}
                                                                    height={320}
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
                                      <button type="button" className="flex-1 text-xs px-2 py-1.5 rounded-md bg-primary text-primary-foreground hover:bg-primary/90" onClick={() => setPrimaryPhoto(image)}>
                                        Principal
                                      </button>
                                    )}
                                    <button type="button" className="flex-1 text-xs px-2 py-1.5 rounded-md bg-red-50 text-red-600 hover:bg-red-100 border border-red-200" onClick={() => removePhoto(image)}>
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
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </form>
        </Form>
      </div>
    </ModalLayout>
  );
}
