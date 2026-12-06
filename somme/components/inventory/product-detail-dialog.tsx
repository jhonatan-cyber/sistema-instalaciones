"use client"

import { useEffect, useMemo, useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import {
    Package,
    AlertTriangle,
    Building2,
    ShoppingCart,
    Zap,
    Calendar,
    Code2,
    ChevronLeft,
    ChevronRight,
} from "lucide-react"
import { ModalLayout, type ModalAction } from "@/components/ui/modal-layout"
import type { Product } from "@/lib/types"
import { formatDistanceToNow } from "date-fns"
import { es } from "date-fns/locale"
import { apiFetchJson } from "@/lib/api-config"
import { ProductImage } from "@/components/ui/product-image"
import { Button } from "@/components/ui/button"

interface ProductDetailDialogProps {
    open: boolean
    onOpenChange: (open: boolean) => void
    product: Product | null
}

export function ProductDetailDialog({
    open,
    onOpenChange,
    product,
}: ProductDetailDialogProps) {
  const [resolvedProduct, setResolvedProduct] = useState<Product | null>(product)
  const [isLoading, setIsLoading] = useState(false)
  const [imageIndex, setImageIndex] = useState(0)

  useEffect(() => {
        setResolvedProduct(product)
        setImageIndex(0)
    }, [product])

  useEffect(() => {
        async function fetchProductDetail() {
            if (!open || !product?.id) return

            try {
                setIsLoading(true)
                const productData = await apiFetchJson<Product>(`/api/products/${product.id}`)
                setResolvedProduct(productData)
            } catch (error) {
                setResolvedProduct(product)
            } finally {
                setIsLoading(false)
            }
        }

        void fetchProductDetail()
    }, [open, product])

  const currentProduct = resolvedProduct ?? product
  const productImages = useMemo(() => {
    if (!currentProduct) return []
    const allImages = [
      currentProduct.photo,
      ...(currentProduct.photos ?? []),
    ].filter((value): value is string => Boolean(value && value.trim()));
    return Array.from(new Set(allImages))
  }, [currentProduct]);
  const currentImage = productImages[imageIndex] ?? productImages[0] ?? null

  const branchProducts = currentProduct?.branchProducts ?? []
  const totalStock = currentProduct?.totalStock ?? currentProduct?.stock ?? 0
  const lowStockBranchCount = currentProduct?.lowStockBranchCount ?? 0
  const hasGroupedBranches = branchProducts.length > 0

  const stockStatus = useMemo(() => {
        if (!currentProduct) return false
        if (hasGroupedBranches) {
            return lowStockBranchCount > 0
        }
        return currentProduct.stock <= currentProduct.minimumStock
    }, [currentProduct, hasGroupedBranches, lowStockBranchCount])

  const stockColor = stockStatus
        ? "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
        : "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"

  const actions: ModalAction[] = [
        {
            label: "Cerrar",
            onClick: () => onOpenChange(false),
            type: "button" as const,
            variant: "outline" as const,
            className: "rounded-full",
        },
    ]

  if (!currentProduct) return null

  return (
    <ModalLayout
            open={open}
            onOpenChange={onOpenChange}
            title={currentProduct.name}
            description={`Codigo: ${currentProduct.code}`}
            icon={<Package className="h-5 w-5" />}
            maxWidth="4xl"
            height="auto"
            headerStyle="gradient"
            headerColor="primary"
            footerStyle="centered"
            scrollable={true}
            actions={actions}
        >
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Badge variant={currentProduct.active ? "default" : "secondary"} className="text-sm">
            {currentProduct.active ? "Activo" : "Inactivo"}
          </Badge>
          <Badge className={stockColor}>
            Stock {stockStatus ? "Critico" : "Normal"}
          </Badge>
        </div>

        {stockStatus && (
          <Card className="border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/30">
            <CardContent className="pb-4 pt-4">
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-6 w-6 shrink-0 text-red-600 dark:text-red-400" />
                <div>
                  <p className="text-sm font-semibold text-red-900 dark:text-red-200">
                    Stock bajo - Requiere reabastecimiento
                  </p>
                  <p className="mt-1 text-xs text-red-700 dark:text-red-300">
                    {hasGroupedBranches
                      ? `${lowStockBranchCount} sucursal(es) estan por debajo del minimo.`
                      : `Stock actual: ${currentProduct.stock} ${currentProduct.unit || "unidades"} · Minimo requerido: ${currentProduct.minimumStock}`}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <Card className="border-blue-200 bg-linear-to-br from-blue-50 to-blue-100/50 dark:border-blue-900 dark:from-blue-950/30 dark:to-blue-900/20">
            <CardContent className="pb-4 pt-4">
              <p className="mb-1 text-xs font-medium text-blue-700 dark:text-blue-300">
                {hasGroupedBranches ? "Stock Total" : "Stock Disponible"}
              </p>
              <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">
                {totalStock}
              </p>
              <p className="mt-0.5 text-xs text-blue-600 dark:text-blue-400">
                {currentProduct.unit || "unidades"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pb-4 pt-4">
              <p className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <ShoppingCart className="h-3 w-3" />
                Precio Compra
              </p>
              <p className="text-xl font-bold">
                ${currentProduct.purchasePrice?.toFixed(2) || "0.00"}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pb-4 pt-4">
              <p className="mb-1 flex items-center gap-1 text-xs font-medium text-muted-foreground">
                <Zap className="h-3 w-3" />
                Precio Instalador
              </p>
              <p className="text-xl font-bold text-green-600 dark:text-green-400">
                ${currentProduct.salePrice?.toFixed(2) || "0.00"}
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Precio Cliente
              </p>
              <p className="text-xl font-bold">
                {currentProduct.customerPrice !== undefined
                  ? `$${currentProduct.customerPrice.toFixed(2)}`
                  : "—"}
              </p>
            </CardContent>
          </Card>
        </div>

        <Separator />

        <div>
          <h3 className="mb-3 text-sm font-semibold">Informacion General</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Codigo
              </p>
              <p className="font-mono text-sm font-semibold">
                {currentProduct.code}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Categoria
              </p>
              <p className="text-sm font-semibold">
                {currentProduct.category?.name || "N/A"}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Subcategoría
              </p>
              <p className="text-sm font-semibold">
                {currentProduct.subcategory?.name || "Sin subcategoría"}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Proveedor
              </p>
              <p className="text-sm font-semibold">
                {currentProduct.supplier?.name || "N/A"}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Unidad de Medida
              </p>
              <p className="text-sm font-semibold">
                {currentProduct.unit || "N/A"}
              </p>
            </div>

            {currentProduct.brand && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Marca
                </p>
                <p className="text-sm font-semibold">{currentProduct.brand}</p>
              </div>
            )}

            {currentProduct.model && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground">
                  Modelo
                </p>
                <p className="text-sm font-semibold uppercase">
                  {currentProduct.model}
                </p>
              </div>
            )}

            <div className="space-y-1">
              <p className="text-xs font-medium text-muted-foreground">
                Stock Minimo
              </p>
              <p className="text-sm font-semibold">
                {currentProduct.minimumStock}{" "}
                {currentProduct.unit || "unidades"}
              </p>
            </div>

            {hasGroupedBranches && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  Cobertura
                </p>
                <p className="text-sm font-semibold">
                  {currentProduct.branchCount} sucursal(es) ·{" "}
                  {currentProduct.activeBranchCount ?? 0} activas
                </p>
              </div>
            )}

            {!hasGroupedBranches && currentProduct.branchName && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <Building2 className="h-3 w-3" />
                  Sucursal
                </p>
                <p className="text-sm font-semibold">
                  {currentProduct.branchName}
                </p>
              </div>
            )}

            {currentProduct.nextArrivalDate && (
              <div className="space-y-1">
                <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Próxima llegada
                </p>
                <p className="text-sm font-semibold">
                  {new Date(currentProduct.nextArrivalDate).toLocaleDateString("es", {
                                        year: "numeric",
                                        month: "long",
                                        day: "numeric",
                                    })}
                </p>
              </div>
            )}
          </div>
        </div>

        {hasGroupedBranches && (
          <>
            <Separator />
            <div>
              <h3 className="mb-3 text-sm font-semibold">
                Inventario por sucursal
              </h3>
              <div className="space-y-2">
                {branchProducts.map((branchProduct) => {
                  const branchLowStock = branchProduct.stock <= branchProduct.minimumStock

                  return (
                    <Card key={branchProduct.id} className="border-muted">
                      <CardContent className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
                        <div className="space-y-1">
                          <p className="font-semibold">
                            {branchProduct.branchName ?? "Sin sucursal"}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            Stock: {branchProduct.stock} {branchProduct.unit}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant={branchProduct.active ? "default" : "secondary"}>
                            {branchProduct.active ? "Activa" : "Inactiva"}
                          </Badge>
                          <Badge
                            variant="outline"
                            className={
                              branchLowStock
                                ? "border-amber-300 text-amber-700"
                                : ""
                            }
                          >
                            {branchLowStock ? "Stock bajo" : "Stock normal"}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>
          </>
        )}

        {currentProduct.description && (
          <>
            <Separator />
            <div>
              <h3 className="mb-2 text-sm font-semibold">Descripción</h3>
              <ul className="space-y-1">
                {currentProduct.description
                  .split("\n")
                  .filter((l: string) => l.trim() !== "")
                  .map((item: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-muted-foreground">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-primary/60" />
                      {item}
                    </li>
                  ))}
              </ul>
            </div>
          </>
        )}

        {productImages.length > 0 && (
          <>
            <Separator />
            <div>
              <h3 className="mb-3 text-sm font-semibold">
                Imagenes del producto
              </h3>
              <div className="space-y-3">
                <div className="relative overflow-hidden rounded-lg border bg-muted">
                  <ProductImage
                                        src={currentImage}
                                        alt={`${currentProduct.name} ${imageIndex + 1}`}
                                        className="h-64 w-full object-contain"
                                        fallbackClassName="h-64 w-full"
                                        showLoadingState={false}
                                    />
                  {productImages.length > 1 && (
                    <>
                      <Button
                        type="button"
                        size="icon"
                        variant="secondary"
                        className="absolute left-2 top-1/2 -translate-y-1/2"
                        onClick={() =>
                          setImageIndex((prev) =>
                            prev === 0 ? productImages.length - 1 : prev - 1,
                          )
                        }
                        aria-label="Ver imagen anterior"
                      >
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="icon"
                        variant="secondary"
                        className="absolute right-2 top-1/2 -translate-y-1/2"
                        onClick={() =>
                          setImageIndex((prev) =>
                            prev === productImages.length - 1 ? 0 : prev + 1,
                          )
                        }
                        aria-label="Ver imagen siguiente"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
                {productImages.length > 1 && (
                  <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                    {productImages.map((image, index) => (
                      <button
                                                key={`${image}-${index}`}
                                                type="button"
                                                className={`overflow-hidden rounded-md border bg-muted ${index === imageIndex ? "ring-2 ring-primary" : ""}`}
                                                onClick={() => setImageIndex(index)}
                                                aria-label={`Ver imagen ${index + 1} de ${currentProduct.name}`}
                                            >
                        <ProductImage
                                                    src={image}
                                                    alt={`${currentProduct.name} ${index + 1}`}
                                                    className="h-20 w-full object-cover"
                                                    fallbackClassName="h-20 w-full"
                                                    showLoadingState={false}
                                                />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        <Separator />

        <div className="rounded-lg bg-muted/50 p-4 dark:bg-muted/20">
          <div className="grid grid-cols-1 gap-4 text-xs md:grid-cols-2">
            <div className="space-y-1">
              <p className="flex items-center gap-1 font-medium text-muted-foreground">
                <Calendar className="h-3 w-3" />
                Fecha de creacion
              </p>
              <p className="text-foreground">
                {formatDistanceToNow(new Date(currentProduct.createdAt), {
                                    locale: es,
                                    addSuffix: true,
                                })}
              </p>
            </div>
            <div className="space-y-1">
              <p className="flex items-center gap-1 font-medium text-muted-foreground">
                <Code2 className="h-3 w-3" />
                ID del producto
              </p>
              <p className="font-mono text-foreground">{currentProduct.id}</p>
            </div>
            <div className="space-y-1">
              <p className="font-medium text-muted-foreground">
                Registrado por
              </p>
              <p className="text-foreground">
                {currentProduct.createdByName || "No disponible"}
              </p>
            </div>
          </div>
        </div>

        {isLoading && (
          <p className="text-center text-xs text-muted-foreground">
            Actualizando detalle...
          </p>
        )}
      </div>
    </ModalLayout>
  );
}
