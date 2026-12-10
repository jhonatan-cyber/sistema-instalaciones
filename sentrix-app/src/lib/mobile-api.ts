import { apiRequest } from "./api-client"
import type {
  DashboardStats,
  MobileAttendance,
  MobilePurchase,
  MobilePurchaseInput,
  MobilePurchasePaymentResult,
  MobilePurchaseReceiptInput,
} from "../types/mobile"
import type {
  SyncOperationResult,
  SyncRequestOperation,
} from "./offline/operation-sync"
import type {
  MobileActiveSession,
  MobileNotificationPreferences,
  MobilePrivacySettings,
} from "../features/account/settings-model"

function authorizationHeaders(token: string) {
  return { Authorization: `Bearer ${token}` }
}

export function getDashboardStats(token: string): Promise<DashboardStats> {
  return apiRequest("/api/mobile/v1/dashboard", {
    headers: authorizationHeaders(token),
  })
}

export * from "./mobile-api-catalog"
export * from "./mobile-api-management"

export * from "./mobile-api-sales"
export * from "./mobile-api-cash"

export function getAttendances(token: string): Promise<MobileAttendance[]> {
  return apiRequest("/api/mobile/v1/attendances", {
    headers: authorizationHeaders(token),
  })
}

export function checkIn(token: string): Promise<MobileAttendance> {
  return apiRequest("/api/mobile/v1/attendances/check-in", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  })
}

export function checkOut(token: string): Promise<MobileAttendance> {
  return apiRequest("/api/mobile/v1/attendances/check-out", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({}),
  })
}

export function getPurchases(
  token: string,
  branchId?: string | null,
): Promise<MobilePurchase[]> {
  const query = new URLSearchParams()
  if (branchId && branchId !== "all") query.set("branchId", branchId)
  const queryString = query.toString()

  return apiRequest(`/api/purchases${queryString ? `?${queryString}` : ""}`, {
    headers: authorizationHeaders(token),
  })
}

export function getPurchase(
  token: string,
  purchaseId: string,
): Promise<MobilePurchase> {
  return apiRequest(`/api/purchases/${encodeURIComponent(purchaseId)}`, {
    headers: authorizationHeaders(token),
  })
}

export function createPurchase(
  token: string,
  input: MobilePurchaseInput,
): Promise<MobilePurchase> {
  return apiRequest("/api/purchases", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function updatePurchase(
  token: string,
  purchaseId: string,
  input: MobilePurchaseInput,
): Promise<MobilePurchase> {
  return apiRequest(`/api/purchases/${encodeURIComponent(purchaseId)}`, {
    method: "PUT",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(input),
  })
}

export function deletePurchase(
  token: string,
  purchaseId: string,
): Promise<unknown> {
  return apiRequest(`/api/purchases/${encodeURIComponent(purchaseId)}`, {
    method: "DELETE",
    headers: authorizationHeaders(token),
  })
}

export function receivePurchase(
  token: string,
  purchaseId: string,
  input: MobilePurchaseReceiptInput,
): Promise<MobilePurchase> {
  return apiRequest(
    `/api/purchases/${encodeURIComponent(purchaseId)}/receive`,
    {
      method: "POST",
      headers: {
        ...authorizationHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(input),
    },
  )
}

export function payPurchase(
  token: string,
  purchaseId: string,
): Promise<MobilePurchasePaymentResult> {
  return apiRequest(`/api/purchases/${encodeURIComponent(purchaseId)}/pay`, {
    method: "POST",
    headers: authorizationHeaders(token),
  })
}

export function syncMobileOperations(
  token: string,
  operations: SyncRequestOperation[],
): Promise<{ results: SyncOperationResult[] }> {
  return apiRequest("/api/mobile/v1/sync", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ operations }),
  })
}

export function createMobileInstallation(
  token: string,
  installation: Record<string, unknown>,
): Promise<unknown> {
  return apiRequest("/api/installations", {
    method: "POST",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(installation),
  })
}

export function uploadMobileInstallationPhoto(
  token: string,
  formData: FormData,
): Promise<{ url: string }> {
  return apiRequest("/api/uploads/installation-warranty", {
    method: "POST",
    headers: authorizationHeaders(token),
    body: formData,
  })
}

export function deleteMobileInstallation(
  token: string,
  installationId: string,
): Promise<unknown> {
  return apiRequest(
    `/api/installations/${encodeURIComponent(installationId)}`,
    {
      method: "DELETE",
      headers: authorizationHeaders(token),
    },
  )
}

export function getMobilePrivacySettings(
  token: string,
): Promise<{ success: boolean; data: MobilePrivacySettings }> {
  return apiRequest("/api/users/privacy-settings", {
    headers: authorizationHeaders(token),
  })
}

export function updateMobilePrivacySettings(
  token: string,
  settings: MobilePrivacySettings,
): Promise<{ success: boolean; data: MobilePrivacySettings }> {
  return apiRequest("/api/users/privacy-settings", {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(settings),
  })
}

export function getMobileActiveSessions(
  token: string,
): Promise<{ success: boolean; data: MobileActiveSession[] }> {
  return apiRequest("/api/sessions/active", {
    headers: authorizationHeaders(token),
  })
}

export function revokeMobileSession(
  token: string,
  sessionId: string,
): Promise<unknown> {
  return apiRequest("/api/sessions/active", {
    method: "DELETE",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ sessionId }),
  })
}

export function revokeOtherMobileSessions(
  token: string,
): Promise<{ success: boolean; message?: string }> {
  return apiRequest("/api/sessions/active", {
    method: "POST",
    headers: authorizationHeaders(token),
  })
}

export function getMobileNotificationSettings(
  token: string,
): Promise<{ success: boolean; data: { notifications?: unknown } }> {
  return apiRequest("/api/users/settings", {
    headers: authorizationHeaders(token),
  })
}

export function updateMobileNotificationSettings(
  token: string,
  settings: MobileNotificationPreferences,
): Promise<{ success: boolean; message?: string }> {
  return apiRequest("/api/users/settings", {
    method: "PATCH",
    headers: {
      ...authorizationHeaders(token),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ notifications: settings }),
  })
}

export function restoreMobileDatabaseBackup(
  token: string,
  file: Blob,
  filename: string,
  confirmationText: string,
): Promise<{ success: boolean; message?: string }> {
  const formData = new FormData()
  formData.append("backupFile", file, filename)
  formData.append("confirmationText", confirmationText.trim().toUpperCase())

  return apiRequest("/api/admin/database/restore", {
    method: "POST",
    headers: authorizationHeaders(token),
    body: formData,
  })
}
