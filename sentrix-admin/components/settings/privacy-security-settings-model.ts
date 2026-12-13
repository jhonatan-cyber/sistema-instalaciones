export interface ActiveSession {
  id: string;
  sessionId: string;
  device: string;
  browser: string;
  location: string;
  lastActive: string;
  ipAddress: string;
  current: boolean;
  createdAt: string;
  expiresAt: string;
  deviceInfo?: {
    browser: string;
    version: string;
    os: string;
    device: string;
    mobile: boolean;
    desktop: boolean;
  };
}

export interface PrivacySecuritySettings {
  twoFactorEnabled: boolean;
  sessionTimeout: number;
  requirePasswordChange: boolean;
  passwordChangeDays: number;
  profileVisibility: "public" | "private" | "team";
  showEmail: boolean;
  showPhone: boolean;
  dataSharing: boolean;
  loginNotifications: boolean;
  suspiciousActivityAlert: boolean;
  sessionManagement: boolean;
  dataExport: boolean;
  accountDeletion: boolean;
  dataRetention: number;
}

export const DEFAULT_PRIVACY_SETTINGS: PrivacySecuritySettings = {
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
};

export function normalizePrivacySettings(
  input: unknown,
): PrivacySecuritySettings {
  if (!input || typeof input !== "object") {
    return { ...DEFAULT_PRIVACY_SETTINGS };
  }

  return {
    ...DEFAULT_PRIVACY_SETTINGS,
    ...(input as Partial<PrivacySecuritySettings>),
  };
}

export type UpdatePrivacySetting = <K extends keyof PrivacySecuritySettings>(
  key: K,
  value: PrivacySecuritySettings[K],
) => void;

export const visibilityOptions: {
  value: PrivacySecuritySettings["profileVisibility"];
  label: string;
  description: string;
}[] = [
  {
    value: "public",
    label: "Publico",
    description: "Todos pueden ver tu perfil",
  },
  { value: "team", label: "Equipo", description: "Solo miembros de tu equipo" },
  {
    value: "private",
    label: "Privado",
    description: "Solo tu puedes ver tu perfil",
  },
];

export const sessionTimeoutOptions = [
  { value: 15, label: "15 minutos" },
  { value: 30, label: "30 minutos" },
  { value: 60, label: "1 hora" },
  { value: 120, label: "2 horas" },
  { value: 240, label: "4 horas" },
];

export const passwordChangeOptions = [
  { value: 30, label: "30 dias" },
  { value: 60, label: "60 dias" },
  { value: 90, label: "90 dias" },
  { value: 180, label: "180 dias" },
  { value: 365, label: "1 ano" },
];

export const dataRetentionOptions = [
  { value: 30, label: "30 dias" },
  { value: 90, label: "90 dias" },
  { value: 180, label: "180 dias" },
  { value: 365, label: "1 ano" },
  { value: 730, label: "2 anos" },
];
