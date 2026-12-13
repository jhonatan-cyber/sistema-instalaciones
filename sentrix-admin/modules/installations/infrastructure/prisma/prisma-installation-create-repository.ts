import { prisma } from "@/lib/prisma";
import { scheduleInstallationReminder } from "@/modules/installations/infrastructure/services/InstallationReminderService";
import type { CreateInstallationInput } from "../../domain/installation";
import type {
  CreateInstallationRepository,
  InstallationResponse,
} from "../../application/ports/installation-repository";
import { notifyVehicleOperators } from "./installation-operator-notifications";
import { safeJson, transformInstallation } from "./prisma-installation-mappers";

export class PrismaCreateInstallationRepository implements CreateInstallationRepository {
  async create(
    input: CreateInstallationInput,
    userId: string,
  ): Promise<InstallationResponse> {
    const scheduledDate = new Date(input.scheduledAt);
    if (Number.isNaN(scheduledDate.getTime())) {
      throw new Error("Invalid scheduledAt date");
    }

    const existingById = input.id
      ? await prisma.installation.findUnique({ where: { id: input.id } })
      : null;
    if (existingById) {
      if (existingById.serviceType !== "technical_visit") {
        throw new Error(
          "La visita técnica ya existe como otro tipo de instalación",
        );
      }
      return this.createWithExisting(existingById.id, input, userId);
    }

    let sale = null;
    if (input.saleId) {
      sale = await prisma.sale.findUnique({
        where: { id: input.saleId },
      });
    }

    const existingInstallation = input.saleId
      ? await prisma.installation.findUnique({
          where: { saleId: input.saleId },
        })
      : null;

    if (existingInstallation) {
      return this.createWithExisting(existingInstallation.id, input, userId);
    }

    const installation = await prisma.$transaction(async (tx) => {
      const created = await tx.installation.create({
        data: {
          ...(input.id ? { id: input.id } : {}),
          serviceType: input.serviceType || "installation",
          shift: input.shift || null,
          installerCommission: input.installerCommission || 0,
          installationCost: input.installationCost || 0,
          scheduledAt: scheduledDate,
          timeStart: input.timeStart || null,
          timeEnd: input.timeEnd || null,
          clientName: input.clientName,
          clientPhone: input.clientPhone || null,
          clientCi: input.clientCi || (sale ? sale.clientCi : null) || null,
          clientAddress: input.clientAddress || null,
          clientId: input.clientId || (sale ? sale.clientId : null) || null,
          installationDetails: input.installationDetails || null,
          detalles:
            input.detalles ||
            (input.locationMeta
              ? JSON.stringify({ location: input.locationMeta })
              : null),
          notes: input.notes || null,
          technicalDescription: input.technicalDescription || null,
          technicalDiagnosis: input.technicalDiagnosis || null,
          workToDo: input.workToDo || null,
          extraChargesApplicable: input.extraChargesApplicable ?? false,
          extraChargesNote: input.extraChargesNote || null,
          saleId: input.saleId || null,
          vehicleId:
            input.vehicleId && input.vehicleId !== "none"
              ? input.vehicleId
              : null,
          status: "pendiente",
          ...(input.installerIds?.length
            ? {
                installers: {
                  create: input.installerIds.map((installerId) => ({
                    installerId,
                  })),
                },
              }
            : {}),
          ...(input.kits?.length
            ? {
                kits: {
                  create: input.kits.map((k) => ({
                    ...(k.kitId !== "custom-kit-id-somme"
                      ? { kitId: k.kitId }
                      : {}),
                    quantity: k.quantity ?? 1,
                    unitPrice: k.unitPrice ?? 0,
                    ...(k.name ? { name: k.name } : {}),
                    ...(k.description ? { description: k.description } : {}),
                    ...(k.components
                      ? { components: safeJson(k.components) }
                      : {}),
                    ...(k.features ? { features: safeJson(k.features) } : {}),
                    ...(k.warranty ? { warranty: k.warranty } : {}),
                  })),
                },
              }
            : {}),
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
            select: {
              placa: true,
              marca: true,
              modelo: true,
              operators: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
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

      if (created.saleId && sale) {
        await tx.sale.update({
          where: { id: created.saleId },
          data: {
            installationStatus: created.status,
            installationScheduledAt: created.scheduledAt,
            installationAssignedAt: new Date(),
          },
        });
      }

      return created;
    });

    await notifyVehicleOperators({
      id: installation.id,
      clientName: installation.clientName,
      clientPhone: installation.clientPhone,
      clientAddress: installation.clientAddress,
      scheduledAt: installation.scheduledAt,
      timeStart: installation.timeStart,
      timeEnd: installation.timeEnd,
      serviceType: installation.serviceType,
      shift: installation.shift,
      vehicleId: installation.vehicleId,
      vehicle: installation.vehicle as {
        placa: string;
        marca: string | null;
        modelo: string | null;
        operators: Array<{ id: string; firstName: string; lastName: string }>;
      } | null,
      installers: installation.installers as Array<{
        installer: { id: string; firstName: string; lastName: string };
      }>,
    });

    if (installation.vehicleId && installation.scheduledAt) {
      scheduleInstallationReminder(installation.id, installation.scheduledAt);
    }

    return transformInstallation(
      installation as unknown as Parameters<typeof transformInstallation>[0],
    );
  }

  async createWithExisting(
    id: string,
    input: Partial<CreateInstallationInput>,
    _userId: string,
  ): Promise<InstallationResponse> {
    const scheduledDate = input.scheduledAt
      ? new Date(input.scheduledAt)
      : new Date();

    const updateData: Record<string, unknown> = {
      serviceType: input.serviceType || "installation",
      shift: input.shift || null,
      installerCommission: input.installerCommission || 0,
      installationCost: input.installationCost || 0,
      scheduledAt: scheduledDate,
      timeStart: input.timeStart || null,
      timeEnd: input.timeEnd || null,
      clientName: input.clientName,
      clientPhone: input.clientPhone || null,
      clientAddress: input.clientAddress || null,
      clientId: input.clientId || null,
      installationDetails: input.installationDetails || null,
      detalles:
        input.detalles ||
        (input.locationMeta
          ? JSON.stringify({ location: input.locationMeta })
          : null),
      notes: input.notes || null,
      technicalDescription: input.technicalDescription || null,
      technicalDiagnosis: input.technicalDiagnosis || null,
      workToDo: input.workToDo || null,
      extraChargesApplicable: input.extraChargesApplicable ?? false,
      extraChargesNote: input.extraChargesNote || null,
    };

    if (input.vehicleId && input.vehicleId !== "none") {
      updateData.vehicle = { connect: { id: input.vehicleId } };
    } else {
      updateData.vehicle = { disconnect: true };
    }

    const installation = await prisma.$transaction(async (tx) => {
      const updated = await tx.installation.update({
        where: { id },
        data: updateData,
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
            select: {
              placa: true,
              marca: true,
              modelo: true,
              operators: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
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

      if (input.kits?.length) {
        await tx.installationKitInstallation.deleteMany({
          where: { installationId: id },
        });
        await tx.installationKitInstallation.createMany({
          data: input.kits.map((k) => ({
            installationId: id,
            ...(k.kitId !== "custom-kit-id-somme" ? { kitId: k.kitId } : {}),
            quantity: k.quantity ?? 1,
            unitPrice: k.unitPrice ?? 0,
            ...(k.name ? { name: k.name } : {}),
            ...(k.description ? { description: k.description } : {}),
            ...(k.components ? { components: safeJson(k.components) } : {}),
            ...(k.features ? { features: safeJson(k.features) } : {}),
            ...(k.warranty ? { warranty: k.warranty } : {}),
          })),
        });
      }

      return updated;
    });

    if (input.vehicleId && input.vehicleId !== "none") {
      await notifyVehicleOperators({
        id: installation.id,
        clientName: installation.clientName,
        clientPhone: installation.clientPhone,
        clientAddress: installation.clientAddress,
        scheduledAt: installation.scheduledAt,
        timeStart: installation.timeStart,
        timeEnd: installation.timeEnd,
        serviceType: installation.serviceType,
        shift: installation.shift,
        vehicleId: installation.vehicleId,
        vehicle: installation.vehicle as {
          placa: string;
          marca: string | null;
          modelo: string | null;
          operators: Array<{ id: string; firstName: string; lastName: string }>;
        } | null,
        installers: installation.installers as Array<{
          installer: { id: string; firstName: string; lastName: string };
        }>,
      });

      scheduleInstallationReminder(installation.id, installation.scheduledAt);
    }

    return transformInstallation(
      installation as unknown as Parameters<typeof transformInstallation>[0],
    );
  }
}
