import { prisma } from "@/lib/prisma";
import type { DeleteInstallationRepository } from "../../application/ports/installation-repository";

export class PrismaDeleteInstallationRepository implements DeleteInstallationRepository {
  async delete(id: string): Promise<void> {
    const existing = await prisma.installation.findUnique({
      where: { id },
    });

    if (!existing) return;

    await prisma.$transaction(async (tx) => {
      await tx.installationInstaller.deleteMany({
        where: { installationId: id },
      });

      await tx.installationKitInstallation.deleteMany({
        where: { installationId: id },
      });

      await tx.vehicleMovement.updateMany({
        where: { installationId: id },
        data: { installationId: null },
      });

      await tx.installation.delete({
        where: { id },
      });

      if (existing.saleId) {
        await tx.sale.update({
          where: { id: existing.saleId },
          data: {
            installationStatus: "sin_instalacion",
            installerId: null,
            installerCommission: 0,
            installationScheduledAt: null,
            installationAssignedAt: null,
            installationCompletedAt: null,
            installationDetails: null,
          },
        });
      }
    });
  }
}
