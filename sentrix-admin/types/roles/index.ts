export interface Role {
  id: string;
  name: string;
  description?: string | null;
  permissions?: string[] | null;
  status: "active" | "inactive";
  createdAt?: Date | string;
}

export interface RoleWithCount extends Role {
  userCount?: number;
}

export interface RoleWithUsers extends Role {
  users?: Array<{
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    image?: string | null;
    status?: string;
    createdAt?: Date | string;
  }>;
  _count?: {
    users: number;
  };
}

// Tipos para formularios
export interface RoleFormData {
  name: string;
  description?: string;
  permissions: string[];
  status?: string;
}

// Tipos para filtros
export interface RoleFilters {
  search?: string;
  status?: string;
  permissions?: string[];
  page?: number;
  limit?: number;
}

// Tipos para paginación
export interface RolePagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

// Tipos para API responses
export interface RoleListResponse {
  data: RoleWithCount[];
  pagination: RolePagination;
}

export interface RoleDetailResponse {
  data: RoleWithUsers;
}
