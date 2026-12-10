"use client";

import { Plus, ChevronLeft, History, Upload, Fingerprint } from "lucide-react";
import { useState } from "react";
import Link from "next/link"
import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { ProductsExportButton } from "@/components/inventory/products-export-button";
import { InventoryImportDialog } from "@/components/inventory/inventory-import-dialog";

interface ProductsHeaderProps {
  view: "categories" | "products";
  onCreateNew: () => void;
  canCreate?: boolean;
  canImport?: boolean;
  canExport?: boolean;
  // Export filters (passed from parent to scope the export)
  exportCategoryId?: string | null;
  exportSupplierId?: string | null;
  exportBranchId?: string | null;
  exportSearch?: string;
  onImportSuccess?: () => void;
  selectedCategoryName?: string;
  onBackToCategories?: () => void;
}

export function ProductsHeader({
  view,
  onCreateNew,
  canCreate = true,
  canImport = false,
  canExport = true,
  exportCategoryId,
  exportSupplierId,
  exportBranchId,
  exportSearch,
  onImportSuccess,
  selectedCategoryName,
  onBackToCategories,
}: ProductsHeaderProps) {
  const [importOpen, setImportOpen] = useState(false);
  const currentView = view;
  const title = currentView === "categories"
    ? "Productos"
    : selectedCategoryName
    ? `Productos de ${selectedCategoryName}`
    : "Productos";

  const description = currentView === "categories"
    ? "Selecciona una categoría para ver sus productos"
    : "Gestiona el inventario de productos de esta categoría";

  return (
    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
      <div className="space-y-2">
        <PageHeader title={title} description={description} />
      </div>
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
        {currentView === "products" && onBackToCategories && (
          <Button
            onClick={onBackToCategories}
            variant="outline"
            className="rounded-full w-full sm:w-auto"
            title="Volver a categorías"
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            Categorías
          </Button>
        )}

        {/* Create Button */}
        {currentView === "products" && (
          <>
            <Button asChild variant="outline" className="rounded-full w-full sm:w-auto">
              <Link href="/inventory/kardex">
                <History className="mr-2 h-4 w-4" />
                Kardex
              </Link>
            </Button>
            <Button asChild variant="outline" className="rounded-full w-full sm:w-auto">
              <Link href="/inventory/traceability"><Fingerprint className="mr-2 h-4 w-4" />Trazabilidad</Link>
            </Button>
            {canExport && (
              <ProductsExportButton
                categoryId={exportCategoryId}
                supplierId={exportSupplierId}
                branchId={exportBranchId}
                search={exportSearch}
              />
            )}
            {canImport && <Button variant="outline" onClick={() => setImportOpen(true)} className="rounded-full w-full sm:w-auto"><Upload className="mr-2 h-4 w-4" />Importar</Button>}
            {canCreate && (
              <Button onClick={onCreateNew} className="rounded-full w-full sm:w-auto">
                <Plus className="mr-2 h-4 w-4" />
                Nuevo Producto
              </Button>
            )}
          </>
        )}
        {canCreate && currentView === "categories" && (
          <Button onClick={onCreateNew} className="rounded-full w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            Nuevo Producto
          </Button>
        )}
      </div>
      {canImport ? <InventoryImportDialog open={importOpen} onOpenChange={setImportOpen} onSuccess={() => onImportSuccess?.()} /> : null}
    </div>
  );
}

