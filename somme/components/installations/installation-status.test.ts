import { describe, it, expect } from "vitest";
import {
  normalizeInstallationStatus,
  getInstallationStatusLabel,
  getInstallationStatusIcon,
  getInstallationStatusColor,
  isInstallationPendingLike,
  isInstallationInfoPending,
  isInstallationInProgress,
  isInstallationTerminal,
  canRescheduleInstallation,
} from "./installation-status";

describe("normalizeInstallationStatus", () => {
  it("mantiene los estados canónicos en español", () => {
    expect(normalizeInstallationStatus("pendiente")).toBe("pendiente");
    expect(normalizeInstallationStatus("en-progreso")).toBe("en-progreso");
    expect(normalizeInstallationStatus("completada")).toBe("completada");
    expect(normalizeInstallationStatus("cancelada")).toBe("cancelada");
  });

  it("normaliza el vocabulario inglés legado (Sale.installationStatus) a español", () => {
    expect(normalizeInstallationStatus("pending")).toBe("pendiente");
    expect(normalizeInstallationStatus("scheduled")).toBe("programada");
    expect(normalizeInstallationStatus("in-progress")).toBe("en-progreso");
    expect(normalizeInstallationStatus("in_progress")).toBe("en-progreso");
    expect(normalizeInstallationStatus("completed")).toBe("completada");
    expect(normalizeInstallationStatus("cancelled")).toBe("cancelada");
  });

  it("mantiene los estados especiales de la UI", () => {
    expect(normalizeInstallationStatus("sin_instalacion")).toBe("sin_instalacion");
    expect(normalizeInstallationStatus("programada")).toBe("programada");
  });

  it("es tolerante a mayúsculas, null y undefined", () => {
    expect(normalizeInstallationStatus("Pendiente")).toBe("pendiente");
    expect(normalizeInstallationStatus("COMPLETED")).toBe("completada");
    expect(normalizeInstallationStatus(null)).toBe("pendiente");
    expect(normalizeInstallationStatus(undefined)).toBe("pendiente");
  });
});

describe("metadatos de estado", () => {
  it("devuelve labels en español para cualquier vocabulario de entrada", () => {
    expect(getInstallationStatusLabel("pending")).toBe("Pendiente");
    expect(getInstallationStatusLabel("scheduled")).toBe("Programado");
    expect(getInstallationStatusLabel("in-progress")).toBe("En progreso");
    expect(getInstallationStatusLabel("completada")).toBe("Completado");
    expect(getInstallationStatusLabel("cancelled")).toBe("Cancelado");
    expect(getInstallationStatusLabel("sin_instalacion")).toBe("Sin instalación");
  });

  it("devuelve un icono y un color para cada estado", () => {
    const statuses = [
      "pendiente",
      "programada",
      "en-progreso",
      "completada",
      "cancelada",
      "sin_instalacion",
    ];
    for (const s of statuses) {
      expect(getInstallationStatusIcon(s)).toBeTruthy();
      expect(getInstallationStatusColor(s)).toContain("bg-");
    }
  });
});

describe("predicados de estado", () => {
  it("isInstallationPendingLike: pendiente, programada y sin_instalacion", () => {
    expect(isInstallationPendingLike("pending")).toBe(true);
    expect(isInstallationPendingLike("programada")).toBe(true);
    expect(isInstallationPendingLike("sin_instalacion")).toBe(true);
    expect(isInstallationPendingLike("completada")).toBe(false);
    expect(isInstallationPendingLike("cancelada")).toBe(false);
    expect(isInstallationPendingLike("en-progreso")).toBe(false);
  });

  it("isInstallationInfoPending excluye programada", () => {
    expect(isInstallationInfoPending("pendiente")).toBe(true);
    expect(isInstallationInfoPending("sin_instalacion")).toBe(true);
    expect(isInstallationInfoPending("programada")).toBe(false);
    expect(isInstallationInfoPending("completada")).toBe(false);
  });

  it("isInstallationInProgress y isInstallationTerminal", () => {
    expect(isInstallationInProgress("in-progress")).toBe(true);
    expect(isInstallationInProgress("completada")).toBe(false);
    expect(isInstallationTerminal("completed")).toBe(true);
    expect(isInstallationTerminal("cancelada")).toBe(true);
    expect(isInstallationTerminal("pendiente")).toBe(false);
  });

  it("canRescheduleInstallation: todo menos en-progreso y completada", () => {
    expect(canRescheduleInstallation("pendiente")).toBe(true);
    expect(canRescheduleInstallation("cancelada")).toBe(true);
    expect(canRescheduleInstallation("sin_instalacion")).toBe(true);
    expect(canRescheduleInstallation("en-progreso")).toBe(false);
    expect(canRescheduleInstallation("completada")).toBe(false);
  });
});
