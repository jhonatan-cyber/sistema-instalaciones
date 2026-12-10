import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetchJson } from "@/lib/api-config";
import { InstallationKitInput } from "@/modules/installation-kits/application/validations/installation-kit";
import { InstallationKit } from "@/lib/types";

// Tipos para las respuestas de la API
interface InstallationKitsResponse {
  kits: InstallationKit[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

interface InstallationKitsFilters {
  search?: string;
  status?: "all" | "active" | "inactive" | "discontinued";
  priceMin?: number;
  priceMax?: number;
  installationIncluded?: boolean;
  page?: number;
  limit?: number;
}

// Hook para obtener la lista de kits
export function useInstallationKits(filters: InstallationKitsFilters = {}) {
  const queryParams = new URLSearchParams();

  if (filters.status && filters.status !== "all") {
    queryParams.append("status", filters.status);
  }
  if (filters.search) {
    queryParams.append("search", filters.search);
  }
  if (filters.page) {
    queryParams.append("page", filters.page.toString());
  }
  if (filters.limit) {
    queryParams.append("limit", filters.limit.toString());
  }

  return useQuery({
    queryKey: ["installation-kits", filters],
    queryFn: () =>
      apiFetchJson<InstallationKitsResponse>(
        `/api/installation-kits?${queryParams}`,
      ),
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

// Hook para obtener un kit específico
export function useInstallationKit(id: string) {
  return useQuery({
    queryKey: ["installation-kit", id],
    queryFn: () =>
      apiFetchJson<InstallationKit>(`/api/installation-kits/${id}`),
    enabled: !!id,
    staleTime: 5 * 60 * 1000, // 5 minutos
  });
}

// Hook para crear un kit
export function useCreateInstallationKit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Partial<InstallationKitInput>) => {
      const response = await apiFetchJson<InstallationKit>(
        "/api/installation-kits",
        {
          method: "POST",
          body: JSON.stringify(data),
        },
      );
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["installation-kits"] });
    },
  });
}

// Hook para actualizar un kit
export function useUpdateInstallationKit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      data,
    }: {
      id: string;
      data: Partial<InstallationKitInput>;
    }) => {
      const response = await apiFetchJson<InstallationKit>(
        `/api/installation-kits/${id}`,
        {
          method: "PUT",
          body: JSON.stringify(data),
        },
      );
      return response;
    },
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ["installation-kits"] });
      queryClient.invalidateQueries({ queryKey: ["installation-kit", id] });
    },
  });
}

// Hook para eliminar un kit
export function useDeleteInstallationKit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await apiFetchJson(`/api/installation-kits/${id}`, {
        method: "DELETE",
      });
      return id;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["installation-kits"] });
    },
  });
}

// Hook para cambiar estado de un kit
export function useToggleInstallationKitStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await apiFetchJson<InstallationKit>(
        `/api/installation-kits/${id}/toggle-status`,
        {
          method: "PATCH",
        },
      );
      return response;
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["installation-kits"] });
      queryClient.invalidateQueries({ queryKey: ["installation-kit", id] });
    },
  });
}

// Hook para gestión completa de kits (similar a otros management hooks)
export function useInstallationKitsManagement(
  filters?: InstallationKitsFilters,
) {
  const {
    data: kitsData,
    isLoading,
    error,
    refetch,
  } = useInstallationKits(filters || {});

  const createMutation = useCreateInstallationKit();
  const updateMutation = useUpdateInstallationKit();
  const deleteMutation = useDeleteInstallationKit();

  const handleCreate = async (data: Partial<InstallationKitInput>) => {
    return createMutation.mutateAsync(data);
  };

  const handleUpdate = async (
    id: string,
    data: Partial<InstallationKitInput>,
  ) => {
    return updateMutation.mutateAsync({ id, data });
  };

  const handleDelete = async (id: string) => {
    return deleteMutation.mutateAsync(id);
  };

  return {
    kits: kitsData?.kits || [],
    pagination: kitsData?.pagination,
    isLoading,
    error,
    refetch,
    handleCreate,
    handleUpdate,
    handleDelete,
    isCreating: createMutation.isPending,
    isUpdating: updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  };
}
