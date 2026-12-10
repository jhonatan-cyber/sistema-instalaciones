"use client";

import { useState } from "react";

import { CategoriesContent } from "@/components/categories/categories-content";
import { CategoriesDialogs } from "@/components/categories/categories-dialogs";
import { CategoriesHeader } from "@/components/categories/categories-header";
import { NoPermission } from "@/components/common/no-permission";
import { SubcategoriesContent } from "@/components/subcategories/subcategories-content";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useCategoriesManagement } from "@/hooks/use-categories-management";
import { usePermissions } from "@/hooks/use-permissions";
import { useSubcategoriesManagement } from "@/hooks/use-subcategories-management";

export default function CategoriesPage() {
  const { canView, canCreate, canEdit, canDelete, canToggleStatus } = usePermissions();
  const [view, setView] = useState<"categories" | "subcategories">("categories");

  const cat = useCategoriesManagement();
  const sub = useSubcategoriesManagement();

  if (!canView("categories")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <Tabs value={view} onValueChange={(value) => setView(value as "categories" | "subcategories")}>
        <CategoriesHeader
          onNew={view === "subcategories" ? sub.handleNew : cat.handleNew}
          canCreate={canCreate("categories")}
          view={view}
        />

        <TabsContent value="categories" className="mt-4 space-y-4">
          <CategoriesContent
            categories={cat.categories}
            paginatedCategories={cat.paginatedCategories}
            isLoading={cat.isLoading}
            emptyMessage={cat.emptyMessage}
            search={cat.search}
            statusFilter={cat.statusFilter}
            itemsPerPage={cat.itemsPerPage}
            currentPage={cat.currentPage}
            totalPages={cat.totalPages}
            stats={cat.stats}
            onSearchChange={cat.setSearch}
            onStatusFilterChange={cat.setStatusFilter}
            onSubcategoriesFilterChange={cat.setSubcategoriesFilter}
            onItemsPerPageChange={cat.setItemsPerPage}
            onPageChange={cat.setCurrentPage}
            onEdit={cat.handleEdit}
            onDelete={cat.handleDelete}
            onToggleActive={cat.handleRequestToggleActive}
            onAddSubcategory={cat.handleAddSubcategory}
            onEditSubcategory={cat.handleEditSubcategory}
            onDeleteSubcategory={cat.handleDeleteSubcategory}
            canEdit={canEdit("categories")}
            canDelete={canDelete("categories")}
            canToggleStatus={canToggleStatus("categories")}
          />

          <CategoriesDialogs
            formOpen={cat.formOpen}
            onFormOpenChange={cat.setFormOpen}
            selectedCategory={cat.selectedCategory}
            categories={cat.categories}
            onFormSuccess={cat.handleFormSuccess}
            deleteDialogOpen={cat.deleteDialogOpen}
            onDeleteDialogOpenChange={cat.setDeleteDialogOpen}
            onDeleteConfirm={cat.confirmDelete}
            categoryToDelete={cat.categoryToDelete}
            toggleDialogOpen={cat.toggleDialogOpen}
            onToggleDialogOpenChange={cat.setToggleDialogOpen}
            onToggleConfirm={cat.confirmToggleActive}
            isToggling={cat.isToggling}
            nextActive={cat.nextActive}
            categoryToToggle={cat.categoryToToggle}
          />
        </TabsContent>

        <TabsContent value="subcategories" className="mt-4">
          <SubcategoriesContent
            subcategories={sub.subcategories}
            paginatedSubcategories={sub.paginatedSubcategories}
            categories={sub.categories}
            isLoading={sub.isLoading}
            emptyMessage={sub.emptyMessage}
            search={sub.search}
            statusFilter={sub.statusFilter}
            parentFilter={sub.parentFilter}
            itemsPerPage={sub.itemsPerPage}
            currentPage={sub.currentPage}
            totalPages={sub.totalPages}
            stats={sub.stats}
            formOpen={sub.formOpen}
            selectedSubcategory={sub.selectedSubcategory}
            deleteDialogOpen={sub.deleteDialogOpen}
            subcategoryToDelete={sub.subcategoryToDelete}
            toggleDialogOpen={sub.toggleDialogOpen}
            subcategoryToToggle={sub.subcategoryToToggle}
            nextActive={sub.nextActive}
            isToggling={sub.isToggling}
            onSearchChange={sub.setSearch}
            onStatusFilterChange={sub.setStatusFilter}
            onParentFilterChange={sub.setParentFilter}
            onItemsPerPageChange={sub.setItemsPerPage}
            onPageChange={sub.setCurrentPage}
            onFormOpenChange={sub.setFormOpen}
            onNew={sub.handleNew}
            onEdit={sub.handleEdit}
            onDelete={sub.handleDelete}
            onDeleteConfirm={sub.confirmDelete}
            onDeleteDialogOpenChange={sub.setDeleteDialogOpen}
            onToggleActive={sub.handleRequestToggleActive}
            onToggleConfirm={sub.confirmToggleActive}
            onToggleDialogOpenChange={sub.setToggleDialogOpen}
            onFormSuccess={() => {
              sub.handleFormSuccess();
              cat.refresh();
            }}
            canCreate={canCreate("categories")}
            canEdit={canEdit("categories")}
            canDelete={canDelete("categories")}
            canToggleStatus={canToggleStatus("categories")}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
