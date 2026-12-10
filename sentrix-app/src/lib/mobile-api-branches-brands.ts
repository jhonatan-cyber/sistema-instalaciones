import { apiRequest } from "./api-client"
import type {
  MobileBrand,
  MobileBrandAsset,
  MobileBrandInput,
  MobileBrandManagementData,
  MobileBranch,
  MobileBranchInput,
  MobileBranchManagementData,
} from "../types/mobile"

function authorizationHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export function getBranches(token: string): Promise<MobileBranch[]> {
  return apiRequest("/api/mobile/v1/branches", {
    headers: authorizationHeaders(token),
  })
}

export function getBranchManagementData(
  token: string,
): Promise<MobileBranchManagementData> {
  return apiRequest("/api/mobile/v1/branches?manage=true", {
    headers: authorizationHeaders(token),
  })
}

export function createBranch(
  token: string,
  input: MobileBranchInput,
): Promise<MobileBranch> {
  return apiRequest("/api/branches", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateBranch(
  token: string,
  branchId: string,
  input: MobileBranchInput,
): Promise<MobileBranch> {
  return apiRequest(`/api/branches/${encodeURIComponent(branchId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function setBranchActive(
  token: string,
  branchId: string,
  active: boolean,
): Promise<MobileBranch> {
  return apiRequest(`/api/branches/${encodeURIComponent(branchId)}`, {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ active }),
  })
}

export function deleteBranch(
  token: string,
  branchId: string,
): Promise<{ success: boolean }> {
  return apiRequest(`/api/branches/${encodeURIComponent(branchId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function getBrandManagementData(
  token: string,
): Promise<MobileBrandManagementData> {
  return apiRequest("/api/mobile/v1/brands", {
    headers: authorizationHeaders(token),
  })
}

export async function getBrandAssets(
  token: string,
): Promise<MobileBrandAsset[]> {
  const response = await apiRequest<{ data?: MobileBrandAsset[] }>(
    "/api/brands/assets",
    {
      headers: authorizationHeaders(token),
    },
  )
  return response.data ?? []
}

export function uploadBrandLogo(
  token: string,
  formData: FormData,
): Promise<{ path: string }> {
  return apiRequest("/api/uploads/brand-logo", {
    method: "POST",
    headers: authorizationHeaders(token),
    body: formData,
  })
}

export function createBrand(
  token: string,
  input: MobileBrandInput,
): Promise<MobileBrand> {
  return apiRequest("/api/brands", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updateBrand(
  token: string,
  brandId: string,
  input: MobileBrandInput,
): Promise<MobileBrand> {
  return apiRequest(`/api/brands/${encodeURIComponent(brandId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: input.name, logo: input.logo }),
  })
}

export function setBrandActive(
  token: string,
  brandId: string,
  active: boolean,
): Promise<MobileBrand> {
  return apiRequest(`/api/brands/${encodeURIComponent(brandId)}`, {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ active }),
  })
}

export function deleteBrand(
  token: string,
  brandId: string,
): Promise<{ success: boolean }> {
  return apiRequest(`/api/brands/${encodeURIComponent(brandId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}
