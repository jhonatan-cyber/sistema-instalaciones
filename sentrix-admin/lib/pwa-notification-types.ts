export interface NotificationAction {
  action: string;
  title: string;
  icon?: string;
}

export interface ExtendedNotificationOptions extends NotificationOptions {
  actions?: NotificationAction[];
}

export interface NotificationConfig {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: unknown;
  actions?: NotificationAction[];
  requireInteraction?: boolean;
}

export interface NotificationSchedule {
  hour: number;
  minute: number;
  weekdays?: number[];
}

export interface ProductStockNotification {
  name: string;
  stock: number;
  minStock: number;
}

export interface InstallationNotification {
  id: string;
  client: string;
  date: string;
}

export interface CompletedSaleNotification {
  id: string;
  total: number;
  client: string;
}
