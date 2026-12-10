import { apiRequest } from "./api-client"
import type {
  MobileClient,
  MobileClientInput,
  MobileManagedUser,
  MobilePermissionsConfiguration,
  MobileRole,
  MobileRoleDeleteResult,
  MobileRoleInput,
  MobileRoleListResponse,
  MobileRolePermissionsResponse,
  MobileRolePermissionsUpdateResponse,
  MobileRoleToggleResult,
  MobileSupplier,
  MobileSupplierInput,
  MobileSupplierManagementData,
  MobileSupplierPriceHistoryItem,
  MobileUserInput,
  MobileUserManagementData,
} from "../types/mobile"

function authorizationHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export * from "./mobile-api-branches-brands"

export function getClients(
  token: string,
  search?: string,
): Promise<MobileClient[]> {
  const query = new URLSearchParams()
  const normalizedSearch = search?.trim()
  if (normalizedSearch) query.set("search", normalizedSearch)
  const queryString = query.toString()

  return apiRequest(`/api/clients${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

export function getClient(
  token: string,
  clientId: string,
): Promise<MobileClient> {
  return apiRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    headers: authorizationHeaders(token),
  })
}

export function createClient(
  token: string,
  input: MobileClientInput,
): Promise<MobileClient> {
  return apiRequest("/api/clients", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateClient(
  token: string,
  clientId: string,
  input: MobileClientInput,
): Promise<MobileClient> {
  return apiRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function setClientActive(
  token: string,
  clientId: string,
  active: boolean,
): Promise<MobileClient> {
  return apiRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ active }),
  })
}

export function deleteClient(
  token: string,
  clientId: string,
): Promise<{ success: boolean; message?: string }> {
  return apiRequest(`/api/clients/${encodeURIComponent(clientId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getSupplierManagementData(
  token: string,
): Promise<MobileSupplierManagementData> {
  return apiRequest("/api/mobile/v1/suppliers", {
    headers: authorizationHeaders(token),
  })
}

export function getSupplierPriceHistory(
  token: string,
  supplierId: string,
): Promise<MobileSupplierPriceHistoryItem[]> {
  return apiRequest(
    `/api/suppliers/${encodeURIComponent(supplierId)}/price-history`,
    {
      headers: authorizationHeaders(token),
    },
  )
}

export function createSupplier(
  token: string,
  input: MobileSupplierInput,
): Promise<MobileSupplier> {
  return apiRequest("/api/suppliers", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateSupplier(
  token: string,
  supplierId: string,
  input: MobileSupplierInput,
): Promise<MobileSupplier> {
  return apiRequest(`/api/suppliers/${encodeURIComponent(supplierId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function setSupplierActive(
  token: string,
  supplierId: string,
  active: boolean,
): Promise<MobileSupplier> {
  return apiRequest(`/api/suppliers/${encodeURIComponent(supplierId)}`, {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ active }),
  })
}

export function deleteSupplier(
  token: string,
  supplierId: string,
): Promise<{ success: boolean; message?: string }> {
  return apiRequest(`/api/suppliers/${encodeURIComponent(supplierId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getRoles(
  token: string,
  search?: string,
): Promise<MobileRoleListResponse> {
  const query = new URLSearchParams()
  const normalizedSearch = search?.trim()
  if (normalizedSearch) query.set("search", normalizedSearch)
  const queryString = query.toString()

  return apiRequest(`/api/roles${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

export function getUserManagementData(
  token: string,
  search?: string,
): Promise<MobileUserManagementData> {
  const normalizedSearch = search?.trim()
  const query = normalizedSearch
    ? `?${new URLSearchParams({ search: normalizedSearch })}`
    : ""
  return apiRequest(`/api/mobile/v1/users${query}`, {
    headers: authorizationHeaders(token),
  })
}

export function createUser(
  token: string,
  input: MobileUserInput,
): Promise<MobileManagedUser> {
  return apiRequest("/api/users", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateUser(
  token: string,
  userId: string,
  input: MobileUserInput,
): Promise<MobileManagedUser> {
  return apiRequest(`/api/users/${encodeURIComponent(userId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function setUserStatus(
  token: string,
  userId: string,
  status: "active" | "inactive",
): Promise<{ message: string; user: MobileManagedUser }> {
  return apiRequest(`/api/users/${encodeURIComponent(userId)}/toggle-status`, {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ status }),
  })
}

export function deleteUser(
  token: string,
  userId: string,
): Promise<{ message: string }> {
  return apiRequest(`/api/users/${encodeURIComponent(userId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getRole(token: string, roleId: string): Promise<MobileRole> {
  return apiRequest(`/api/roles/${encodeURIComponent(roleId)}`, {
    headers: authorizationHeaders(token),
  })
}

export function getPermissionsConfiguration(
  token: string,
): Promise<MobilePermissionsConfiguration> {
  return apiRequest("/api/permissions", {
    headers: authorizationHeaders(token),
  })
}

export function getRolePermissions(
  token: string,
  roleName: string,
): Promise<MobileRolePermissionsResponse> {
  return apiRequest(`/api/permissions/${encodeURIComponent(roleName)}`, {
    headers: authorizationHeaders(token),
  })
}

export function updateRolePermissions(
  token: string,
  roleName: string,
  permissions: string[],
): Promise<MobileRolePermissionsUpdateResponse> {
  return apiRequest(`/api/permissions/${encodeURIComponent(roleName)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ permissions }),
  })
}

export function createRole(
  token: string,
  input: MobileRoleInput,
): Promise<MobileRole> {
  return apiRequest("/api/roles", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateRole(
  token: string,
  roleId: string,
  input: MobileRoleInput,
): Promise<MobileRole> {
  return apiRequest(`/api/roles/${encodeURIComponent(roleId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function toggleRoleStatus(
  token: string,
  roleId: string,
): Promise<MobileRoleToggleResult> {
  return apiRequest(`/api/roles/${encodeURIComponent(roleId)}/toggle-status`, {
    method: "PATCH",
    headers: authorizationHeaders(token),
  })
}

export function deleteRole(
  token: string,
  roleId: string,
): Promise<MobileRoleDeleteResult> {
  return apiRequest(`/api/roles/${encodeURIComponent(roleId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}
