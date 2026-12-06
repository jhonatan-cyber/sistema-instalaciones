"use client";

import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/query-client";
import { apiFetchJson } from "@/lib/api-config";
import type { Vehicle } from "@/lib/types";
import { logger } from "@/lib/server/logger";

const vehiculosKey = ["vehicles"] as const;

/**
 * Hook para obtener la lista de vehículos
 */
export function useVehiculos() {
    const { data: vehiculos, isLoading, isError, refetch } = useQuery<Vehicle[]>({
        queryKey: vehiculosKey,
        queryFn: () => apiFetchJson<Vehicle[]>('/api/vehicles'),
    });

    return {
        vehiculos,
        isLoading,
        isError,
        mutate: refetch
    };
}

/**
 * Función para actualizar un vehículo
 */
export async function updateVehiculo(id: string, data: Partial<Vehicle>) {
    try {
        const result = await apiFetchJson<Vehicle>(`/api/vehicles/${id}`, {
            method: 'PUT',
            body: JSON.stringify(data),
        });

        queryClient.invalidateQueries({ queryKey: vehiculosKey });

        return result;
    } catch (error) {
        logger.error('Error updating vehicle:', error);
        throw error;
    }
}