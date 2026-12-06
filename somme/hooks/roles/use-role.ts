import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { apiFetchJson } from "@/lib/api-config";
import type {
  Role,
  RoleWithCount,
  RoleWithUsers,
  RoleFilters,
  RolePagination,
} from "@/types/roles";

// Keys para React Query
export const roleKeys = {
  all: ["roles"] as const,
  lists: () => [...roleKeys.all, "list"] as const,
  list: (filters: RoleFilters) => [...roleKeys.lists(), filters] as const,
  details: () => [...roleKeys.all, "detail"] as const,
  detail: (id: string) => [...roleKeys.details(), id] as const,
};

// Hook para obtener lista de roles
export function useRoles(filters: RoleFilters = {}) {
  return useQuery({
    queryKey: roleKeys.list(filters),
    queryFn: async () => {
      const params = new URLSearchParams();

      if (filters.search) params.append("search", filters.search);
      if (filters.status && filters.status !== "all")
        params.append("status", filters.status);
      if (filters.permissions?.length)
        params.append("permissions", filters.permissions.join(","));
      params.append("page", String(filters.page || 1));
      params.append("limit", String(filters.limit || 10));

      const response = await apiFetchJson<{
        data: RoleWithCount[];
        pagination: RolePagination;
      }>(`/api/roles?${params.toString()}`);

      return response;
    },
    staleTime: 1000 * 60 * 5, // 5 minutos
  });
}

// Hook para obtener detalles de un rol
export function useRole(id: string) {
  return useQuery({
    queryKey: roleKeys.detail(id),
    queryFn: async () => {
      const response = await apiFetchJson<RoleWithUsers>(
        `/api/roles/${id}`,
      );
      return response;
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 10, // 10 minutos
  });
}

// Hook para crear rol
export function useCreateRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (data: Omit<Role, "id" | "createdAt">) => {
      const response = await apiFetchJson<{ data: Role }>("/api/roles", {
        method: "POST",
        body: JSON.stringify(data),
      });
      return response.data;
    },
    onSuccess: () => {
      toast.success("Rol creado correctamente");
      queryClient.invalidateQueries({ queryKey: roleKeys.lists() });
    },
    onError: (error: Error) => {
      toast.error("Error al crear rol", {
        description: error.message || "Ocurrió un error inesperado",
      });
    },
  });
}

// Hook para actualizar rol
export function useUpdateRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<Role> }) => {
      const response = await apiFetchJson<{ data: Role }>(`/api/roles/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
      });
      return response.data;
    },
    onSuccess: (_, { id }) => {
      toast.success("Rol actualizado correctamente");
      queryClient.invalidateQueries({ queryKey: roleKeys.lists() });
      queryClient.invalidateQueries({ queryKey: roleKeys.detail(id) });
    },
    onError: (error: Error) => {
      toast.error("Error al actualizar rol", {
        description: error.message || "Ocurrió un error inesperado",
      });
    },
  });
}

// Hook para eliminar rol
export function useDeleteRole() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      await apiFetchJson(`/api/roles/${id}`, {
        method: "DELETE",
      });
      return id;
    },
    onSuccess: () => {
      toast.success("Rol eliminado correctamente");
      queryClient.invalidateQueries({ queryKey: roleKeys.lists() });
    },
    onError: (error: Error) => {
      toast.error("Error al eliminar rol", {
        description: error.message || "Ocurrió un error inesperado",
      });
    },
  });
}

// Hook para cambiar estado de rol
export function useToggleRoleStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await apiFetchJson<{ data: Role }>(
        `/api/roles/${id}/toggle-status`,
        {
          method: "PATCH",
        },
      );
      return response.data;
    },
    onSuccess: (_, id) => {
      toast.success("Estado del rol actualizado correctamente");
      queryClient.invalidateQueries({ queryKey: roleKeys.lists() });
      queryClient.invalidateQueries({ queryKey: roleKeys.detail(id) });
    },
    onError: (error: Error) => {
      toast.error("Error al cambiar estado del rol", {
        description: error.message || "Ocurrió un error inesperado",
      });
    },
  });
}
