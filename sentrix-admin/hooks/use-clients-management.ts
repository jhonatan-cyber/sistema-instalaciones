import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { Client } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

export function useClientsManagement() {
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [clientToToggle, setClientToToggle] = useState<Client | null>(null);
  const [nextActive, setNextActive] = useState<boolean>(true);
  const [isToggling, setIsToggling] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchClients();
  }, [refreshKey]);

  const fetchClients = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);

      const data = await apiFetchJson<Client[]>(`/api/clients?${params}`);
      setClients(Array.isArray(data) ? data : []);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cargar clientes"
      );
    } finally {
      setIsLoading(false);
    }
  }, [search]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, itemsPerPage]);

  const filteredClients = useMemo(() => {
    let filtered = clients;

    // Filter by search query
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter((client) =>
        `${client.firstName} ${client.lastName}`.toLowerCase().includes(term) ||
        client.ci?.toLowerCase().includes(term) ||
        client.phone?.toLowerCase().includes(term) ||
        client.address?.toLowerCase().includes(term)
      );
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((client) =>
        statusFilter === "active" ? client.active : !client.active
      );
    }

    return filtered;
  }, [clients, search, statusFilter]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredClients.length / itemsPerPage));
  }, [filteredClients.length, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedClients = useMemo(() => {
    return filteredClients.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredClients, currentPage, itemsPerPage]);

  const stats = useMemo(() => {
    const total = clients.length;
    const active = clients.filter((client) => client.active).length;
    const inactive = total - active;
    const totalPurchases = clients.reduce((sum, client) => sum + client.totalPurchases, 0);
    const clientsWithPhone = clients.filter((client) => client.phone).length;
    const clientsWithAddress = clients.filter((client) => client.address).length;
    return { total, active, inactive, totalPurchases, clientsWithPhone, clientsWithAddress };
  }, [clients]);

  const handleNew = useCallback(() => {
    setSelectedClient(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((client: Client) => {
    setSelectedClient(client);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((client: Client) => {
    setClientToDelete(client);
    setDeleteDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!clientToDelete) return;
    try {
      await apiFetchJson(`/api/clients/${clientToDelete.id}`, {
        method: "DELETE",
      });
      toast.success("Cliente eliminado correctamente");
      setRefreshKey((prev) => prev + 1);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al eliminar cliente"
      );
    } finally {
      setDeleteDialogOpen(false);
      setClientToDelete(null);
    }
  }, [clientToDelete]);

  const handleRequestToggleActive = useCallback((client: Client, active: boolean) => {
    setClientToToggle(client);
    setNextActive(active);
    setToggleDialogOpen(true);
  }, []);

  const toggleActive = useCallback(async (client: Client, active: boolean) => {
    try {
      setIsToggling(true);
      await apiFetchJson(`/api/clients/${client.id}`, {
        method: "PATCH",
        body: JSON.stringify({ active }),
      });
      toast.success(
        active
          ? "Cliente activado correctamente"
          : "Cliente desactivado correctamente"
      );
      setClients((prev) =>
        prev.map((c) => (c.id === client.id ? { ...c, active } : c))
      );
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Error al actualizar estado del cliente"
      );
    } finally {
      setIsToggling(false);
    }
  }, []);

  const confirmToggleActive = useCallback(async () => {
    if (!clientToToggle) return;
    await toggleActive(clientToToggle, nextActive);
    setToggleDialogOpen(false);
    setClientToToggle(null);
  }, [clientToToggle, nextActive, toggleActive]);

  const handleViewDetails = useCallback((client: Client) => {
    setSelectedClient(client);
    setDetailsOpen(true);
  }, []);

  const handleFormSuccess = useCallback(() => {
    setRefreshKey((prev) => prev + 1);
    setSelectedClient(null);
    setFormOpen(false);
  }, []);

  const emptyMessage = search || statusFilter !== "all"
    ? "No se encontraron clientes con los filtros aplicados"
    : "No hay clientes registrados";

  return {
    // Data
    clients,
    isLoading,
    search,
    statusFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    deleteDialogOpen,
    selectedClient,
    clientToDelete,
    toggleDialogOpen,
    clientToToggle,
    nextActive,
    isToggling,
    detailsOpen,
    
    // Computed
    filteredClients,
    paginatedClients,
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
    setSelectedClient,
    setClientToDelete,
    setToggleDialogOpen,
    setClientToToggle,
    setNextActive,
    setDetailsOpen,
    
    // Handlers
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleRequestToggleActive,
    toggleActive,
    confirmToggleActive,
    handleViewDetails,
    handleFormSuccess,
  };
}
