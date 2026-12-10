"use client";

import type { Product } from "@/lib/types";
import { ProductCard } from "./product-card";

interface ProductsCardsProps {
  products: Product[];
  isLoading?: boolean;
  emptyMessage?: string;
  onEdit?: (p: Product) => void;
  onDelete?: (p: Product) => void;
  onViewDetails?: (p: Product) => void;
  onViewKardex?: (p: Product) => void;
  onToggleActive?: (p: Product, active: boolean) => void;
  onStockEntry?: (p: Product) => void;
  canEdit?: boolean;
  canDelete?: boolean;
  canViewDetails?: boolean;
  canToggleStatus?: boolean;
}

export function ProductsCards({ 
  products, 
  isLoading, 
  emptyMessage = "No se encontraron productos", 
  onEdit, 
  onDelete, 
  onViewDetails,
  onViewKardex,
  onToggleActive,
  onStockEntry,
  canEdit = true, 
  canDelete = true,
  canViewDetails = true,
  canToggleStatus = true
}: ProductsCardsProps) {
  if (isLoading) {
    return <div className="text-center py-8">Cargando...</div>;
  }

  if (!products || products.length === 0) {
    return <div className="text-center py-8 text-muted-foreground">{emptyMessage}</div>;
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {products.map((p) => (
        <ProductCard 
          key={p.id} 
          product={p} 
          onEdit={onEdit} 
          onDelete={onDelete} 
          onViewDetails={onViewDetails}
          onViewKardex={onViewKardex}
          onToggleActive={onToggleActive}
          onStockEntry={onStockEntry}
          canEdit={canEdit} 
          canDelete={canDelete}
          canViewDetails={canViewDetails}
          canToggleStatus={canToggleStatus}
        />
      ))}
    </div>
  );
}

