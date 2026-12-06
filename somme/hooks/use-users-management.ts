import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import { User } from "@/lib/types";
import { apiFetchJson, getApiUrl } from "@/lib/api-config";

interface UserWithDetails extends User {
  roleDetails?: {
    id: string;
    name: string;
    description?: string | null;
  };
}

export function useUsersManagement() {
  const [users, setUsers] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [userToDelete, setUserToDelete] = useState<User | null>(null);
  const [userToToggle, setUserToToggle] = useState<User | null>(null);
  const [isTogglingStatus, setIsTogglingStatus] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [userDetails, setUserDetails] = useState<UserWithDetails | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);
  const [payrollSettingsOpen, setPayrollSettingsOpen] = useState(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await apiFetchJson<User[]>("/api/users");
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cargar usuarios"
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, itemsPerPage]);

  const filteredUsers = useMemo(() => {
    let filtered = users;

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((user) =>
        `${user.firstName} ${user.lastName}`.toLowerCase().includes(query) ||
        user.email.toLowerCase().includes(query) ||
        user.phone?.toLowerCase().includes(query) ||
        user.role?.toLowerCase().includes(query)
      );
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((user) =>
        statusFilter === "active" ? user.status === "active" : user.status !== "active"
      );
    }

    return filtered;
  }, [users, searchQuery, statusFilter]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredUsers.length / itemsPerPage));
  }, [filteredUsers.length, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedUsers = useMemo(() => {
    return filteredUsers.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredUsers, currentPage, itemsPerPage]);

  const stats = useMemo(() => {
    const total = users.length;
    const active = users.filter((user) => user.status === "active").length;
    const inactive = total - active;
    return { total, active, inactive };
  }, [users]);

  const handleNew = useCallback(() => {
    setSelectedUser(null);
    setIsDialogOpen(true);
  }, []);

  const handleEdit = useCallback((user: User) => {
    setSelectedUser(user);
    setIsDialogOpen(true);
  }, []);

  const handleDelete = useCallback((user: User) => {
    setUserToDelete(user);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!userToDelete) return;
    try {
      await apiFetchJson(`/api/users/${userToDelete.id}`, {
        method: "DELETE",
      });
      toast.success("Usuario eliminado correctamente");
      setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));
      setUserToDelete(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al eliminar usuario"
      );
    }
  }, [userToDelete]);

  const handleToggleStatus = useCallback((user: User, active: boolean) => {
    setUserToToggle(user);
    setIsTogglingStatus(true);
    toggleUserStatus(user, active);
  }, []);

  const toggleUserStatus = useCallback(async (user: User, active: boolean) => {
    try {
      await apiFetchJson(`/api/users/${user.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status: active ? "active" : "inactive" }),
      });
      toast.success(
        active ? "Usuario activado correctamente" : "Usuario desactivado correctamente"
      );
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: active ? "active" : "inactive" } : u))
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cambiar estado del usuario"
      );
    } finally {
      setIsTogglingStatus(false);
      setUserToToggle(null);
    }
  }, []);

  const handleViewDetails = useCallback(async (user: User) => {
    try {
      setIsLoadingDetails(true);
      setUserDetails(user);
      setDetailsOpen(true);
    } catch (error) {
      toast.error("Error al cargar detalles del usuario");
    } finally {
      setIsLoadingDetails(false);
    }
  }, []);

  const handleFormSuccess = useCallback(() => {
    fetchUsers();
    setIsDialogOpen(false);
    setSelectedUser(null);
  }, [fetchUsers]);

  const emptyMessage = searchQuery || statusFilter !== "all"
    ? "No se encontraron usuarios con los filtros aplicados"
    : "No hay usuarios registrados";

  return {
    // Data
    users,
    isLoading,
    searchQuery,
    statusFilter,
    itemsPerPage,
    currentPage,
    isDialogOpen,
    selectedUser,
    userToDelete,
    userToToggle,
    isTogglingStatus,
    detailsOpen,
    userDetails,
    isLoadingDetails,
    payrollSettingsOpen,
    
    // Computed
    filteredUsers,
    paginatedUsers,
    totalPages,
    stats,
    emptyMessage,
    
    // Setters
    setSearchQuery,
    setStatusFilter,
    setItemsPerPage,
    setCurrentPage,
    setIsDialogOpen,
    setSelectedUser,
    setUserToDelete,
    setUserToToggle,
    setDetailsOpen,
    setUserDetails,
    setPayrollSettingsOpen,
    
    // Handlers
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleToggleStatus,
    handleViewDetails,
    handleFormSuccess,
  };
}
