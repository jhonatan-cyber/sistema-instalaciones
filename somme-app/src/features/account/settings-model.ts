export type MobilePrivacySettings = {
  twoFactorEnabled: boolean
  sessionTimeout: number
  requirePasswordChange: boolean
  passwordChangeDays: number
  profileVisibility: "public" | "private" | "team"
  showEmail: boolean
  showPhone: boolean
  dataSharing: boolean
  loginNotifications: boolean
  suspiciousActivityAlert: boolean
  sessionManagement: boolean
  dataExport: boolean
  accountDeletion: boolean
  dataRetention: number
}

export type MobileActiveSession = {
  id: string
  sessionId: string
  device: string
  browser: string
  location: string
  lastActive: string
  ipAddress: string
  current: boolean
  createdAt: string
  expiresAt: string
}

export type MobileNotificationType = "sales" | "purchases" | "inventory" | "clients" | "reports" | "system" | "security"

export type MobileNotificationPreferences = {
  emailEnabled: boolean
  emailDigest: "realtime" | "daily" | "weekly" | "never"
  pushEnabled: boolean
  pushQuietHours: boolean
  pushQuietStart: string
  pushQuietEnd: string
  types: Record<MobileNotificationType, boolean>
}

export const defaultMobilePrivacySettings: MobilePrivacySettings = {
  twoFactorEnabled: false,
  sessionTimeout: 30,
  requirePasswordChange: false,
  passwordChangeDays: 90,
  profileVisibility: "team",
  showEmail: false,
  showPhone: false,
  dataSharing: false,
  loginNotifications: true,
  suspiciousActivityAlert: true,
  sessionManagement: true,
  dataExport: true,
  accountDeletion: false,
  dataRetention: 365,
}

export const defaultMobileNotificationPreferences: MobileNotificationPreferences = {
  emailEnabled: true,
  emailDigest: "realtime",
  pushEnabled: false,
  pushQuietHours: false,
  pushQuietStart: "22:00",
  pushQuietEnd: "08:00",
  types: {
    sales: true,
    purchases: true,
    inventory: true,
    clients: false,
    reports: false,
    system: true,
    security: true,
  },
}

function boundedInteger(value: unknown, fallback: number, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback
  return Math.min(max, Math.max(min, Math.round(value)))
}

export function normalizeMobilePrivacySettings(input: unknown): MobilePrivacySettings {
  const value = input && typeof input === "object" ? input as Partial<MobilePrivacySettings> : {}
  const visibility = value.profileVisibility

  return {
    twoFactorEnabled: typeof value.twoFactorEnabled === "boolean" ? value.twoFactorEnabled : defaultMobilePrivacySettings.twoFactorEnabled,
    sessionTimeout: boundedInteger(value.sessionTimeout, 30, 15, 480),
    requirePasswordChange: typeof value.requirePasswordChange === "boolean" ? value.requirePasswordChange : false,
    passwordChangeDays: boundedInteger(value.passwordChangeDays, 90, 30, 365),
    profileVisibility: visibility === "public" || visibility === "private" || visibility === "team" ? visibility : "team",
    showEmail: typeof value.showEmail === "boolean" ? value.showEmail : false,
    showPhone: typeof value.showPhone === "boolean" ? value.showPhone : false,
    dataSharing: typeof value.dataSharing === "boolean" ? value.dataSharing : false,
    loginNotifications: typeof value.loginNotifications === "boolean" ? value.loginNotifications : true,
    suspiciousActivityAlert: typeof value.suspiciousActivityAlert === "boolean" ? value.suspiciousActivityAlert : true,
    sessionManagement: typeof value.sessionManagement === "boolean" ? value.sessionManagement : true,
    dataExport: typeof value.dataExport === "boolean" ? value.dataExport : true,
    accountDeletion: typeof value.accountDeletion === "boolean" ? value.accountDeletion : false,
    dataRetention: boundedInteger(value.dataRetention, 365, 30, 2555),
  }
}

export function normalizeMobileNotificationPreferences(input: unknown): MobileNotificationPreferences {
  const value = input && typeof input === "object" ? input as Partial<MobileNotificationPreferences> : {}
  const digest = value.emailDigest
  const types = (value.types && typeof value.types === "object" ? value.types : {}) as Partial<Record<MobileNotificationType, unknown>>
  const supportedDigest = digest === "realtime" || digest === "daily" || digest === "weekly" || digest === "never"

  return {
    emailEnabled: typeof value.emailEnabled === "boolean" ? value.emailEnabled : true,
    emailDigest: supportedDigest ? digest : "realtime",
    pushEnabled: typeof value.pushEnabled === "boolean" ? value.pushEnabled : false,
    pushQuietHours: typeof value.pushQuietHours === "boolean" ? value.pushQuietHours : false,
    pushQuietStart: typeof value.pushQuietStart === "string" ? value.pushQuietStart : "22:00",
    pushQuietEnd: typeof value.pushQuietEnd === "string" ? value.pushQuietEnd : "08:00",
    types: {
      sales: typeof types.sales === "boolean" ? types.sales : true,
      purchases: typeof types.purchases === "boolean" ? types.purchases : true,
      inventory: typeof types.inventory === "boolean" ? types.inventory : true,
      clients: typeof types.clients === "boolean" ? types.clients : false,
      reports: typeof types.reports === "boolean" ? types.reports : false,
      system: typeof types.system === "boolean" ? types.system : true,
      security: typeof types.security === "boolean" ? types.security : true,
    },
  }
}