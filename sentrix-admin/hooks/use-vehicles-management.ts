import { useState, useEffect, useMemo, useCallback } from "react";
import { toast } from "sonner";
import type { Vehicle } from "@/lib/types";
import { apiFetchJson } from "@/lib/api-config";

interface VehicleStats {
  total: number;
  active: number;
  inactive: number;
  withOperators: number;
}

export function useVehiclesManagement() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [toggleDialogOpen, setToggleDialogOpen] = useState(false);
  const [vehicleToToggle, setVehicleToToggle] = useState<Vehicle | null>(null);
  const [nextActive, setNextActive] = useState<boolean>(true);
  const [isToggling, setIsToggling] = useState(false);
  const [assignOperatorsOpen, setAssignOperatorsOpen] = useState(false);
  const [vehicleToAssign, setVehicleToAssign] = useState<Vehicle | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [itemsPerPage, setItemsPerPage] = useState<number>(10);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    fetchVehicles();
  }, [refreshKey]);

  const fetchVehicles = useCallback(async () => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (statusFilter !== "all") params.append("status", statusFilter);

      const url = `/api/vehicles${params.toString() ? `?${params.toString()}` : ""}`;
      const response = await apiFetchJson<Vehicle[]>(url);
      setVehicles(response);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cargar vehículos"
      );
    } finally {
      setIsLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, statusFilter, itemsPerPage]);

  const filteredVehicles = useMemo(() => {
    let filtered = vehicles;

    // Apply additional client-side filtering if needed
    if (search) {
      const term = search.toLowerCase();
      filtered = filtered.filter((vehicle) =>
        vehicle.placa.toLowerCase().includes(term) ||
        vehicle.marca.toLowerCase().includes(term) ||
        vehicle.modelo.toLowerCase().includes(term) ||
        vehicle.color?.toLowerCase().includes(term) ||
        vehicle.descripcion?.toLowerCase().includes(term)
      );
    }

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter((vehicle) => {
        switch (statusFilter) {
          case "active":
            return vehicle.activo;
          case "inactive":
            return !vehicle.activo;
          case "withOperators":
            return vehicle.operators && vehicle.operators.length > 0;
          default:
            return true;
        }
      });
    }

    return filtered;
  }, [vehicles, search, statusFilter]);

  const totalPages = useMemo(() => {
    return Math.max(1, Math.ceil(filteredVehicles.length / itemsPerPage));
  }, [filteredVehicles.length, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedVehicles = useMemo(() => {
    return filteredVehicles.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );
  }, [filteredVehicles, currentPage, itemsPerPage]);

  const stats = useMemo((): VehicleStats => {
    const total = vehicles.length;
    const active = vehicles.filter((v) => v.activo).length;
    const inactive = vehicles.filter((v) => !v.activo).length;
    const withOperators = vehicles.filter((v) => v.operators && v.operators.length > 0).length;
    return { total, active, inactive, withOperators };
  }, [vehicles]);

  const handleNew = useCallback(() => {
    setSelectedVehicle(null);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
    setFormOpen(true);
  }, []);

  const handleDelete = useCallback((vehicle: Vehicle) => {
    setVehicleToDelete(vehicle);
    setDeleteDialogOpen(true);
  }, []);

  const confirmDelete = useCallback(async () => {
    if (!vehicleToDelete) return;
    try {
      await apiFetchJson(`/api/vehicles/${vehicleToDelete.id}`, {
        method: "DELETE",
      });
      
      // Remover el vehículo del estado local
      setVehicles(prevVehicles => 
        prevVehicles.filter(vehicle => vehicle.id !== vehicleToDelete.id)
      );
      
      toast.success("Vehículo eliminado correctamente");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al eliminar vehículo"
      );
    } finally {
      setDeleteDialogOpen(false);
      setVehicleToDelete(null);
    }
  }, [vehicleToDelete]);

  const handleToggleStatus = useCallback((vehicle: Vehicle, active: boolean) => {
    setVehicleToToggle(vehicle);
    setNextActive(active);
    setToggleDialogOpen(true);
  }, []);

  const handleAssignOperators = useCallback((vehicle: Vehicle) => {
    setVehicleToAssign(vehicle);
    setAssignOperatorsOpen(true);
  }, []);

  const confirmToggleStatus = useCallback(async () => {
    if (!vehicleToToggle) return;
    try {
      setIsToggling(true);
      const updatedVehicle = await apiFetchJson<Vehicle>(`/api/vehicles/${vehicleToToggle.id}/toggle`, {
        method: "PATCH",
        body: JSON.stringify({ active: nextActive }),
      });
      
      // Actualizar solo el vehículo específico en el estado local
      setVehicles(prevVehicles => 
        prevVehicles.map(vehicle => 
          vehicle.id === vehicleToToggle.id ? updatedVehicle : vehicle
        )
      );
      
      toast.success(
        `Vehículo ${nextActive ? "activado" : "desactivado"} correctamente`
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Error al cambiar estado del vehículo"
      );
    } finally {
      setIsToggling(false);
      setToggleDialogOpen(false);
      setVehicleToToggle(null);
    }
  }, [vehicleToToggle, nextActive]);

  const handleFormSuccess = useCallback((updatedVehicle?: Vehicle) => {
    if (updatedVehicle) {
      if (selectedVehicle) {
        // Actualizar vehículo existente
        setVehicles(prevVehicles => 
          prevVehicles.map(vehicle => 
            vehicle.id === updatedVehicle.id ? updatedVehicle : vehicle
          )
        );
      } else {
        // Agregar nuevo vehículo
        setVehicles(prevVehicles => [updatedVehicle, ...prevVehicles]);
      }
    } else {
      // Fallback: recargar datos si no se proporciona el vehículo actualizado
      setRefreshKey((prev) => prev + 1);
    }
    setSelectedVehicle(null);
    setFormOpen(false);
  }, [selectedVehicle]);

  const handleAssignSuccess = useCallback((updatedVehicle: Vehicle) => {
    // Actualizar solo el vehículo específico en el estado local
    setVehicles(prevVehicles => 
      prevVehicles.map(vehicle => 
        vehicle.id === updatedVehicle.id ? updatedVehicle : vehicle
      )
    );
    setVehicleToAssign(null);
    setAssignOperatorsOpen(false);
  }, []);

  const emptyMessage = search || statusFilter !== "all"
    ? "No se encontraron vehículos con los filtros aplicados"
    : "No hay vehículos registrados";

  return {
    // Data
    vehicles,
    isLoading,
    search,
    statusFilter,
    itemsPerPage,
    currentPage,
    formOpen,
    deleteDialogOpen,
    selectedVehicle,
    vehicleToDelete,
    toggleDialogOpen,
    vehicleToToggle,
    nextActive,
    isToggling,
    assignOperatorsOpen,
    vehicleToAssign,
    paginatedVehicles,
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
    setSelectedVehicle,
    setVehicleToDelete,
    setToggleDialogOpen,
    setVehicleToToggle,
    setNextActive,
    setAssignOperatorsOpen,
    setVehicleToAssign,
    
    // Handlers
    handleNew,
    handleEdit,
    handleDelete,
    confirmDelete,
    handleToggleStatus,
    confirmToggleStatus,
    handleFormSuccess,
    handleAssignOperators,
    handleAssignSuccess,
  };
}
