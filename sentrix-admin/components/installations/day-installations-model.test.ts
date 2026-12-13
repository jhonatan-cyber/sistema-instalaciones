import { describe, expect, it } from "vitest";
import {
  getDayInstallationStatusColor,
  isDayInstallationOverdue,
} from "./day-installations-model";

describe("day installations model", () => {
  const today = new Date(2026, 11, 11);

  it("marks morning and afternoon technical visits overdue after their shift", () => {
    expect(
      isDayInstallationOverdue(
        {
          installationScheduledAt: today,
          serviceType: "technical_visit",
          shift: "morning",
          installationStatus: "programada",
        },
        new Date(2026, 11, 11, 11, 59),
      ),
    ).toBe(false);
    expect(
      isDayInstallationOverdue(
        {
          installationScheduledAt: today,
          serviceType: "technical_visit",
          shift: "morning",
          installationStatus: "programada",
        },
        new Date(2026, 11, 11, 12),
      ),
    ).toBe(true);
    expect(
      isDayInstallationOverdue(
        {
          installationScheduledAt: today,
          serviceType: "technical_visit",
          shift: "afternoon",
          installationStatus: "programada",
        },
        new Date(2026, 11, 11, 18),
      ),
    ).toBe(true);
  });

  it("does not mark terminal records overdue and uses the existing status color otherwise", () => {
    const completed = {
      installationScheduledAt: new Date(2026, 11, 10),
      serviceType: "installation",
      installationStatus: "completada",
    };

    expect(
      isDayInstallationOverdue(completed, new Date(2026, 11, 11, 12)),
    ).toBe(false);
    expect(
      getDayInstallationStatusColor(completed, new Date(2026, 11, 11, 12)),
    ).not.toBe("bg-red-100 text-red-800");
  });
});
