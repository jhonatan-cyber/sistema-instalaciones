"use client";

import { Layers, Plus, Tag } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";

interface CategoriesHeaderProps {
  onNew: () => void;
  canCreate?: boolean;
  view: "categories" | "subcategories";
}

export function CategoriesHeader({
  onNew,
  canCreate = true,
  view,
}: CategoriesHeaderProps) {
  const createLabel =
    view === "subcategories" ? "Nueva Subcategoría" : "Nueva Categoría";

  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
      <PageHeader
        title="Categorías"
        description="Gestiona las categorías y subcategorías de productos"
      />

      <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center">
        <TabsList className="rounded-full">
          <TabsTrigger value="categories" className="rounded-full gap-2">
            <Tag className="h-4 w-4" />
            Categorías
          </TabsTrigger>
          <TabsTrigger value="subcategories" className="rounded-full gap-2">
            <Layers className="h-4 w-4" />
            Subcategorías
          </TabsTrigger>
        </TabsList>

        {canCreate && (
          <Button onClick={onNew} className="rounded-full w-full sm:w-auto">
            <Plus className="mr-2 h-4 w-4" />
            {createLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
