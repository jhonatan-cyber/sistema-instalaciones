import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { Brand } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

export function useBrandsManagement() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState<Brand | null>(null);
  const [brandToDelete, setBrandToDelete] = useState<Brand | null>(null);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [brandToToggle, setBrandToToggle] = useState<Brand | null>(null);
  const [nextActive, setNextActive] = useState<boolean>(true);
  const [isToggling, setIsToggling] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchBrands();
  }, [refreshKey]);

  const fetchBrands = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await apiFetchJson<{ data: Brand[]; count: number }>(
        "/api/brands"
      );
      setBrands(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cargar marcas"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, itemsPerPage]);

  const filteredBrands = useMemo(() => {
    let filtered = brands;

    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter((brand) =>
        brand.name.toLowerCase().includes(term)
      );
    }

    if (statusFilter !== "all") {
      filtered = filtered.filter((brand) =>
        statusFilter === "active" ? brand.active : !brand.active
      );
    }

    return filtered;
  }, [brands, search, statusFilter]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredBrands.length / itemsPerPage));
  }, [filteredBrands.length, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedBrands = useMemo(() => {
    return filteredBrands.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredBrands, currentPage, itemsPerPage]);

  const stats = useMemo(() => {
    const total = brands.length;
    const active = brands.filter((brand) => brand.active).length;
    const inactive = total - active;
    const totalProducts = brands.reduce(
      (sum, brand) => sum + (brand._count?.products || 0),
      0
    );
    return { total, active, inactive, totalProducts };
  }, [brands]);

  const handleNew = useCallback(() => {
    setSelectedBrand(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((brand: Brand) => {
    setSelectedBrand(brand);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((brand: Brand) => {
    setBrandToDelete(brand);
    setDeleteDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!brandToDelete) return;
    try {
      await apiFetchJson(`/api/brands/${brandToDelete.id}`, {
        method: "DELETE",
      });
      toast.success("Marca eliminada correctamente");
      setRefreshKey((prev) => prev + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al eliminar marca"
      );
    } finally {
      setDeleteDialogOpen(false);
      setBrandToDelete(null);
    }
  }, [brandToDelete]);

  const handleRequestToggleActive = useCallback((brand: Brand, active: boolean) => {
    setBrandToToggle(brand);
    setNextActive(active);
    setToggleDialogOpen(true);
  }, []);

  const toggleActive = useCallback(async (brand: Brand, active: boolean) => {
    try {
      setIsToggling(true);
      await apiFetchJson(`/api/brands/${brand.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      });
      toast.success(
        active
          ? "Marca activada correctamente"
          : "Marca desactivada correctamente"
      );
      setBrands((prev) =>
        prev.map((b) => (b.id === brand.id ? { ...b, active } : b))
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al actualizar estado de la marca"
      );
    } finally {
      setIsToggling(false);
    }
  }, []);

  const confirmToggleActive = useCallback(async () => {
    if (!brandToToggle) return;
    await toggleActive(brandToToggle, nextActive);
    setToggleDialogOpen(false);
    setBrandToToggle(null);
  }, [brandToToggle, nextActive, toggleActive]);

  const handleFormSuccess = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
    setSelectedBrand(null);
    setFormOpen(false);
  }, []);

  const emptyMessage = search || statusFilter !== "all"
    ? "No se encontraron marcas con los filtros aplicados"
    : "No hay marcas registradas";

  return {
    brands,
    isLoading,
    search,
    statusFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    selectedBrand,
    deleteDialogOpen,
    brandToDelete,
    toggleDialogOpen,
    brandToToggle,
    nextActive,
    isToggling,
    paginatedBrands,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setSelectedBrand,
    setDeleteDialogOpen,
    setBrandToDelete,
    setToggleDialogOpen,
    setBrandToToggle,
    setNextActive,
    setIsToggling,
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleRequestToggleActive,
    toggleActive,
    confirmToggleActive,
    handleFormSuccess,
  };
}
