import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { Branch } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

export function useBranchesManagement() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState<Branch | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [branchToDelete, setBranchToDelete] = useState<Branch | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [branchToToggle, setBranchToToggle] = useState<Branch | null>(null);
  const [nextActive, setNextActive] = useState(true);
  const [isToggling, setIsToggling] = useState(false);

  useEffect(() => {
    fetchBranches();
  }, [refreshKey]);

  const fetchBranches = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiFetchJson<Branch[]>("/api/branches");
      setBranches(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cargar sucursales"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, itemsPerPage]);

  const filteredBranches = useMemo(() => {
    if (!search) return branches;
    const term = search.toLowerCase();
    return branches.filter((branch) => {
      const address = branch.address ?? "";
      const phone = branch.phone ?? "";
      const email = branch.email ?? "";
      return (
        branch.name.toLowerCase().includes(term) ||
        address.toLowerCase().includes(term) ||
        phone.toLowerCase().includes(term) ||
        email.toLowerCase().includes(term)
      );
    });
  }, [branches, search]);

  const totalPages = useMemo(() => {
    return Math.max(
      1,
      Math.ceil(filteredBranches.length / itemsPerPage)
    );
  }, [filteredBranches.length, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedBranches = useMemo(() => {
    return filteredBranches.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredBranches, currentPage, itemsPerPage]);

  const stats = useMemo(() => {
    const totalBranches = branches.length;
    const activeBranches = branches.filter((branch) => branch.active).length;
    const inactiveBranches = totalBranches - activeBranches;
    return {
      total: totalBranches,
      active: activeBranches,
      inactive: inactiveBranches,
    };
  }, [branches]);

  const handleNew = useCallback(() => {
    setSelectedBranch(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((branch: Branch) => {
    setSelectedBranch(branch);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((branch: Branch) => {
    setBranchToDelete(branch);
    setDeleteDialogOpen(true);
  }, []);

  const handleRequestToggleActive = useCallback((branch: Branch, active: boolean) => {
    setBranchToToggle(branch);
    setNextActive(active);
    setToggleDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!branchToDelete) return;
    try {
      await apiFetchJson(`/api/branches/${branchToDelete.id}`, {
        method: "DELETE",
      });
      toast.success("Sucursal eliminada correctamente");
      setRefreshKey((prev) => prev + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al eliminar sucursal"
      );
    } finally {
      setDeleteDialogOpen(false);
      setBranchToDelete(null);
    }
  }, [branchToDelete]);

  const handleFormSuccess = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
    setSelectedBranch(null);
  }, []);

  const toggleActive = useCallback(async (branch: Branch, active: boolean) => {
    try {
      setIsToggling(true);
      await apiFetchJson(`/api/branches/${branch.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      });
      toast.success(
        active
          ? "Sucursal activada correctamente"
          : "Sucursal desactivada correctamente"
      );
      setBranches((prev) =>
        prev.map((b) => (b.id === branch.id ? { ...b, active } : b))
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al actualizar estado de la sucursal"
      );
    } finally {
      setIsToggling(false);
    }
  }, []);

  const confirmToggleActive = useCallback(async () => {
    if (!branchToToggle) return;
    await toggleActive(branchToToggle, nextActive);
    setToggleDialogOpen(false);
    setBranchToToggle(null);
  }, [branchToToggle, nextActive, toggleActive]);

  const emptyMessage = search
    ? "No se encontraron sucursales"
    : "No hay sucursales registradas";

  return {
    // Data
    branches,
    isLoading,
    search,
    itemsPerPage,
    currentPage,
    formOpen,
    selectedBranch,
    deleteDialogOpen,
    branchToDelete,
    toggleDialogOpen,
    branchToToggle,
    nextActive,
    isToggling,
    
    // Computed
    filteredBranches,
    paginatedBranches,
    totalPages,
    stats,
    emptyMessage,
    
    // Actions
    setSearch,
    setItemsPerPage,
    setCurrentPage,
    setFormOpen,
    setSelectedBranch,
    setDeleteDialogOpen,
    setBranchToDelete,
    setToggleDialogOpen,
    setBranchToToggle,
    setNextActive,
    setIsToggling,
    
    // Handlers
    handleNew,
    handleEdit,
    handleDelete,
    handleRequestToggleActive,
    confirmDelete,
    handleFormSuccess,
    toggleActive,
    confirmToggleActive,
  };
}
