import type { Sale } from "@/lib/types";
import {
  getInstallationStatusColor,
  isInstallationTerminal,
  normalizeInstallationStatus,
} from "./installation-status";

type DayInstallationTiming = Pick<
  Sale,
  "installationScheduledAt" | "serviceType" | "shift" | "installationStatus"
>;

export function isDayInstallationOverdue(
  sale: DayInstallationTiming,
  currentTime: Date,
): boolean {
  if (
    !sale.installationScheduledAt ||
    isInstallationTerminal(sale.installationStatus)
  ) {
    return false;
  }

  const scheduledDate = new Date(sale.installationScheduledAt);
  if (sale.serviceType === "technical_visit" && sale.shift) {
    const isToday = scheduledDate.toDateString() === currentTime.toDateString();
    if (isToday) {
      const currentHour = currentTime.getHours();
      if (sale.shift === "morning" && currentHour >= 12) return true;
      if (sale.shift === "afternoon" && currentHour >= 18) return true;
      return false;
    }
  }

  return scheduledDate < currentTime;
}

export function getDayInstallationStatusColor(
  sale: DayInstallationTiming,
  currentTime: Date,
): string {
  if (isDayInstallationOverdue(sale, currentTime)) {
    return "bg-red-100 text-red-800";
  }

  return getInstallationStatusColor(
    normalizeInstallationStatus(sale.installationStatus),
  );
}
