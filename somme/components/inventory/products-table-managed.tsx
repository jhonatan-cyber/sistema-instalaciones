"use client"

import { useState } from "react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Pencil,
  Trash2,
  Eye,
  ScrollText,
  Power,
  PowerOff,
  MoreHorizontal,
} from "lucide-react";
import { formatCurrency } from "@/lib/format-utils"
import type { Product } from "@/lib/types"
import { ProductImage } from "@/components/ui/product-image"
import { ProductGalleryDialog } from "./product-gallery-dialog"

function dedupeBranchProducts(branchProducts: Product[]) {
    const byBranch = new Map<string, Product>()

    for (const branchProduct of branchProducts) {
        const key = branchProduct.branchId ?? branchProduct.branchName ?? branchProduct.id
        const current = byBranch.get(key)
        if (!current) {
            byBranch.set(key, branchProduct)
            continue
        }

        const candidateScore =
            (branchProduct.active ? 1000 : 0) +
            (Number.isFinite(branchProduct.stock) ? branchProduct.stock : 0)
        const currentScore =
            (current.active ? 1000 : 0) +
            (Number.isFinite(current.stock) ? current.stock : 0)

        if (candidateScore >= currentScore) {
            byBranch.set(key, branchProduct)
        }
    }

    return Array.from(byBranch.values())
}

interface ProductsTableProps {
    products: Product[]
    isLoading?: boolean
    emptyMessage?: string
    onEdit: (product: Product) => void
    onDelete: (product: Product) => void
    onToggleActive?: (product: Product, nextActive: boolean, branchId?: string | null) => void
    onViewDetails?: (product: Product) => void
    onViewKardex?: (product: Product) => void
    onStockEntry?: (product: Product, branchId?: string) => void
    canEdit?: boolean
    canDelete?: boolean
    canToggleStatus?: boolean
    canViewDetails?: boolean
    isAdmin?: boolean
}

export function ProductsTable({
    products,
    isLoading = false,
    emptyMessage = "No se encontraron productos",
    onEdit,
    onDelete,
    onToggleActive,
    onViewDetails,
    onViewKardex,
    onStockEntry,
    canEdit = true,
    canDelete = true,
    canToggleStatus = true,
    canViewDetails = true,
    isAdmin = false,
}: ProductsTableProps) {
  const [galleryOpen, setGalleryOpen] = useState(false)
  const [galleryIndex, setGalleryIndex] = useState(0)
  const [galleryImages, setGalleryImages] = useState<string[]>([])
  const [galleryTitle, setGalleryTitle] = useState("")

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Foto</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Marca</TableHead>
              <TableHead>Proveedor</TableHead>
              <TableHead>Sucursales</TableHead>
              {isAdmin && (
                <TableHead className="text-right">Precio Compra</TableHead>
              )}
              <TableHead className="text-right">P. Instalador</TableHead>
              <TableHead className="text-right">P. Cliente</TableHead>
              <TableHead className="text-right">Stock Total</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={isAdmin ? 12 : 11}
                  className="text-center py-8"
                >
                  Cargando...
                </TableCell>
              </TableRow>
            ) : products.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={isAdmin ? 12 : 11}
                  className="text-center py-8 text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              products.map((product) => {
                const branchProducts = dedupeBranchProducts(product.branchProducts ?? [])
                const primaryProduct = branchProducts[0] ?? product
                const totalStock = product.totalStock ?? product.stock

                return (
                  <TableRow key={product.id} className="align-top hover:bg-muted/5">
                    <TableCell>
                      <button
                        type="button"
                        className="relative h-10 w-10 overflow-hidden rounded"
                        aria-label={`Ver imágenes de ${product.name}`}
                        disabled={!product.photo && (product.photos?.length ?? 0) === 0}
                        onClick={() => {
                          const images = Array.from(
                            new Set(
                              [product.photo, ...(product.photos ?? [])].filter(
                                (value): value is string => Boolean(value && value.trim()),
                              ),
                            ),
                          );
                          if (images.length === 0) return
                          setGalleryImages(images)
                          setGalleryTitle(product.name)
                          setGalleryIndex(0)
                          setGalleryOpen(true)
                        }}
                      >
                        <ProductImage
                                                    src={product.photo || product.photos?.[0]}
                                                    alt={product.name}
                                                    className="h-10 w-10 rounded object-cover"
                                                    fallbackClassName="h-10 w-10 rounded"
                                                />
                        {(product.photos?.length ?? 0) > 1 && (
                          <span className="absolute -right-1 -top-1 rounded-full bg-black/70 px-1 text-[9px] text-white">
                            {(product.photos?.length ?? 0) +
                              (product.photo ? 1 : 0)}
                          </span>
                        )}
                      </button>
                    </TableCell>

                    <TableCell className="max-w-[280px] whitespace-normal break-words py-4 font-medium leading-tight">
                      <div className="flex flex-col gap-1.5">
                        <span>{product.name}</span>
                        {(product.category || product.subcategory) && (
                          <div className="flex flex-wrap gap-1">
                            {product.category && (
                              <span className="inline-flex items-center rounded-md bg-blue-50 dark:bg-blue-900/20 px-2 py-0.5 text-[10px] font-medium text-blue-700 dark:text-blue-300 ring-1 ring-inset ring-blue-700/10">
                                {product.category.name}
                              </span>
                            )}
                            {product.subcategory && (
                              <span className="inline-flex items-center rounded-md bg-purple-50 dark:bg-purple-900/20 px-2 py-0.5 text-[10px] font-medium text-purple-700 dark:text-purple-300 ring-1 ring-inset ring-purple-700/10">
                                {product.subcategory.name}
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-sm font-medium text-foreground">
                      {product.brand ? (
                        <span className="inline-flex items-center rounded-md bg-amber-50 dark:bg-amber-900/20 px-2 py-1 text-xs font-semibold text-amber-700 dark:text-amber-400 ring-1 ring-inset ring-amber-600/20">
                          {product.brand}
                        </span>
                      ) : (
                                                <span className="text-muted-foreground">-</span>
                                            )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {product.supplier?.name ?? "-"}
                    </TableCell>
                    <TableCell className="max-w-[300px] py-3">
                      <div className="flex flex-wrap gap-2">
                        {branchProducts.length > 0 ? (
                          branchProducts.map((branchProduct) => (
                            <div
                              key={branchProduct.id}
                              className={`flex items-center overflow-hidden rounded-full border transition-all duration-200 shadow-sm ${
                                !branchProduct.active
                                  ? "border-red-200 bg-red-50/30 text-red-700 opacity-75 grayscale-[0.2] border-dashed dark:border-red-900 dark:bg-red-950/20 dark:text-red-300"
                                  : branchProduct.stock > 0
                                    ? branchProduct.stock <=
                                      branchProduct.minimumStock
                                      ? "border-amber-500/40 bg-amber-500/5 text-amber-600 dark:text-amber-400"
                                      : "border-emerald-500/40 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 font-medium"
                                    : "border-slate-300/40 bg-slate-500/5 text-slate-500 dark:text-slate-400"
                              } text-[10px]`}
                            >
                              {/* Lado Izquierdo: Estado/Activación */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            if (onToggleActive && canToggleStatus) {
                                                                                onToggleActive(primaryProduct, !branchProduct.active, branchProduct.branchId);
                                                                            }
                                                                        }}
                                                                        className={`flex items-center px-2.5 py-1 transition-colors ${
                                                                            canToggleStatus 
                                                                                ? "cursor-pointer hover:bg-black/5 active:bg-black/10" 
                                                                                : "cursor-default"
                                                                        } ${!branchProduct.active ? "line-through decoration-red-400/50" : ""}`}
                                                                        disabled={!canToggleStatus}
                                                                        aria-label={`${branchProduct.active ? "Desactivar" : "Activar"} ${product.name} en ${branchProduct.branchName ?? "sucursal"}`}
                                                                    >
                                    <span className="font-bold tracking-tight uppercase">
                                      {branchProduct.branchName ?? "S/N"}
                                    </span>
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="bg-slate-950 text-slate-50 border-slate-800 p-2.5 shadow-xl max-w-[180px]">
                                  <div className="flex flex-col gap-1.5 text-[11px]">
                                    <div className="flex items-center gap-2 border-b border-white/10 pb-1.5 mb-1">
                                      <span className={`h-2 w-2 rounded-full shadow-[0_0_8px] ${branchProduct.active ? "bg-emerald-400 shadow-emerald-400/50" : "bg-red-500 shadow-red-500/50"}`} />
                                      <span className="font-bold tracking-wide uppercase">
                                        {branchProduct.active
                                          ? "Sucursal Activa"
                                          : "Desactivado"}
                                      </span>
                                    </div>
                                    {canToggleStatus && (
                                      <div className="text-cyan-400 font-semibold leading-tight">
                                        <span className="mr-1">👉</span> Haz
                                        clic para{" "}
                                        {branchProduct.active
                                          ? "desactivar"
                                          : "activar"}
                                      </div>
                                    )}
                                    <div className="text-slate-400 text-[10px] leading-relaxed italic">
                                      Gestión de visibilidad en{" "}
                                      {branchProduct.branchName}
                                    </div>
                                  </div>
                                </TooltipContent>
                              </Tooltip>

                              {/* Separador */}
                              <div
                                className={`h-4 w-[1px] ${
                                  !branchProduct.active
                                    ? "bg-red-200/50"
                                    : "bg-current opacity-20"
                                }`}
                              />

                              {/* Lado Derecho: Stock/Ingreso */}
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                                                        type="button"
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            if (onStockEntry) {
                                                                                onStockEntry(primaryProduct, branchProduct.branchId || undefined);
                                                                            }
                                                                        }}
                                                                        className={`flex items-center px-2 py-1 transition-all ${
                                                                            onStockEntry 
                                                                                ? "cursor-pointer hover:bg-black/5 active:bg-black/10" 
                                                                                : "cursor-default"
                                                                        }`}
                                                                        disabled={!onStockEntry}
                                                                        aria-label={`Registrar entrada de ${product.name} en ${branchProduct.branchName ?? "sucursal"}`}
                                                                    >
                                    <span
                                      className={`flex h-4 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[9px] font-black transition-all ${
                                        !branchProduct.active
                                          ? "bg-slate-300 text-white"
                                          : branchProduct.stock > 0
                                            ? branchProduct.stock <=
                                              branchProduct.minimumStock
                                              ? "bg-amber-500 text-white shadow-sm"
                                              : "bg-emerald-500 text-white shadow-sm"
                                            : "bg-slate-400 text-white"
                                      }`}
                                    >
                                      {branchProduct.stock}
                                    </span>
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="bg-slate-950 text-slate-50 border-slate-800 p-2.5 shadow-xl">
                                  <div className="flex flex-col gap-1.5 text-[11px]">
                                    <div className="flex items-center gap-2 border-b border-white/10 pb-1.5 mb-1">
                                      <span className="text-slate-400 uppercase tracking-tighter font-bold">
                                        Resumen de Stock
                                      </span>
                                    </div>
                                    <div className="flex items-baseline gap-1">
                                      <span className="text-[13px] font-black text-white">
                                        {branchProduct.stock}
                                      </span>
                                      <span className="text-slate-400 text-[9px] uppercase">
                                        {branchProduct.unit} disponibles
                                      </span>
                                    </div>
                                    {onStockEntry && (
                                      <div className="text-cyan-400 font-semibold leading-tight mt-1">
                                        <span className="mr-1">➕</span> Haz
                                        clic para cargar stock
                                      </div>
                                    )}
                                    {branchProduct.stock <=
                                      branchProduct.minimumStock &&
                                      branchProduct.active && (
                                        <div className="bg-amber-500/20 text-amber-400 px-2 py-0.5 rounded text-[10px] font-bold border border-amber-500/30 text-center animate-pulse">
                                          ¡REPOSICIÓN NECESARIA!
                                        </div>
                                      )}
                                  </div>
                                </TooltipContent>
                              </Tooltip>
                            </div>
                          ))
                        ) : (
                          <span className="text-xs italic text-muted-foreground">
                            {product.branchName ?? "Sin stock"}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        {formatCurrency(product.purchasePrice)}
                      </TableCell>
                    )}
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(product.salePrice)}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {product.customerPrice !== undefined
                        ? formatCurrency(product.customerPrice)
                        : "—"}
                    </TableCell>
                    <TableCell className="text-right">
                      <span className="font-bold text-foreground">
                        {totalStock}
                      </span>
                      <span className="ml-1 text-xs text-muted-foreground">
                        {product.unit}
                      </span>
                    </TableCell>

                    <TableCell className="text-right">
                      {(onViewDetails && canViewDetails) || onViewKardex || canEdit || canDelete ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button type="button" variant="ghost" size="icon" className="rounded-full" aria-label={`Acciones de ${product.name}`}>
                              <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            {onViewDetails && canViewDetails && (
                              <DropdownMenuItem onSelect={() => onViewDetails(primaryProduct)}>
                                <Eye className="h-4 w-4" /> Ver detalles
                              </DropdownMenuItem>
                            )}
                            {onViewKardex && (
                              <DropdownMenuItem onSelect={() => onViewKardex(primaryProduct)}>
                                <ScrollText className="h-4 w-4" /> Ver kardex
                              </DropdownMenuItem>
                            )}
                            {canEdit && (
                              <DropdownMenuItem onSelect={() => onEdit(primaryProduct)}>
                                <Pencil className="h-4 w-4" /> Editar producto
                              </DropdownMenuItem>
                            )}
                            {canDelete && (
                              <>
                                {((onViewDetails && canViewDetails) || onViewKardex || canEdit) && <DropdownMenuSeparator />}
                                <DropdownMenuItem variant="destructive" onSelect={() => onDelete(primaryProduct)}>
                                  <Trash2 className="h-4 w-4" /> Eliminar producto
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : null}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <ProductGalleryDialog open={galleryOpen} onOpenChange={setGalleryOpen} title={galleryTitle} images={galleryImages} index={galleryIndex} onIndexChange={setGalleryIndex} />
    </div>
  );
}
