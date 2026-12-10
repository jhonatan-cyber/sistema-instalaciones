import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { Category } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

export function useCategoriesManagement() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [categoryToToggle, setCategoryToToggle] = useState<Category | null>(null);
  const [nextActive, setNextActive] = useState<boolean>(true);
  const [isToggling, setIsToggling] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [subcategoriesFilter, setSubcategoriesFilter] = useState<string>("all");
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchCategories();
  }, [refreshKey]);

  const fetchCategories = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await apiFetchJson<{ data: Category[]; count: number }>(
        "/api/categories"
      );
      const all = Array.isArray(response.data) ? response.data : [];
      // Solo categorías padre (sin parentId)
      setCategories(all.filter((c) => !c.parentId));
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cargar categorías"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, itemsPerPage, subcategoriesFilter]);

  const filteredCategories = useMemo(() => {
    let filtered = categories;

    // Filter by search query
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter((category) =>
        category.name.toLowerCase().includes(term) ||
        category.description?.toLowerCase().includes(term) ||
        // Also search in subcategories
        category.children?.some(sub => sub.name.toLowerCase().includes(term))
      );
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((category) =>
        statusFilter === "active" ? category.active : !category.active
      );
    }

    // Filter by subcategories
    if (subcategoriesFilter !== "all") {
      if (subcategoriesFilter === "flattened") {
        // Return flattened list: categories + subcategories as separate items
        const flattened: Category[] = [];
        filtered.forEach(category => {
          // Add the parent category
          flattened.push(category);
          // Add children as separate items (if they exist and match filters)
          if (category.children && category.children.length > 0) {
            category.children.forEach(sub => {
              // Check if subcategory matches status filter
              const subMatchesStatus = statusFilter === "all" || 
                (statusFilter === "active" ? sub.active : !sub.active);
              
              if (subMatchesStatus) {
                flattened.push({
                  ...sub,
                  parentId: category.id,
                  parent: {
                    id: category.id,
                    name: category.name
                  }
                } as Category);
              }
            });
          }
        });
        return flattened;
      } else {
        filtered = filtered.filter((category) => {
          const hasSubcategories = (category.children?.length || 0) > 0;
          if (subcategoriesFilter === "parents") {
            return !hasSubcategories;
          } else if (subcategoriesFilter === "with-subcategories") {
            return hasSubcategories;
          }
          return true;
        });
      }
    }

    return filtered;
  }, [categories, search, statusFilter, subcategoriesFilter]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredCategories.length / itemsPerPage));
  }, [filteredCategories.length, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedCategories = useMemo(() => {
    return filteredCategories.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredCategories, currentPage, itemsPerPage]);

  const stats = useMemo(() => {
    const total = categories.length;
    const active = categories.filter((category) => category.active).length;
    const inactive = total - active;
    const totalProducts = categories.reduce(
      (sum, category) => sum + (category._count?.products || 0),
      0
    );
    return { total, active, inactive, totalProducts };
  }, [categories]);

  const handleNew = useCallback(() => {
    setSelectedCategory(null);
    setFormOpen(true);
  }, []);

  const handleAddSubcategory = useCallback((category: Category) => {
    // Crear un objeto que simule una nueva categoría pero con el parentId de la categoría seleccionada
    setSelectedCategory({
      id: '', // ID vacío para indicar que es nueva
      name: '',
      description: null,
      active: true,
      parentId: category.id // La categoría padre
    } as Category);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((category: Category) => {
    setSelectedCategory(category);
    setFormOpen(true);
  }, []);

  const handleEditSubcategory = useCallback((subcategory: Category) => {
    setSelectedCategory(subcategory);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((category: Category) => {
    setCategoryToDelete(category);
    setDeleteDialogOpen(true);
  }, []);

  const handleDeleteSubcategory = useCallback((subcategory: Category) => {
    setCategoryToDelete(subcategory);
    setDeleteDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!categoryToDelete) return;
    try {
      await apiFetchJson(`/api/categories/${categoryToDelete.id}`, {
        method: "DELETE",
      });
      toast.success("Categoría eliminada correctamente");
      setRefreshKey((prev) => prev + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al eliminar categoría"
      );
    } finally {
      setDeleteDialogOpen(false);
      setCategoryToDelete(null);
    }
  }, [categoryToDelete]);

  const handleRequestToggleActive = useCallback((category: Category, active: boolean) => {
    setCategoryToToggle(category);
    setNextActive(active);
    setToggleDialogOpen(true);
  }, []);

  const toggleActive = useCallback(async (category: Category, active: boolean) => {
    try {
      setIsToggling(true);
      await apiFetchJson(`/api/categories/${category.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      });
      toast.success(
        active
          ? "Categoría activada correctamente"
          : "Categoría desactivada correctamente"
      );
      setCategories((prev) =>
        prev.map((c) => (c.id === category.id ? { ...c, active } : c))
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al actualizar estado de la categoría"
      );
    } finally {
      setIsToggling(false);
    }
  }, []);

  const confirmToggleActive = useCallback(async () => {
    if (!categoryToToggle) return;
    await toggleActive(categoryToToggle, nextActive);
    setToggleDialogOpen(false);
    setCategoryToToggle(null);
  }, [categoryToToggle, nextActive, toggleActive]);

  const handleFormSuccess = useCallback((savedCategory?: Category) => {
    if (savedCategory) {
      setCategories(prev => {
        // Si es una subcategoría (tiene parentId), actualizar dentro del padre
        if (savedCategory.parentId) {
          return prev.map(parent => {
            if (parent.id !== savedCategory.parentId) return parent;
            const children = parent.children ?? [];
            const childExists = children.some(c => c.id === savedCategory.id);
            return {
              ...parent,
              children: childExists
                ? children.map(c => c.id === savedCategory.id ? savedCategory : c)
                : [...children, savedCategory],
            };
          });
        }
        // Si es categoría raíz
        const exists = prev.some(c => c.id === savedCategory.id);
        if (exists) {
          return prev.map(c => c.id === savedCategory.id ? savedCategory : c);
        }
        return [...prev, savedCategory];
      });
    }
    setRefreshKey((prev) => prev + 1);
    setSelectedCategory(null);
    setFormOpen(false);
  }, []);

  const emptyMessage = search || statusFilter !== "all" || subcategoriesFilter !== "all"
    ? "No se encontraron categorías con los filtros aplicados"
    : "No hay categorías registradas";

  return {
    // Data
    categories,
    isLoading,
    search,
    statusFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    selectedCategory,
    deleteDialogOpen,
    categoryToDelete,
    toggleDialogOpen,
    categoryToToggle,
    nextActive,
    isToggling,
    paginatedCategories,
    totalPages,
    stats,
    emptyMessage,

    // Refresh
    refresh: () => setRefreshKey((prev) => prev + 1),

    // Setters
    setSearch,
    setStatusFilter,
    setSubcategoriesFilter,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setSelectedCategory,
    setDeleteDialogOpen,
    setCategoryToDelete,
    setToggleDialogOpen,
    setCategoryToToggle,
    setNextActive,
    setIsToggling,
    
    // Handlers
    handleNew,
    handleEdit,
    handleEditSubcategory,
    handleAddSubcategory,
    handleDelete,
    handleDeleteSubcategory,
    confirmDelete,
    handleRequestToggleActive,
    toggleActive,
    confirmToggleActive,
    handleFormSuccess,
  };
}
