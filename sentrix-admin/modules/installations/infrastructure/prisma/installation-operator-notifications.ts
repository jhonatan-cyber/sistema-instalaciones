import { logger } from "@/lib/server/logger";
import { createNotificationWithPrisma } from "@/modules/notifications/interface/api/notifications";

export async function notifyVehicleOperators(installation: {
  id: string;
  clientName: string;
  clientPhone: string | null;
  clientAddress: string | null;
  scheduledAt: Date;
  timeStart: string | null;
  timeEnd: string | null;
  serviceType: string | null;
  shift: string | null;
  vehicleId: string | null;
  vehicle: {
    placa: string;
    marca: string | null;
    modelo: string | null;
    operators: Array<{ id: string; firstName: string; lastName: string }>;
  } | null;
  installers: Array<{
    installer: { id: string; firstName: string; lastName: string };
  }>;
}): Promise<void> {
  if (!installation.vehicle?.operators?.length) return;

  const {
    id,
    clientName,
    clientAddress,
    scheduledAt,
    timeStart,
    timeEnd,
    serviceType,
    shift,
    vehicleId,
    vehicle,
    installers,
  } = installation;

  const operators = vehicle.operators;
  const formattedDate = scheduledAt.toLocaleDateString("es-BO", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const installerNames =
    installers.length > 0
      ? installers
          .map((i) => `${i.installer.firstName} ${i.installer.lastName}`)
          .join(", ")
      : "Sin instalador asignado";
  const schedule =
    timeStart && timeEnd
      ? `${timeStart} - ${timeEnd}`
      : "Horario no especificado";
  const serviceLabel =
    serviceType === "maintenance" ? "Mantenimiento" : "Instalación";
  const shiftLabel = shift ? ` | Turno: ${shift}` : "";
  const address = clientAddress || "Sin dirección";

  const data = {
    installationId: id,
    vehicleId,
    clientName,
    vehiclePlaca: vehicle.placa,
    installers: installers.map((i) => ({
      id: i.installer.id,
      name: `${i.installer.firstName} ${i.installer.lastName}`,
    })),
    scheduledAt: scheduledAt.toISOString(),
    timeStart,
    timeEnd,
    serviceType,
    clientAddress,
  };

  const basePayload = {
    title: `🚛 ${serviceLabel} programada`,
    body: [
      `👤 Cliente: ${clientName}`,
      `👷 Instaladores: ${installerNames}`,
      `📅 Fecha: ${formattedDate}`,
      `⏰ Horario: ${schedule}${shiftLabel}`,
      `📍 Dirección: ${address}`,
      `🚗 Vehículo: ${vehicle.placa} (${vehicle.marca ?? "N/D"} ${vehicle.modelo ?? ""})`,
    ].join("\n"),
    type: "installation_assigned" as const,
    link: `/installations/${id}`,
    data,
  };

  const notificationResults = await Promise.allSettled(
    operators.map((operator) =>
      createNotificationWithPrisma({
        ...basePayload,
        userId: operator.id,
      }),
    ),
  );

  notificationResults.forEach((result, index) => {
    if (result.status === "rejected") {
      const operator = operators[index];
      logger.error("[INSTALLATION_NOTIFY_OPERATOR_FAILED]", {
        installationId: id,
        operatorId: operator?.id,
        operatorName: operator
          ? `${operator.firstName} ${operator.lastName}`
          : "unknown",
        reason:
          result.reason instanceof Error
            ? result.reason.message
            : String(result.reason),
      });
    }
  });
}
