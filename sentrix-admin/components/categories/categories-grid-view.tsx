"use client";

import { Card, CardContent } from "@/components/ui/card";
import type { Category } from "@/lib/types";
import { CategoryCard } from "@/components/categories/category-card";

interface CategoriesGridViewProps {
  categories: Category[];
  isLoading: boolean;
  emptyMessage?: string;
  onCategoryClick?: (category: Category) => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
  onToggleActive: (category: Category, nextActive: boolean) => void;
  onAddSubcategory?: (category: Category) => void;
  onEditSubcategory?: (subcategory: Category) => void;
  onDeleteSubcategory?: (subcategory: Category) => void;
}

export function CategoriesGridView({
  categories,
  isLoading,
  emptyMessage = "No hay categorías registradas",
  onCategoryClick,
  onEdit,
  onDelete,
  onToggleActive,
  onAddSubcategory,
  onEditSubcategory,
  onDeleteSubcategory,
}: CategoriesGridViewProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
        {[...Array(8)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4 h-48" />
          </Card>
        ))}
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <Card className="w-full sm:w-auto">
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground">{emptyMessage}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5">
      {categories.map((category) => (
        <CategoryCard
          key={category.id}
          category={category}
          onClick={() => onCategoryClick?.(category)}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleActive={onToggleActive}
          onAddSubcategory={onAddSubcategory}
          onEditSubcategory={onEditSubcategory}
          onDeleteSubcategory={onDeleteSubcategory}
          showActions={true}
        />
      ))}
    </div>
  );
}
