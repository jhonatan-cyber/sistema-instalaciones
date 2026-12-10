"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import NextImage from "next/image"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  AlertCircle,
  CheckCircle2,
  FolderOpen,
  Image as ImageIcon,
  Link2,
  Loader2,
  Tag,
  Upload,
  X,
} from "lucide-react"
import { toast } from "sonner"

import { apiFetchJson } from "@/lib/api-config"
import { toPublicUploadPath } from "@/lib/upload-paths"
import type { Brand } from "@/lib/types"
import { BrandSchema, type BrandInput } from "@/modules/brands/application/validations/brand"
import { Button } from "@/components/ui/button"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { ModalLayout } from "@/components/ui/modal-layout"
import { ScrollArea } from "@/components/ui/scroll-area"

interface BrandFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  brand?: Brand | null
  onSuccess: (brand: Brand) => void
}

interface BrandAssetOption {
  name: string
  path: string
}

export function BrandFormDialog({
  open,
  onOpenChange,
  brand,
  onSuccess,
}: BrandFormDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [logoPreview, setLogoPreview] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [logoMode, setLogoMode] = useState<"upload" | "library" | "url">("upload")
  const [logoUrl, setLogoUrl] = useState("")
  const [isDragging, setIsDragging] = useState(false)
  const [libraryAssets, setLibraryAssets] = useState<BrandAssetOption[]>([])
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const urlInputRef = useRef<HTMLInputElement>(null)

  const form = useForm<BrandInput>({
    resolver: zodResolver(BrandSchema),
    defaultValues: {
      name: "",
      logo: null,
    },
  })

  useEffect(() => {
    if (brand) {
      const logoPath = toPublicUploadPath(brand.logo) ?? brand.logo
      form.reset({
        name: brand.name,
        logo: logoPath || null,
      })
      setLogoPreview(logoPath ?? null)
      if (logoPath && logoPath.startsWith("http")) {
        setLogoMode("url")
        setLogoUrl(logoPath)
      } else if (logoPath?.startsWith("/img/brands/")) {
        setLogoMode("library")
      } else {
        setLogoMode("upload")
      }
    } else {
      form.reset({
        name: "",
        logo: null,
      })
      setLogoPreview(null)
      setLogoUrl("")
      setLogoMode("upload")
    }

  }, [brand, form, open])

  useEffect(() => {
    if (!open) return

    let ignore = false

    async function loadLibraryAssets() {
      try {
        setIsLoadingLibrary(true)
        const response = await apiFetchJson<{ data: BrandAssetOption[] }>("/api/brands/assets")
        if (!ignore) {
          setLibraryAssets(response.data ?? [])
        }
      } catch (error) {
        if (!ignore) {
          toast.error("No se pudo cargar la carpeta de logos", {
            description: error instanceof Error ? error.message : String(error),
          })
        }
      } finally {
        if (!ignore) {
          setIsLoadingLibrary(false)
        }
      }
    }

    loadLibraryAssets()

    return () => {
      ignore = true
    }
  }, [open])

  async function handleLogoUpload(file: File) {
    try {
      setIsUploading(true)
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/uploads/brand-logo", {
        method: "POST",
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || "Error al subir el logo")
      }

      const data = await response.json()
      setLogoPreview(data.path)
      setLogoMode("library")
      form.setValue("logo", data.path, { shouldDirty: true, shouldValidate: true })
      setLibraryAssets((current) => {
        if (current.some((asset) => asset.path === data.path)) return current
        return [{ name: data.path.split("/").pop() ?? "logo.webp", path: data.path }, ...current]
      })
      toast.success("Logo subido exitosamente")
    } catch (error) {
      toast.error("Error al subir el logo", {
        description: error instanceof Error ? error.message : String(error),
      })
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) {
      handleLogoUpload(file)
    }
  }

  function handleRemoveLogo() {
    setLogoPreview(null)
    setLogoUrl("")
    form.setValue("logo", null, { shouldDirty: true, shouldValidate: true })
  }

  function handleLibrarySelect(assetPath: string) {
    setLogoPreview(assetPath)
    setLogoUrl("")
    setLogoMode("library")
    form.setValue("logo", assetPath, { shouldDirty: true, shouldValidate: true })
    toast.success("Logo seleccionado desde la carpeta de marcas")
  }

  function handleUrlSubmit() {
    if (!logoUrl.trim()) return

    try {
      new URL(logoUrl)
      setLogoPreview(logoUrl.trim())
      setLogoMode("url")
      form.setValue("logo", logoUrl.trim(), { shouldDirty: true, shouldValidate: true })
      toast.success("URL del logo guardada")
    } catch {
      toast.error("URL invalida", {
        description: "Por favor ingresa una URL valida",
      })
    }
  }

  const handleDragEnter = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragging(false)

    const files = e.dataTransfer.files
    if (files && files.length > 0) {
      const file = files[0]
      if (file.type.startsWith("image/")) {
        handleLogoUpload(file)
      } else {
        toast.error("Tipo de archivo no valido", {
          description: "Por favor sube una imagen",
        })
      }
    }
  }, [])


  async function onSubmit(data: BrandInput) {
    try {
      setIsSubmitting(true)

      const url = brand ? `/api/brands/${brand.id}` : "/api/brands"
      const method = brand ? "PUT" : "POST"

      const savedBrand = await apiFetchJson<Brand>(url, {
        method,
        body: JSON.stringify(data),
      })

      toast.success(
        brand ? "Marca actualizada exitosamente" : "Marca creada exitosamente",
        {
          description: data.name,
          icon: <CheckCircle2 className="h-5 w-5" />,
        },
      )

      onSuccess(savedBrand)
      onOpenChange(false)
      form.reset()
} catch (error) {
      toast.error("Error al guardar marca", {
        description: error instanceof Error ? error.message : String(error),
        icon: <AlertCircle className="h-5 w-5" />,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  const isEditMode = Boolean(brand)
  const formId = "brand-form"

  return (
    <ModalLayout
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? "Editar Marca" : "Nueva Marca"}
      description={
        isEditMode
          ? "Modifica la informacion de la marca"
          : "Completa el formulario para agregar una nueva marca"
      }
      icon={<Tag className="h-5 w-5" />}
      formId={formId}
      maxWidth="auto"
      height="auto"
      headerStyle="gradient"
      headerColor="primary"
      footerStyle="centered"
      scrollable
      isSubmitting={isSubmitting}
      submitLabel={isEditMode ? "Actualizar" : "Crear"}
      cancelLabel="Cancelar"
      onCancel={() => onOpenChange(false)}
    >
      <Form {...form}>
        <form
          id={formId}
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-4"
        >
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Nombre *</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Nombre de la marca"
                    className="h-10 rounded-full"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="logo"
            render={() => (
              <FormItem>
                <FormLabel>Logo</FormLabel>
                <FormControl>
                  <div className="space-y-3">`n                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant={logoMode === "upload" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setLogoMode("upload")}
                        className="gap-1"
                      >
                        <Upload className="h-4 w-4" />
                        Subir
                      </Button>
                      <Button
                        type="button"
                        variant={logoMode === "library" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setLogoMode("library")}
                        className="gap-1"
                      >
                        <FolderOpen className="h-4 w-4" />
                        Carpeta
                      </Button>
                      <Button
                        type="button"
                        variant={logoMode === "url" ? "default" : "outline"}
                        size="sm"
                        onClick={() => setLogoMode("url")}
                        className="gap-1"
                      >
                        <Link2 className="h-4 w-4" />
                        URL
                      </Button>
                    </div>

                    {logoMode === "upload" && (
                      <div
                        className={`relative w-full h-32 border-2 border-dashed rounded-lg transition-colors cursor-pointer ${
                          isDragging
                            ? "border-primary bg-primary/5"
                            : "border-muted-foreground/25 hover:border-primary/50"
                        }`}
                        onClick={() => fileInputRef.current?.click()}
                        onDragEnter={handleDragEnter}
                        onDragLeave={handleDragLeave}
                        onDragOver={handleDragOver}
                        onDrop={handleDrop}
                      >
                        {isUploading ? (
                          <div className="flex items-center justify-center h-full">
                            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                          </div>
                        ) : logoPreview ? (
                          <>
                            <NextImage
                              src={logoPreview}
                              alt="Logo preview"
                              width={400}
                              height={400}
                              unoptimized
                              className="h-full w-full object-contain p-2"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              aria-label="Quitar logo"
                              className="absolute top-1 right-1 h-6 w-6"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleRemoveLogo()
                              }}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </>
                        ) : (
                          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
                            <ImageIcon className="h-8 w-8 mb-1" />
                            <span className="text-sm">Arrastra una imagen o haz clic</span>
                            <span className="text-xs">PNG, JPEG, WebP o SVG</span>
                          </div>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          onChange={handleFileChange}
                          className="hidden"
                          disabled={isUploading}
                        />
                      </div>
                    )}

                    {logoMode === "library" && (
                      <div className="rounded-2xl border border-border/60 bg-muted/20 p-4">
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-medium">Imagenes en `public/img/brands`</p>
                            <p className="text-xs text-muted-foreground">
                              Selecciona un logo existente de la carpeta de marcas.
                            </p>
                          </div>
                          {logoPreview ? (
                            <Button type="button" variant="ghost" size="sm" onClick={handleRemoveLogo}>
                              Limpiar
                            </Button>
                          ) : null}
                        </div>

                        {isLoadingLibrary ? (
                          <div className="flex h-32 items-center justify-center">
                            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                          </div>
                        ) : libraryAssets.length === 0 ? (
                          <div className="rounded-xl border border-dashed border-border/60 p-6 text-center text-sm text-muted-foreground">
                            No hay imagenes disponibles en `public/img/brands`.
                          </div>
                        ) : (
                          <ScrollArea className="max-h-72">
                            <div className="grid grid-cols-2 gap-3 pr-3 md:grid-cols-3">
                              {libraryAssets.map((asset) => {
                                const isSelected = logoPreview === asset.path
                                return (
                                  <button
                                    key={asset.path}
                                    type="button"
                                    onClick={() => handleLibrarySelect(asset.path)}
                                    className={`group overflow-hidden rounded-2xl border p-2 text-left transition ${
                                      isSelected
                                        ? "border-primary bg-primary/5 shadow-sm"
                                        : "border-border/60 bg-background hover:border-primary/40"
                                    }`}
                                  >
                                    <div className="relative mb-2 aspect-square overflow-hidden rounded-xl bg-muted/30">
                                      <NextImage
                                        src={asset.path}
                                        alt={asset.name}
                                        width={400}
                                        height={400}
                                        className="h-full w-full object-contain p-2"
                                      />
                                    </div>
                                    <p className="truncate text-xs text-muted-foreground">{asset.name}</p>
                                  </button>
                                )
                              })}
                            </div>
                          </ScrollArea>
                        )}
                      </div>
                    )}

                    {logoMode === "url" && (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <Input
                            ref={urlInputRef}
                            placeholder="https://ejemplo.com/logo.png"
                            value={logoUrl}
                            onChange={(e) => setLogoUrl(e.target.value)}
                            className="h-10 rounded-full"
                          />
                          <Button
                            type="button"
                            onClick={handleUrlSubmit}
                            variant="outline"
                            size="sm"
                          >
                            Agregar
                          </Button>
                        </div>
                        {logoPreview ? (
                          <div className="relative w-32 h-32 border-2 border-dashed border-muted-foreground/25 rounded-lg overflow-hidden">
                            <NextImage
                              src={logoPreview}
                              alt="Logo preview"
                              width={400}
                              height={400}
                              unoptimized
                              className="h-full w-full object-contain p-2"
                            />
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon"
                              aria-label="Quitar logo"
                              className="absolute top-1 right-1 h-6 w-6"
                              onClick={handleRemoveLogo}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        ) : null}
                      </div>
                    )}

                    <p className="text-xs text-muted-foreground">
                      Puedes subir una imagen nueva, elegir una de `public/img/brands` o usar una URL.
                    </p>
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </ModalLayout>
  )
}


