import type { Prisma } from "@prisma/client";
import { parseInstallationDetails } from "../../domain/installation";
import type { InstallationResponse } from "../../application/ports/installation-repository";

export function transformInstallation(installation: {
  id: string;
  saleId: string | null;
  sale: {
    id: string;
    date: Date;
    total: number | Prisma.Decimal;
    paymentMethod: string;
    status: string;
    items: unknown[];
  } | null;
  clientId: string | null;
  client: unknown;
  clientName: string;
  clientPhone: string | null;
  clientAddress: string | null;
  installers: Array<{ installer: unknown }>;
  vehicle: unknown;
  vehicleId: string | null;
  installerCommission: number | Prisma.Decimal;
  installationCost: number | Prisma.Decimal;
  serviceType: string | null;
  shift: string | null;
  status: string;
  scheduledAt: Date;
  timeStart: string | null;
  timeEnd: string | null;
  assignedAt: Date;
  completedAt: Date | null;
  completedByUser: unknown;
  startedAt: Date | null;
  startedByUser: unknown;
  installationDetails: string | null;
  detalles: string | null;
  notes: string | null;
  technicalDescription: string | null;
  technicalDiagnosis: string | null;
  workToDo: string | null;
  extraChargesApplicable: boolean;
  extraChargesNote: string | null;
  kits: unknown[];
  createdAt: Date;
  updatedAt: Date;
}): InstallationResponse {
  const { usedProducts, warrantyPhotoUrl, locationMeta } =
    parseInstallationDetails(installation.detalles);

  return {
    id: installation.id,
    saleId: installation.saleId,
    sale: installation.sale
      ? {
          id: installation.sale.id,
          date: installation.sale.date.toISOString(),
          total: Number(installation.sale.total),
          paymentMethod: installation.sale.paymentMethod,
          status: installation.sale.status,
          items: installation.sale.items || [],
        }
      : null,
    clientId:
      installation.clientId ||
      (installation.sale
        ? (installation.sale as unknown as { clientId: string | null }).clientId
        : null),
    client: installation.client,
    clientName:
      installation.clientName ||
      (installation.sale
        ? (
            installation.sale as unknown as {
              client: { firstName: string; lastName: string } | null;
            }
          ).client
          ? `${(installation.sale as unknown as { client: { firstName: string; lastName: string } | null }).client?.firstName} ${(installation.sale as unknown as { client: { firstName: string; lastName: string } | null }).client?.lastName}`
          : "Cliente Manual"
        : "Cliente Manual"),
    clientPhone: installation.clientPhone,
    clientAddress: installation.clientAddress,
    installers: installation.installers.map((ii) => ii.installer),
    vehicle: installation.vehicle,
    vehicleId: installation.vehicleId,
    installerCommission: Number(installation.installerCommission),
    installationCost: Number(installation.installationCost),
    serviceType: installation.serviceType,
    shift: installation.shift,
    status: installation.status,
    scheduledAt: installation.scheduledAt.toISOString(),
    timeStart: installation.timeStart,
    timeEnd: installation.timeEnd,
    assignedAt: installation.assignedAt.toISOString(),
    completedAt: installation.completedAt
      ? installation.completedAt.toISOString()
      : null,
    completedBy: installation.completedByUser,
    startedAt: installation.startedAt
      ? installation.startedAt.toISOString()
      : null,
    startedBy: installation.startedByUser,
    installationDetails: installation.installationDetails,
    detalles: installation.detalles,
    notes: installation.notes,
    technicalDescription: installation.technicalDescription,
    technicalDiagnosis: installation.technicalDiagnosis,
    workToDo: installation.workToDo,
    extraChargesApplicable: installation.extraChargesApplicable,
    extraChargesNote: installation.extraChargesNote,
    kits: installation.kits,
    usedProducts,
    warrantyPhotoUrl,
    locationMeta,
    createdAt: installation.createdAt.toISOString(),
    updatedAt: installation.updatedAt.toISOString(),
  };
}

export function safeJson(
  value: string | null | undefined,
): Prisma.InputJsonValue {
  if (!value) return "{}";
  try {
    return JSON.parse(value) as Prisma.InputJsonValue;
  } catch {
    return value;
  }
}
