"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { VehicleSchema, type VehicleInput } from "@/modules/vehicles/application/validations/vehicle";
import { apiFetchJson } from "@/lib/api-config";
import { toast } from "sonner";
import type { Vehicle, User, UserWithAssignment } from "@/lib/types";
import { logger } from "@/lib/server/logger";
interface UseVehicleFormProps {
  vehicle?: Vehicle | null;
  onSuccess: (vehicle: Vehicle) => void;
  onClose: () => void;
  operatorsOnly?: boolean; // Nueva prop para modo solo operadores
}

export function useVehicleForm({
  vehicle,
  onSuccess,
  onClose,
  operatorsOnly = false,
}: UseVehicleFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [users, setUsers] = useState<UserWithAssignment[]>([]);

  const form = useForm<VehicleInput>({
    resolver: zodResolver(VehicleSchema),
    defaultValues: {
      placa: "",
      marca: "",
      modelo: "",
      color: "",
      anio: undefined,
      descripcion: "",
      operatorIds: [],
    },
  });

  // Fetch all users with assignment metadata
  async function fetchUsers() {
    try {
      let allUsers: User[] = [];

      try {
        const usersData = await apiFetchJson<User[]>("/api/users");
        allUsers = Array.isArray(usersData) ? usersData : [];
      } catch (userError) {
        logger.error("Error fetching users:", userError);
        toast.error("No se pudieron cargar los usuarios");
        allUsers = [];
      }

      let allVehicles: Vehicle[] = [];

      try {
        const vehiclesData = await apiFetchJson<Vehicle[]>("/api/vehicles");
        allVehicles = Array.isArray(vehiclesData) ? vehiclesData : [];
      } catch (vehicleError) {
        logger.error("Error fetching vehicles:", vehicleError);
        toast.error("No se pudieron cargar los vehículos");
        allVehicles = [];
      }

      // Build a map: userId -> { vehicleId, vehicleName }
      const assignmentMap = new Map<string, { vehicleId: string; vehicleName: string }>();
      allVehicles.forEach((v) => {
        // Skip the current vehicle being edited (its operators are selected manually)
        if (vehicle && v.id === vehicle.id) return;
        if (v.operators && Array.isArray(v.operators)) {
          v.operators.forEach((op) => {
            assignmentMap.set(op.id, {
              vehicleId: v.id,
              vehicleName: `${v.placa} ${v.marca} ${v.modelo}`,
            });
          });
        }
      });

      // Get the IDs of operators currently assigned to THIS vehicle
      const currentOperatorIds = new Set(
        vehicle?.operators?.map((op) => op.id) || [],
      );

      // Build UserWithAssignment for ALL users
      const usersWithAssignment: UserWithAssignment[] = allUsers.map((user) => {
        const assignment = assignmentMap.get(user.id);
        return {
          user,
          currentVehicleId: assignment?.vehicleId || null,
          currentVehicleName: assignment?.vehicleName || null,
          isAssignedToCurrent: currentOperatorIds.has(user.id),
        };
      });

      // Sort: currently assigned first, then unassigned, then assigned to others
      usersWithAssignment.sort((a, b) => {
        // Currently assigned to THIS vehicle = priority 0
        const aCurrent = a.isAssignedToCurrent ? 0 : a.currentVehicleId ? 2 : 1;
        const bCurrent = b.isAssignedToCurrent ? 0 : b.currentVehicleId ? 2 : 1;
        if (aCurrent !== bCurrent) return aCurrent - bCurrent;

        // Then sort alphabetically by firstName
        return a.user.firstName.localeCompare(b.user.firstName);
      });

      setUsers(usersWithAssignment);
    } catch (error) {
      logger.error("Unexpected error in fetchUsers:", error);
      toast.error("Error inesperado al cargar datos");
      setUsers([]);
    }
  }

  // Reset form when vehicle changes
  useEffect(() => {
    if (vehicle) {
      form.reset({
        placa: vehicle.placa,
        marca: vehicle.marca,
        modelo: vehicle.modelo,
        color: vehicle.color || "",
        anio: vehicle.anio || undefined,
        descripcion: vehicle.descripcion || "",
        operatorIds: vehicle.operators?.map((o) => o.id) || [],
      });
    } else {
      form.reset({
        placa: "",
        marca: "",
        modelo: "",
        color: "",
        anio: undefined,
        descripcion: "",
        operatorIds: [],
      });
    }
  }, [vehicle, form]);

  // Submit handler
  async function onSubmit(data: VehicleInput) {
    try {
      setIsSubmitting(true);

      if (operatorsOnly && vehicle) {
        // Solo actualizar operadores
        const url = `/api/vehicles/${vehicle.id}/operators`;
        const savedVehicle = await apiFetchJson<Vehicle>(url, {
          method: "PUT",
          body: JSON.stringify({ operatorIds: data.operatorIds }),
        });

        toast.success("Encargados asignados exitosamente", {
          description: `${vehicle.marca} ${vehicle.modelo} (${vehicle.placa})`,
        });

        onSuccess(savedVehicle);
        onClose();
        return;
      }

      // Crear o actualizar vehículo completo
      const url = vehicle ? `/api/vehicles/${vehicle.id}` : "/api/vehicles";
      const method = vehicle ? "PUT" : "POST";

      const savedVehicle = await apiFetchJson<Vehicle>(url, {
        method,
        body: JSON.stringify(data),
      });

      toast.success(
        vehicle
          ? "Vehículo actualizado exitosamente"
          : "Vehículo creado exitosamente",
        {
          description: `${data.marca} ${data.modelo} (${data.placa})`,
        },
      );

      onSuccess(savedVehicle);
      onClose();
      form.reset();
    } catch (error) {
      toast.error(
        operatorsOnly
          ? "Error al asignar encargados"
          : "Error al guardar vehículo",
        {
          description: (error as Error).message || "Error desconocido",
        },
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return {
    form,
    users,
    isSubmitting,
    fetchUsers,
    onSubmit,
    isEditMode: Boolean(vehicle),
  };
}
