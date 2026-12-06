"use client";

import { BrandCard } from "@/components/brands/brand-card";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UsersPagination } from "@/components/users/users-pagination";
import { Search, Package } from "lucide-react";
import type { Brand } from "@/lib/types";

interface BrandsContentProps {
  brands: Brand[];
  paginatedBrands: Brand[];
  isLoading: boolean;
  emptyMessage: string;
  search: string;
  statusFilter: string;
  itemsPerPage: number;
  currentPage: number;
  totalPages: number;
  stats: { total: number; active: number; inactive: number; totalProducts: number };
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (value: string) => void;
  onItemsPerPageChange: (value: number) => void;
  onPageChange: (value: number) => void;
  onEdit: (brand: Brand) => void;
  onDelete: (brand: Brand) => void;
  onToggleActive: (brand: Brand, active: boolean) => void;
  canEdit: boolean;
  canDelete: boolean;
  canToggleStatus: boolean;
}

export function BrandsContent({
  brands,
  paginatedBrands,
  isLoading,
  emptyMessage,
  search,
  statusFilter,
  itemsPerPage,
  currentPage,
  totalPages,
  stats,
  onSearchChange,
  onStatusFilterChange,
  onItemsPerPageChange,
  onPageChange,
  onEdit,
  onDelete,
  onToggleActive,
  canEdit,
  canDelete,
  canToggleStatus,
}: BrandsContentProps) {
  const showActions = canEdit || canDelete || canToggleStatus;

  return (
    <div className="space-y-4">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-card rounded-lg p-3 border">
          <div className="text-sm text-muted-foreground">Total</div>
          <div className="text-2xl font-bold">{stats.total}</div>
        </div>
        <div className="bg-card rounded-lg p-3 border">
          <div className="text-sm text-muted-foreground">Activas</div>
          <div className="text-2xl font-bold text-emerald-600">{stats.active}</div>
        </div>
        <div className="bg-card rounded-lg p-3 border">
          <div className="text-sm text-muted-foreground">Inactivas</div>
          <div className="text-2xl font-bold text-slate-600">{stats.inactive}</div>
        </div>
        <div className="bg-card rounded-lg p-3 border">
          <div className="text-sm text-muted-foreground flex items-center gap-1">
            <Package className="h-3 w-3" />
            Productos
          </div>
          <div className="text-2xl font-bold text-primary">{stats.totalProducts}</div>
        </div>
      </div>

      {/* Filters */}
      <>
        {/* En móvil: sin Card */}
        <div className="md:hidden">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
<Input
                placeholder="Buscar marcas..."
                value={search}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-9 h-10 rounded-full"
              />
            </div>
            <Select value={statusFilter} onValueChange={onStatusFilterChange}>
              <SelectTrigger className="w-full sm:w-[180px] h-10 rounded-full">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="active">Activas</SelectItem>
                <SelectItem value="inactive">Inactivas</SelectItem>
              </SelectContent>
            </Select>
            <Select value={String(itemsPerPage)} onValueChange={(v) => onItemsPerPageChange(Number(v))}>
              <SelectTrigger className="w-full sm:w-[140px] h-10 rounded-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10 por página</SelectItem>
                <SelectItem value="25">25 por página</SelectItem>
                <SelectItem value="50">50 por página</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {/* En escritorio: con Card */}
        <div className="hidden md:block">
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar marcas..."
                    value={search}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="pl-9 h-10 rounded-full"
                  />
                </div>
                <Select value={statusFilter} onValueChange={onStatusFilterChange}>
                  <SelectTrigger className="w-full sm:w-[180px] h-10 rounded-full">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="active">Activas</SelectItem>
                    <SelectItem value="inactive">Inactivas</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={String(itemsPerPage)} onValueChange={(v) => onItemsPerPageChange(Number(v))}>
                  <SelectTrigger className="w-full sm:w-[140px] h-10 rounded-full">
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
        </div>
      </>

      {/* Grid con cards de tamaño fijo */}
      {isLoading ? (
        <div className="flex flex-wrap gap-4">
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton key={i} className="w-[225px] h-[225px]" />
          ))}
        </div>
      ) : paginatedBrands.length === 0 ? (
        <div className="text-center py-12">
          <Package className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
          <p className="text-muted-foreground">{emptyMessage}</p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-4">
          {paginatedBrands.map((brand) => (
            <BrandCard
              key={brand.id}
              brand={brand}
              onEdit={showActions ? onEdit : undefined}
              onDelete={canDelete ? onDelete : undefined}
              onToggleActive={canToggleStatus ? onToggleActive : undefined}
              showActions={showActions}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      <UsersPagination
        currentPage={currentPage}
        totalPages={totalPages}
        setCurrentPage={onPageChange}
      />
    </div>
  );
}
