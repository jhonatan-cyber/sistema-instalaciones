import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { Category } from "@/lib/types";
import type { SubcategoryResponse } from "@/modules/subcategories/application/ports/subcategory-repository";
import { apiFetchJson } from "@/lib/api-config";

export function useSubcategoriesManagement() {
  const [subcategories, setSubcategories] = useState<SubcategoryResponse[]>([]);
  const [categories, setCategories] = useState<Category[]>([]); // padres para el selector
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [selectedSubcategory, setSelectedSubcategory] = useState<SubcategoryResponse | null>(null);
  const [subcategoryToDelete, setSubcategoryToDelete] = useState<SubcategoryResponse | null>(null);
  const [subcategoryToToggle, setSubcategoryToToggle] = useState<SubcategoryResponse | null>(null);
  const [nextActive, setNextActive] = useState(true);
  const [isToggling, setIsToggling] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [parentFilter, setParentFilter] = useState("all");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchData();
  }, [refreshKey]);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      const [subRes, catRes] = await Promise.all([
        apiFetchJson<{ data: SubcategoryResponse[] }>("/api/subcategories"),
        apiFetchJson<{ data: Category[] }>("/api/categories?active=true&parentOnly=true"),
      ]);
      setSubcategories(Array.isArray(subRes.data) ? subRes.data : []);
      // Solo categorías padre activas para el selector
      const cats = Array.isArray(catRes.data) ? catRes.data : [];
      setCategories(cats);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al cargar datos");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { setCurrentPage(1); }, [search, statusFilter, parentFilter, itemsPerPage]);

  const filteredSubcategories = useMemo(() => {
    let filtered = subcategories;
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter((s) =>
        s.name.toLowerCase().includes(term) ||
        s.description?.toLowerCase().includes(term) ||
        s.parent?.name.toLowerCase().includes(term)
      );
    }
    if (statusFilter !== "all") {
      filtered = filtered.filter((s) =>
        statusFilter === "active" ? s.active : !s.active
      );
    }
    if (parentFilter !== "all") {
      filtered = filtered.filter((s) => s.parentId === parentFilter);
    }
    return filtered;
  }, [subcategories, search, statusFilter, parentFilter]);

  const totalPages = useMemo(
    () => Math.max(1, Math.ceil(filteredSubcategories.length / itemsPerPage)),
    [filteredSubcategories.length, itemsPerPage]
  );

  const paginatedSubcategories = useMemo(
    () => filteredSubcategories.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage),
    [filteredSubcategories, currentPage, itemsPerPage]
  );

  const stats = useMemo(() => {
    const total = subcategories.length;
    const active = subcategories.filter((s) => s.active).length;
    const inactive = total - active;
    const totalProducts = subcategories.reduce((sum, s) => sum + s._count.subProducts, 0);
    return { total, active, inactive, totalProducts };
  }, [subcategories]);

  const handleNew = useCallback(() => {
    setSelectedSubcategory(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((subcategory: SubcategoryResponse) => {
    setSelectedSubcategory(subcategory);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((subcategory: SubcategoryResponse) => {
    setSubcategoryToDelete(subcategory);
    setDeleteDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!subcategoryToDelete) return;
    try {
      await apiFetchJson(`/api/subcategories/${subcategoryToDelete.id}`, { method: "DELETE" });
      toast.success("Subcategoría eliminada");
      setRefreshKey((k) => k + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al eliminar");
    } finally {
      setDeleteDialogOpen(false);
      setSubcategoryToDelete(null);
    }
  }, [subcategoryToDelete]);

  const handleRequestToggleActive = useCallback((subcategory: SubcategoryResponse, active: boolean) => {
    setSubcategoryToToggle(subcategory);
    setNextActive(active);
    setToggleDialogOpen(true);
  }, []);

  const confirmToggleActive = useCallback(async () => {
    if (!subcategoryToToggle) return;
    try {
      setIsToggling(true);
      await apiFetchJson(`/api/subcategories/${subcategoryToToggle.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active: nextActive }),
      });
      toast.success(nextActive ? "Subcategoría activada" : "Subcategoría desactivada");
      setRefreshKey((k) => k + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Error al actualizar estado");
    } finally {
      setIsToggling(false);
      setToggleDialogOpen(false);
      setSubcategoryToToggle(null);
    }
  }, [subcategoryToToggle, nextActive]);

  const handleFormSuccess = useCallback(() => {
    setRefreshKey((k) => k + 1);
    setSelectedSubcategory(null);
    setFormOpen(false);
  }, []);

  const emptyMessage = search || statusFilter !== "all" || parentFilter !== "all"
    ? "No se encontraron subcategorías con los filtros aplicados"
    : "No hay subcategorías registradas";

  return {
    subcategories,
    categories,
    isLoading,
    search,
    statusFilter,
    parentFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    selectedSubcategory,
    deleteDialogOpen,
    subcategoryToDelete,
    toggleDialogOpen,
    subcategoryToToggle,
    nextActive,
    isToggling,
    paginatedSubcategories,
    totalPages,
    stats,
    emptyMessage,
    setSearch,
    setStatusFilter,
    setParentFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setSelectedSubcategory,
    setDeleteDialogOpen,
    setToggleDialogOpen,
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleRequestToggleActive,
    confirmToggleActive,
    handleFormSuccess,
  };
}
