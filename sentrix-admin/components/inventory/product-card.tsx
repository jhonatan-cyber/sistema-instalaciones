"use client";

import { useMemo, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Package,
    MoreVertical,
    Pencil,
    Trash2,
    AlertTriangle,
    Eye,
    Power,
    PowerOff,
    ArrowDownToLine,
    Images,
    ScrollText,
} from "lucide-react";
import type { Product } from "@/lib/types";
import { ProductImage } from "@/components/ui/product-image";
import { ProductGalleryDialog } from "./product-gallery-dialog";

function dedupeBranchProducts(branchProducts: Product[]) {
    const byBranch = new Map<string, Product>();

    for (const branchProduct of branchProducts) {
        const key = branchProduct.branchId ?? branchProduct.branchName ?? branchProduct.id;
        const current = byBranch.get(key);
        if (!current) {
            byBranch.set(key, branchProduct);
            continue;
        }

        const candidateScore =
            (branchProduct.active ? 1000 : 0) +
            (Number.isFinite(branchProduct.stock) ? branchProduct.stock : 0);
        const currentScore =
            (current.active ? 1000 : 0) +
            (Number.isFinite(current.stock) ? current.stock : 0);

        if (candidateScore >= currentScore) {
            byBranch.set(key, branchProduct);
        }
    }

    return Array.from(byBranch.values());
}

interface ProductCardProps {
    product: Product;
    onEdit?: (product: Product) => void;
    onDelete?: (product: Product) => void;
    onViewDetails?: (product: Product) => void;
    onViewKardex?: (product: Product) => void;
    onToggleActive?: (product: Product, active: boolean) => void;
    onStockEntry?: (product: Product) => void;
    canEdit?: boolean;
    canDelete?: boolean;
    canViewDetails?: boolean;
    canToggleStatus?: boolean;
}

export function ProductCard({
    product,
    onEdit,
    onDelete,
    onViewDetails,
    onViewKardex,
    onToggleActive,
    onStockEntry,
    canEdit = true,
    canDelete = true,
    canViewDetails = true,
    canToggleStatus = true,
}: ProductCardProps) {
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [galleryIndex, setGalleryIndex] = useState(0);

  // ponytail: local helper — different from shared formatCurrency (default Intl fraction digits)
  const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat("es-BO", {
            style: "currency",
            currency: "BOB",
        }).format(amount);
    };

  const galleryImages = useMemo(() => {
        const allImages = [product.photo, ...(product.photos ?? [])].filter(
            (value): value is string => Boolean(value && value.trim()),
        );
        return Array.from(new Set(allImages));
    }, [product.photo, product.photos]);

  const branchProducts = dedupeBranchProducts(product.branchProducts ?? []);
  const isGrouped = branchProducts.length > 0;
  const displayStock = product.totalStock ?? product.stock;
  const isLowStock = isGrouped
        ? (product.lowStockBranchCount ?? 0) > 0
        : product.stock <= product.minimumStock;
  const primaryProduct = branchProducts[0] ?? product;
  return (
    <>
      <Card className={`group overflow-hidden p-0 gap-0 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${!product.active ? "opacity-60 bg-slate-50 dark:bg-slate-800/50" : "bg-white dark:bg-slate-900"} border-2 dark:border-slate-700`}>
        <CardContent className="p-4">
          <button
            type="button"
            className="relative -mx-4 -mt-4 mb-3 aspect-square w-[calc(100%+2rem)] overflow-hidden bg-slate-100 text-left !rounded-none dark:bg-slate-800"
            disabled={galleryImages.length === 0}
            aria-label={
              galleryImages.length > 0
                ? `Ver imágenes de ${product.name}`
                : undefined
            }
            onClick={() => {
                            if (galleryImages.length === 0) return;
                            setGalleryIndex(0);
                            setGalleryOpen(true);
                        }}
          >
            <ProductImage
                            src={product.photo || product.photos?.[0]}
                            alt={product.name}
                            className="h-full w-full object-contain"
                            containerClassName="absolute inset-0"
                            fallbackClassName="h-full w-full"
                        />
            {galleryImages.length > 1 && (
              <Badge className="absolute bottom-2 right-2 gap-1 bg-black/70 text-white">
                <Images className="h-3 w-3" />
                {galleryImages.length}
              </Badge>
            )}
          </button>

          <div className="mb-3 flex items-start justify-between">
            <div className="min-w-0 flex-1">
              <div className="mb-1 flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 flex-1 whitespace-normal break-words text-base font-bold leading-snug text-slate-800 dark:text-slate-100 [overflow-wrap:anywhere]">
                  {product.name}
                </h3>
                {!product.active && (
                  <Badge variant="secondary" className="text-xs bg-slate-400 text-white">
                    Inactivo
                  </Badge>
                )}
              </div>
              <p className="break-words text-xs text-muted-foreground [overflow-wrap:anywhere]">
                Codigo: {product.code}
              </p>
            </div>

            {((onEdit && canEdit) ||
              (onDelete && canDelete) ||
              (onViewDetails && canViewDetails) ||
              onViewKardex ||
              (onToggleActive && canToggleStatus)) && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8 hover:bg-slate-100 dark:hover:bg-slate-800" aria-label={`Acciones de ${product.name}`}>
                    <MoreVertical className="h-4 w-4 text-slate-500 dark:text-slate-400" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {onViewDetails && canViewDetails && (
                    <DropdownMenuItem onClick={() => onViewDetails(primaryProduct)}>
                      <Eye className="mr-2 h-4 w-4" />
                      Ver detalles
                    </DropdownMenuItem>
                  )}
                  {onViewKardex && (
                    <DropdownMenuItem onClick={() => onViewKardex(primaryProduct)}>
                      <ScrollText className="mr-2 h-4 w-4" />
                      Ver Kardex
                    </DropdownMenuItem>
                  )}
                  {onEdit && canEdit && (
                    <DropdownMenuItem onClick={() => onEdit(primaryProduct)}>
                      <Pencil className="mr-2 h-4 w-4" />
                      Editar ficha
                    </DropdownMenuItem>
                  )}
                  {onToggleActive && canToggleStatus && (
                    <DropdownMenuItem
                                            onClick={() => onToggleActive(primaryProduct, !product.active)}
                                            className={product.active ? "text-orange-600" : "text-green-600"}
                                        >
                      {product.active ? (
                        <>
                          <PowerOff className="mr-2 h-4 w-4" />
                          Desactivar
                        </>
                      ) : (
                        <>
                          <Power className="mr-2 h-4 w-4" />
                          Activar
                        </>
                      )}
                    </DropdownMenuItem>
                  )}
                  {onDelete && canDelete && (
                    <DropdownMenuItem onClick={() => onDelete(primaryProduct)} className="text-red-600">
                      <Trash2 className="mr-2 h-4 w-4" />
                      Eliminar
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

          {product.category && (
            <div className="mb-3">
              <Badge variant="outline" className="max-w-full whitespace-normal break-words text-left">
                {product.category.name}
              </Badge>
            </div>
          )}

          {product.brand && (
            <div className="mb-3">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="text-xs text-muted-foreground">Marca:</span>
                <span className="min-w-0 break-words text-xs font-medium [overflow-wrap:anywhere]">{product.brand}</span>
              </div>
            </div>
          )}

          <div className="mb-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Precio Instalador
              </span>
              <span className="font-semibold text-primary">
                {formatCurrency(product.salePrice)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Precio Cliente
              </span>
              <span className="font-semibold text-primary">
                {product.customerPrice !== undefined
                  ? formatCurrency(product.customerPrice)
                  : "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                Precio Compra
              </span>
              <span className="font-medium">
                {formatCurrency(product.purchasePrice)}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between border-t pt-3">
            <div className="flex items-center gap-2">
              <Package className="h-4 w-4 text-muted-foreground" />
              <span className="text-sm text-muted-foreground">
                {isGrouped ? "Stock total" : "Stock"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isLowStock && (
                                <AlertTriangle className="h-4 w-4 text-amber-500" />
                            )}
              <span className={`font-bold ${isLowStock ? "text-amber-600" : "text-foreground"}`}>
                {displayStock} {product.unit}
              </span>
            </div>
          </div>

          {isLowStock && (
            <div className="mt-2 flex items-center gap-1 text-xs text-amber-600">
              <AlertTriangle className="h-3 w-3" />
              {isGrouped
                                ? `${product.lowStockBranchCount} sucursal(es) con stock bajo`
                                : `Stock bajo (minimo: ${product.minimumStock})`}
            </div>
          )}

          {isGrouped && (
            <div className="mt-4 space-y-2 border-t pt-3">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Sucursales</span>
                <span>{product.branchCount} registradas</span>
              </div>
              <div className="space-y-2">
                {branchProducts.map((branchProduct) => {
                  const branchLowStock = branchProduct.stock <= branchProduct.minimumStock;

                  return (
                    <div
                                            key={branchProduct.id}
                                            className="flex items-center justify-between gap-3 rounded-lg border bg-muted/30 px-3 py-2"
                                        >
                      <div className="min-w-0">
                        <p className="text-sm font-medium">
                          {branchProduct.branchName ?? "Sin sucursal"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {branchProduct.stock} {branchProduct.unit}
                          {branchLowStock ? " · bajo" : ""}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {onStockEntry && (
                          <Button
                                                        type="button"
                                                        size="icon"
                                                        aria-label="Registrar entrada de stock"
                                                        variant="ghost"
                                                        className="h-8 w-8 text-green-600"
                                                        onClick={() => onStockEntry(branchProduct)}
                                                    >
                            <ArrowDownToLine className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <ProductGalleryDialog open={galleryOpen} onOpenChange={setGalleryOpen} title={product.name} images={galleryImages} index={galleryIndex} onIndexChange={setGalleryIndex} />
    </>
  );
}
