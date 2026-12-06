import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { Supplier } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

export function useSuppliersManagement() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [supplierToDelete, setSupplierToDelete] = useState<Supplier | null>(null);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [supplierToToggle, setSupplierToToggle] = useState<Supplier | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [nextActive, setNextActive] = useState(true);
  const [isToggling, setIsToggling] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchSuppliers();
  }, [refreshKey]);

  const fetchSuppliers = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiFetchJson<Supplier[]>("/api/suppliers");
      setSuppliers(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cargar proveedores"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, itemsPerPage]);

  const filteredSuppliers = useMemo(() => {
    let filtered = suppliers;

    // Filter by search query
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter((supplier) =>
        supplier.name.toLowerCase().includes(term) ||
        supplier.company?.toLowerCase().includes(term) ||
        supplier.phone.toLowerCase().includes(term) ||
        supplier.email?.toLowerCase().includes(term) ||
        supplier.address?.toLowerCase().includes(term)
      );
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((supplier) =>
        statusFilter === "active" ? supplier.active : !supplier.active
      );
    }

    return filtered;
  }, [suppliers, search, statusFilter]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredSuppliers.length / itemsPerPage));
  }, [filteredSuppliers.length, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedSuppliers = useMemo(() => {
    return filteredSuppliers.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredSuppliers, currentPage, itemsPerPage]);

  const stats = useMemo(() => {
    const total = suppliers.length;
    const active = suppliers.filter((supplier) => supplier.active).length;
    const inactive = total - active;
    const totalPurchases = suppliers.reduce((sum, supplier) => sum + supplier.totalPurchases, 0);
    return { total, active, inactive, totalPurchases };
  }, [suppliers]);

  const handleNew = useCallback(() => {
    setSelectedSupplier(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((supplier: Supplier) => {
    setSupplierToDelete(supplier);
    setDeleteDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!supplierToDelete) return;
    try {
      await apiFetchJson(`/api/suppliers/${supplierToDelete.id}`, {
        method: "DELETE",
      });
      toast.success("Proveedor eliminado correctamente");
      setRefreshKey((prev) => prev + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al eliminar proveedor"
      );
    } finally {
      setDeleteDialogOpen(false);
      setSupplierToDelete(null);
    }
  }, [supplierToDelete]);

  const handleRequestToggleActive = useCallback((supplier: Supplier, active: boolean) => {
    setSupplierToToggle(supplier);
    setNextActive(active);
    setToggleDialogOpen(true);
  }, []);

  const toggleActive = useCallback(async (supplier: Supplier, active: boolean) => {
    try {
      setIsToggling(true);
      await apiFetchJson(`/api/suppliers/${supplier.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      });
      toast.success(
        active
          ? "Proveedor activado correctamente"
          : "Proveedor desactivado correctamente"
      );
      setSuppliers((prev) =>
        prev.map((s) => (s.id === supplier.id ? { ...s, active } : s))
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al actualizar estado del proveedor"
      );
    } finally {
      setIsToggling(false);
    }
  }, []);

  const confirmToggleActive = useCallback(async () => {
    if (!supplierToToggle) return;
    await toggleActive(supplierToToggle, nextActive);
    setToggleDialogOpen(false);
    setSupplierToToggle(null);
  }, [supplierToToggle, nextActive, toggleActive]);

  const handleFormSuccess = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
    setSelectedSupplier(null);
    setFormOpen(false);
  }, []);

  const handleViewDetails = useCallback((supplier: Supplier) => {
    setSelectedSupplier(supplier);
    setDetailsOpen(true);
  }, []);

  const emptyMessage = search || statusFilter !== "all"
    ? "No se encontraron proveedores con los filtros aplicados"
    : "No hay proveedores registrados";

  return {
    // Data
    suppliers,
    isLoading,
    search,
    statusFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    selectedSupplier,
    deleteDialogOpen,
    supplierToDelete,
    toggleDialogOpen,
    supplierToToggle,
    detailsOpen,
    nextActive,
    isToggling,
    
    // Computed
    filteredSuppliers,
    paginatedSuppliers,
    totalPages,
    stats,
    emptyMessage,
    
    // Setters
    setSearch,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setDeleteDialogOpen,
    setSelectedSupplier,
    setSupplierToDelete,
    setToggleDialogOpen,
    setSupplierToToggle,
    setDetailsOpen,
    setNextActive,
    setIsToggling,
    
    // Handlers
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleRequestToggleActive,
    toggleActive,
    confirmToggleActive,
    handleFormSuccess,
    handleViewDetails,
  };
}
