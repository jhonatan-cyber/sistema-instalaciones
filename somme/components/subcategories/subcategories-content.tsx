"use client";

import type { Category } from "@/lib/types";
import type { SubcategoryResponse } from "@/modules/subcategories/application/ports/subcategory-repository";
import { Layers, Package, Pencil, Power, PowerOff, Search, Trash2 } from "lucide-react";

import { SubcategoryFormDialog } from "@/components/subcategories/subcategory-form-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { UsersPagination } from "@/components/users/users-pagination";

interface SubcategoriesContentProps {
  subcategories: SubcategoryResponse[];
  paginatedSubcategories: SubcategoryResponse[];
  categories: Category[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  statusFilter: string;
  parentFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: { total: number; active: number; inactive: number; totalProducts: number };
  formOpen: boolean;
  selectedSubcategory: SubcategoryResponse | null;
  deleteDialogOpen: boolean;
  subcategoryToDelete: SubcategoryResponse | null;
  toggleDialogOpen: boolean;
  subcategoryToToggle: SubcategoryResponse | null;
  nextActive: boolean;
  isToggling: boolean;
  onSearchChange: (v: string) => void;
  onStatusFilterChange: (v: string) => void;
  onParentFilterChange: (v: string) => void;
  onItemsPerPageChange: (v: number) => void;
  onPageChange: (v: number) => void;
  onFormOpenChange: (v: boolean) => void;
  onNew: () => void;
  onEdit: (s: SubcategoryResponse) => void;
  onDelete: (s: SubcategoryResponse) => void;
  onDeleteConfirm: () => void;
  onDeleteDialogOpenChange: (v: boolean) => void;
  onToggleActive: (s: SubcategoryResponse, active: boolean) => void;
  onToggleConfirm: () => void;
  onToggleDialogOpenChange: (v: boolean) => void;
  onFormSuccess: () => void;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canToggleStatus: boolean;
}

export function SubcategoriesContent(props: SubcategoriesContentProps) {
  const {
    paginatedSubcategories,
    categories,
    isLoading,
    emptyMessage,
    search,
    statusFilter,
    parentFilter,
    itemsPerPage,
    currentPage,
    totalPages,
    stats,
    formOpen,
    selectedSubcategory,
    deleteDialogOpen,
    subcategoryToDelete,
    toggleDialogOpen,
    subcategoryToToggle,
    nextActive,
    isToggling,
    onSearchChange,
    onStatusFilterChange,
    onParentFilterChange,
    onItemsPerPageChange,
    onPageChange,
    onFormOpenChange,
    onNew,
    onEdit,
    onDelete,
    onDeleteConfirm,
    onDeleteDialogOpenChange,
    onToggleActive,
    onToggleConfirm,
    onToggleDialogOpenChange,
    onFormSuccess,
    canEdit,
    canDelete,
    canToggleStatus,
  } = props;

  return (
    <div className="space-y-4">
      <div className="hidden grid-cols-2 gap-3 md:grid md:grid-cols-4">
        {[
          { label: "Total", value: stats.total, color: "" },
          { label: "Activas", value: stats.active, color: "text-emerald-600" },
          { label: "Inactivas", value: stats.inactive, color: "text-slate-500" },
          { label: "Productos", value: stats.totalProducts, color: "text-primary", icon: true },
        ].map((stat) => (
          <div key={stat.label} className="rounded-lg border bg-card p-3">
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              {stat.icon && <Package className="h-3 w-3" />}
              {stat.label}
            </div>
            <div className={`text-2xl font-bold ${stat.color}`}>{stat.value}</div>
          </div>
        ))}
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Buscar subcategorías..."
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                className="h-10 rounded-full pl-9"
              />
            </div>

            <Select value={parentFilter} onValueChange={onParentFilterChange}>
              <SelectTrigger className="h-10 w-full rounded-full sm:w-[200px]">
                <SelectValue placeholder="Categoría padre" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className="h-10 w-full rounded-full sm:w-[150px]">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="active">Activas</SelectItem>
                <SelectItem value="inactive">Inactivas</SelectItem>
              </SelectContent>
            </Select>

            <Select value={String(itemsPerPage)} onValueChange={(value) => onItemsPerPageChange(Number(value))}>
              <SelectTrigger className="h-10 w-full rounded-full sm:w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 por página</SelectItem>
                <SelectItem value="25">25 por página</SelectItem>
                <SelectItem value="50">50 por página</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <div className="rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="p-3 text-left font-medium">Nombre</th>
              <th className="hidden p-3 text-left font-medium md:table-cell">Categoría padre</th>
              <th className="hidden p-3 text-left font-medium md:table-cell">Descripción</th>
              <th className="p-3 text-center font-medium">Productos</th>
              <th className="p-3 text-center font-medium">Estado</th>
              <th className="p-3 text-right font-medium">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <tr key={index} className="border-b">
                  <td className="p-3"><Skeleton className="h-4 w-32" /></td>
                  <td className="hidden p-3 md:table-cell"><Skeleton className="h-4 w-24" /></td>
                  <td className="hidden p-3 md:table-cell"><Skeleton className="h-4 w-40" /></td>
                  <td className="p-3"><Skeleton className="mx-auto h-4 w-8" /></td>
                  <td className="p-3"><Skeleton className="mx-auto h-5 w-16 rounded-full" /></td>
                  <td className="p-3"><Skeleton className="ml-auto h-8 w-20" /></td>
                </tr>
              ))
            ) : paginatedSubcategories.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-muted-foreground">
                  <Layers className="mx-auto mb-2 h-10 w-10 opacity-30" />
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              paginatedSubcategories.map((subcategory) => (
                <tr key={subcategory.id} className="border-b transition-colors hover:bg-muted/30">
                  <td className="p-3 font-medium">{subcategory.name}</td>
                  <td className="hidden p-3 text-muted-foreground md:table-cell">
                    {subcategory.parent?.name ?? "-"}
                  </td>
                  <td className="hidden max-w-[200px] truncate p-3 text-muted-foreground md:table-cell">
                    {subcategory.description ?? "-"}
                  </td>
                  <td className="p-3 text-center">
                    <span className="font-semibold">{subcategory._count.subProducts}</span>
                  </td>
                  <td className="p-3 text-center">
                    <Badge
                      variant={subcategory.active ? "default" : "secondary"}
                      className={subcategory.active ? "bg-emerald-500 text-xs hover:bg-emerald-600" : "text-xs"}
                    >
                      {subcategory.active ? "Activa" : "Inactiva"}
                    </Badge>
                  </td>
                  <td className="p-3">
                    <div className="flex justify-end gap-1">
                      {canToggleStatus && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className={
                            subcategory.active
                              ? "text-amber-600 hover:bg-amber-50"
                              : "text-emerald-600 hover:bg-emerald-50"
                          }
                          onClick={() => onToggleActive(subcategory, !subcategory.active)}
                          title={subcategory.active ? "Desactivar" : "Activar"}
                        >
                          {subcategory.active ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                        </Button>
                      )}
                      {canEdit && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-blue-600 hover:bg-blue-50"
                          onClick={() => onEdit(subcategory)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {canDelete && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50"
                          onClick={() => onDelete(subcategory)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <UsersPagination currentPage={currentPage} totalPages={totalPages} setCurrentPage={onPageChange} />

      <SubcategoryFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        subcategory={selectedSubcategory}
        categories={categories}
        onSuccess={onFormSuccess}
      />

      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={onDeleteDialogOpenChange}
        title="Eliminar subcategoría"
        description={`¿Estás seguro de que deseas eliminar "${subcategoryToDelete?.name}"? Esta acción no se puede deshacer.`}
        onConfirm={onDeleteConfirm}
        confirmLabel="Eliminar"
        variant="danger"
      />

      <ConfirmDialog
        open={toggleDialogOpen}
        onOpenChange={onToggleDialogOpenChange}
        title={nextActive ? "Activar subcategoría" : "Desactivar subcategoría"}
        description={`¿Deseas ${nextActive ? "activar" : "desactivar"} "${subcategoryToToggle?.name}"?`}
        onConfirm={onToggleConfirm}
        confirmLabel={nextActive ? "Activar" : "Desactivar"}
        isLoading={isToggling}
      />
    </div>
  );
}
