import { prisma } from "@/lib/prisma";
import type {
  UpdateInstallationInput,
  InstallationStatus,
} from "../../domain/installation";
import { InstallationDomainError } from "../../domain/installation";
import { canTransitionToStatus } from "../../domain/services/InstallationDomainService";
import type {
  InstallationResponse,
  UpdateInstallationRepository,
} from "../../application/ports/installation-repository";
import { transformInstallation } from "./prisma-installation-mappers";

export class PrismaUpdateInstallationRepository implements UpdateInstallationRepository {
  async update(
    id: string,
    input: UpdateInstallationInput,
    userId: string,
  ): Promise<InstallationResponse> {
    if (input.status !== undefined) {
      const current = await prisma.installation.findUnique({
        where: { id },
        select: { status: true },
      });

      if (!current) {
        throw new Error("Installation not found");
      }

      const currentStatus = current.status as InstallationStatus;
      if (!canTransitionToStatus(currentStatus, input.status)) {
        throw new InstallationDomainError(
          "INVALID_STATUS_TRANSITION",
          `No se puede pasar de "${currentStatus}" a "${input.status}"`,
        );
      }
    }

    const completedAt =
      input.status === "completada"
        ? input.completedAt
          ? new Date(input.completedAt)
          : new Date()
        : undefined;
    const startedAt = input.status === "en-progreso" ? new Date() : undefined;

    let detallesJson: string | undefined;
    if (
      input.usedProducts !== undefined ||
      input.warrantyPhotoUrl !== undefined
    ) {
      const current = await prisma.installation.findUnique({
        where: { id },
        select: { detalles: true },
      });
      let payload: Record<string, unknown> = {};
      if (current?.detalles) {
        try {
          const parsed = JSON.parse(current.detalles);
          if (parsed && typeof parsed === "object") payload = parsed;
        } catch {
          payload = {};
        }
      }
      if (input.usedProducts) payload.usedProducts = input.usedProducts;
      if (input.warrantyPhotoUrl)
        payload.warrantyPhotoUrl = input.warrantyPhotoUrl;
      detallesJson = JSON.stringify(payload);
    }

    const installation = await prisma.$transaction(async (tx) => {
      const updated = await tx.installation.update({
        where: { id },
        data: {
          ...(input.status !== undefined ? { status: input.status } : {}),
          ...(startedAt ? { startedAt, startedBy: userId } : {}),
          ...(completedAt ? { completedAt, completedBy: userId } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.workToDo !== undefined ? { workToDo: input.workToDo } : {}),
          ...(input.extraChargesApplicable !== undefined
            ? { extraChargesApplicable: input.extraChargesApplicable }
            : {}),
          ...(input.extraChargesNote !== undefined
            ? { extraChargesNote: input.extraChargesNote }
            : {}),
          ...(input.saleId !== undefined ? { saleId: input.saleId } : {}),
          ...(detallesJson !== undefined ? { detalles: detallesJson } : {}),
        },
        include: {
          sale: {
            include: {
              client: true,
              seller: true,
            },
          },
          installers: {
            include: {
              installer: true,
            },
          },
          vehicle: {
            include: {
              operators: true,
            },
          },
          client: true,
          startedByUser: true,
          completedByUser: true,
          kits: {
            include: {
              kit: true,
            },
          },
        },
      });

      if (updated.saleId && input.status !== undefined) {
        await tx.sale.update({
          where: { id: updated.saleId },
          data: {
            installationStatus: input.status,
            ...(completedAt ? { installationCompletedAt: completedAt } : {}),
          },
        });
      }

      return updated;
    });

    return transformInstallation(
      installation as Parameters<typeof transformInstallation>[0],
    );
  }
}
