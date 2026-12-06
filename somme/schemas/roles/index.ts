import { z } from "zod";
import type { RoleFormData } from "@/types/roles";

// Schema para validación de roles
export const RoleSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2, "El nombre debe tener al menos 2 caracteres").max(50, "Máximo 50 caracteres"),
  description: z.string().max(200, "Máximo 200 caracteres").optional(),
  permissions: z.array(z.string()).min(1, "Debe seleccionar al menos un permiso"),
  status: z.enum(["active", "inactive"]).default("active"),
});

// Schema para filtros
export const RoleFiltersSchema = z.object({
  search: z.string().optional(),
  status: z.enum(["active", "inactive", "all"]).default("all"),
  permissions: z.array(z.string()).optional(),
  page: z.number().min(1).default(1),
  limit: z.number().min(1).max(100).default(10),
});

// Schema para paginación
export const RolePaginationSchema = z.object({
  page: z.number().min(1),
  limit: z.number().min(1).max(100),
  total: z.number().min(0),
  totalPages: z.number().min(0),
});

// Tipos inferidos
export type RoleFormValues = z.infer<typeof RoleSchema>;
export type RoleFiltersValues = z.infer<typeof RoleFiltersSchema>;
export type RolePaginationValues = z.infer<typeof RolePaginationSchema>;

// Validación de formulario
export function validateRoleForm(data: RoleFormData): RoleFormValues {
  return RoleSchema.parse(data);
}

// Validación de filtros
export function validateRoleFilters(data: unknown): RoleFiltersValues {
  return RoleFiltersSchema.parse(data);
}
