"use client";

import { useEffect, useState } from "react";
import { useInventoryManagement } from "@/hooks/use-inventory-management";
import { ProductsHeader } from "@/components/inventory/products-header";
import { InventoryContent } from "@/components/inventory/inventory-content";
import { InventoryDialogs } from "@/components/inventory/inventory-dialogs";
import { StockEntryDialog } from "@/components/stock-entries/stock-entry-dialog";
import { usePermissions } from "@/hooks/use-permissions";
import { NoPermission } from "@/components/common/no-permission";
import { Product } from "@/lib/types";
import { ProductKardexDialog } from "@/components/inventory/product-kardex-dialog";

export default function InventoryPage() {
  const {
    canView,
    canCreate,
    canEdit,
    canDelete,
    canToggleStatus,
  } = usePermissions();

  const [stockEntryOpen, setStockEntryOpen] = useState(false);
  const [stockEntryProduct, setStockEntryProduct] = useState<Product | null>(null);
  const [stockEntryBranchId, setStockEntryBranchId] = useState<string | undefined>(undefined);
  const [kardexDialogOpen, setKardexDialogOpen] = useState(false);
  const [kardexProduct, setKardexProduct] = useState<Product | null>(null);

  const {
    refreshKey,
    view,
    layout,
    categories,
    selectedCategory,
    suppliers,
    brands,
    branches,
    branchFilter,
    search,
    categoryFilter,
    subcategoryFilter,
    supplierFilter,
    brandFilter,
    itemsPerPage,
    currentPage,
    isLoading,
    formOpen,
    deleteDialogOpen,
    toggleDialogOpen,
    detailDialogOpen,
    selectedProduct,
    detailProduct,
    productToDelete,
    productToToggle,
    branchToToggle,
    nextActive,
    isToggling,
    paginatedProducts,
    totalPages,
    stats,
    emptyMessage,
    setView,
    setLayout,
    setBranchFilter,
    setSearch,
    setCategoryFilter,
    setSubcategoryFilter,
    setSupplierFilter,
    setBrandFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setToggleDialogOpen,
    setDetailDialogOpen,
    setSelectedProduct,
    setDetailProduct,
    setBranchToToggle,
    handleNew,
    handleEdit,
    handleViewDetail,
    handleCategorySelect,
    handleDelete,
    confirmDelete,
    handleRequestToggleActive,
    confirmToggleActive,
    handleFormSuccess,
  } = useInventoryManagement();

  useEffect(() => {
    const applyBarcodeSearch = (code: string, categoryId?: string | null) => {
      setView("products");
      setSearch(code);
      setCurrentPage(1);
      if (categoryId) {
        setCategoryFilter(categoryId);
      }
    };

    const storedCode = sessionStorage.getItem("productSearch");
    const storedCategoryId = sessionStorage.getItem("productCategoryId");

    if (storedCode) {
      applyBarcodeSearch(storedCode, storedCategoryId);
      sessionStorage.removeItem("productSearch");
      sessionStorage.removeItem("productCategoryId");
    }

    const handleBarcodeScanned = (event: Event) => {
      const detail = (event as CustomEvent).detail as {
        code?: string;
        categoryId?: string | null;
      };

      if (detail?.code) {
        applyBarcodeSearch(detail.code, detail.categoryId);
      }
    };

    window.addEventListener("barcode-scanned", handleBarcodeScanned);

    return () => {
      window.removeEventListener("barcode-scanned", handleBarcodeScanned);
    };
  }, [setCategoryFilter, setCurrentPage, setSearch, setView]);

  if (!canView("inventory")) {
    return <NoPermission />;
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <ProductsHeader
          onCreateNew={handleNew}
          view={view}
          canCreate={canCreate("inventory")}
          canImport={canEdit("inventory")}
          canExport={canView("products")}
          selectedCategoryName={selectedCategory?.name}
          onBackToCategories={() => setView("categories")}
          exportCategoryId={categoryFilter}
          exportSupplierId={supplierFilter}
          exportBranchId={branchFilter}
          exportSearch={search}
          onImportSuccess={handleFormSuccess}
      />

      <InventoryContent
        refreshKey={refreshKey}
        view={view}
        layout={layout}
        categories={categories}
        selectedCategory={selectedCategory}
        suppliers={suppliers}
        branches={branches}
        branchFilter={branchFilter}
        products={paginatedProducts}
        isLoading={isLoading}
        emptyMessage={emptyMessage}
        search={search}
        categoryFilter={categoryFilter}
        subcategoryFilter={subcategoryFilter}
        supplierFilter={supplierFilter}
        brandFilter={brandFilter}
        brands={brands}
        itemsPerPage={itemsPerPage}
        currentPage={currentPage}
        totalPages={totalPages}
        stats={stats}
        onSearchChange={setSearch}
        onCategoryFilterChange={setCategoryFilter}
        onSubcategoryFilterChange={setSubcategoryFilter}
        onSupplierFilterChange={setSupplierFilter}
        onBrandFilterChange={setBrandFilter}
        onItemsPerPageChange={setItemsPerPage}
        onPageChange={setCurrentPage}
        onBranchFilterChange={setBranchFilter}
        onCategorySelect={handleCategorySelect}
        onEdit={handleEdit}
        onViewDetail={handleViewDetail}
        onDelete={handleDelete}
        onViewKardex={(product) => {
          setKardexProduct(product);
          setKardexDialogOpen(true);
        }}
        onToggleActive={handleRequestToggleActive}
        onStockEntry={canEdit("inventory") ? (product, branchId) => {
            setStockEntryProduct(product);
            setStockEntryBranchId(branchId);
            setStockEntryOpen(true);
          } : undefined}
        onLayoutChange={setLayout}
        canEdit={canEdit("inventory")}
        canDelete={canDelete("inventory")}
        canToggleStatus={canToggleStatus("inventory")}
      />

      <InventoryDialogs
        formOpen={formOpen}
        onFormOpenChange={setFormOpen}
        selectedProduct={selectedProduct}
        categoryId={selectedCategory?.id ?? null}
        onFormSuccess={handleFormSuccess}
        detailDialogOpen={detailDialogOpen}
        onDetailDialogOpenChange={setDetailDialogOpen}
        detailProduct={detailProduct}
        onEditFromDetail={handleEdit}
        deleteDialogOpen={deleteDialogOpen}
        onDeleteDialogOpenChange={setDeleteDialogOpen}
        onDeleteConfirm={confirmDelete}
        productToDelete={productToDelete}
        toggleDialogOpen={toggleDialogOpen}
        onToggleDialogOpenChange={setToggleDialogOpen}
        onToggleConfirm={confirmToggleActive}
        isToggling={isToggling}
        nextActive={nextActive}
        productToToggle={productToToggle}
        branchToToggle={branchToToggle}
        onBranchToToggleChange={setBranchToToggle}
        branches={branches}
      />

      <StockEntryDialog
        open={stockEntryOpen}
        onOpenChange={(nextOpen) => {
          setStockEntryOpen(nextOpen);
          if (!nextOpen) {
            setStockEntryProduct(null);
            setStockEntryBranchId(undefined);
          }
        }}
        onSuccess={handleFormSuccess}
        preselectedProduct={stockEntryProduct}
        preselectedBranchId={stockEntryBranchId}
      />

      <ProductKardexDialog
        open={kardexDialogOpen}
        onOpenChange={setKardexDialogOpen}
        product={kardexProduct}
      />
    </div>
  );
}
