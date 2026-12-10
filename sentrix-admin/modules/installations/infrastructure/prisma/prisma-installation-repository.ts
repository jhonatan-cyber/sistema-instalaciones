import { logger } from "@/lib/server/logger";
import { prisma } from "@/lib/prisma"
import type { Prisma } from "@prisma/client"
import { createNotificationWithPrisma } from "@/modules/notifications/interface/api/notifications"
import { scheduleInstallationReminder } from "@/modules/installations/infrastructure/services/InstallationReminderService"
import type {
  CreateInstallationInput,
  InstallationAccessContext,
  InstallationStatus,
  InstallationVehicleProduct,
  ListInstallationsFilters,
  UpdateInstallationInput,
} from "../../domain/installation"
import { parseInstallationDetails, InstallationDomainError } from "../../domain/installation"
import { canTransitionToStatus } from "../../domain/services/InstallationDomainService"
import type {
  ListInstallationsRepository,
  GetInstallationRepository,
  InstallationVehicleProductsRepository,
  InstallationResponse,
  UpdateInstallationRepository,
  DeleteInstallationRepository,
  CreateInstallationRepository,
} from "../../application/ports/installation-repository"

/**
 * Notifica a los operadores de un vehículo cuando se les asigna una instalación.
 * Es fire-and-forget: si falla, no bloquea la creación de la instalación.
 */
async function notifyVehicleOperators(
  installation: {
    id: string
    clientName: string
    clientPhone: string | null
    clientAddress: string | null
    scheduledAt: Date
    timeStart: string | null
    timeEnd: string | null
    serviceType: string | null
    shift: string | null
    vehicleId: string | null
    vehicle: {
      placa: string
      marca: string | null
      modelo: string | null
      operators: Array<{ id: string; firstName: string; lastName: string }>
    } | null
    installers: Array<{ installer: { id: string; firstName: string; lastName: string } }>
  },
): Promise<void> {
  if (!installation.vehicle?.operators?.length) return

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
  } = installation

  const operadores = vehicle.operators

  const fechaFormateada = scheduledAt.toLocaleDateString("es-BO", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  // Construir línea de instaladores
  const nombresInstaladores =
    installers.length > 0
      ? installers.map((i) => `${i.installer.firstName} ${i.installer.lastName}`).join(", ")
      : "Sin instalador asignado"

  // Construir línea de horario
  const horario =
    timeStart && timeEnd ? `${timeStart} - ${timeEnd}` : "Horario no especificado"

  // Construir línea de tipo de servicio
  const tipoServicio =
    serviceType === "maintenance" ? "Mantenimiento" : "Instalación"

  // Construir línea de turno
  const turno = shift ? ` | Turno: ${shift}` : ""

  // Construir línea de dirección
  const direccion = clientAddress || "Sin dirección"

  // Datos adicionales para la notificación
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
  }

  const basePayload = {
    title: `🚛 ${tipoServicio} programada`,
    body: [
      `👤 Cliente: ${clientName}`,
      `👷 Instaladores: ${nombresInstaladores}`,
      `📅 Fecha: ${fechaFormateada}`,
      `⏰ Horario: ${horario}${turno}`,
      `📍 Dirección: ${direccion}`,
      `🚗 Vehículo: ${vehicle.placa} (${vehicle.marca ?? "N/D"} ${vehicle.modelo ?? ""})`,
    ].join("\n"),
    type: "installation_assigned" as const,
    link: `/installations/${id}`,
    data,
  }

  // Enviar notificación a cada operador del vehículo
  const notificationResults = await Promise.allSettled(
    operadores.map((operador) =>
      createNotificationWithPrisma({
        ...basePayload,
        userId: operador.id,
      }),
    ),
  )

  notificationResults.forEach((result, index) => {
    if (result.status === "rejected") {
      const operador = operadores[index]
      logger.error("[INSTALLATION_NOTIFY_OPERATOR_FAILED]", {
        installationId: id,
        operatorId: operador?.id,
        operatorName: operador
          ? `${operador.firstName} ${operador.lastName}`
          : "unknown",
        reason: result.reason instanceof Error ? result.reason.message : String(result.reason),
      })
    }
  })
}

function transformInstallation(installation: {
  id: string
  saleId: string | null
  sale: {
    id: string
    date: Date
    total: number | Prisma.Decimal
    paymentMethod: string
    status: string
    items: unknown[]
  } | null
  clientId: string | null
  client: unknown
  clientName: string
  clientPhone: string | null
  clientAddress: string | null
  installers: Array<{ installer: unknown }>
  vehicle: unknown
  vehicleId: string | null
  installerCommission: number | Prisma.Decimal
  installationCost: number | Prisma.Decimal
  serviceType: string | null
  shift: string | null
  status: string
  scheduledAt: Date
  timeStart: string | null
  timeEnd: string | null
  assignedAt: Date
  completedAt: Date | null
  completedByUser: unknown
  startedAt: Date | null
  startedByUser: unknown
  installationDetails: string | null
  detalles: string | null
  notes: string | null
    technicalDescription: string | null
    technicalDiagnosis: string | null
    workToDo: string | null
    extraChargesApplicable: boolean
    extraChargesNote: string | null
    kits: unknown[]
  createdAt: Date
  updatedAt: Date
}): InstallationResponse {
  const { usedProducts, warrantyPhotoUrl, locationMeta } = parseInstallationDetails(installation.detalles)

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
    clientId: installation.clientId ||
      (installation.sale ? (installation.sale as unknown as { clientId: string | null }).clientId : null),
    client: installation.client,
    clientName:
      installation.clientName ||
      (installation.sale
        ? ((installation.sale as unknown as { client: { firstName: string; lastName: string } | null }).client
          ? `${(installation.sale as unknown as { client: { firstName: string; lastName: string } | null }).client?.firstName} ${(installation.sale as unknown as { client: { firstName: string; lastName: string } | null }).client?.lastName}`
          : "Cliente Manual")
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
    completedAt: installation.completedAt ? installation.completedAt.toISOString() : null,
    completedBy: installation.completedByUser,
    startedAt: installation.startedAt ? installation.startedAt.toISOString() : null,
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
  }
}

/** Convierte un string JSON o preserva un objeto existente al tipo Json esperado por Prisma. */
function safeJson(value: string | null | undefined): Prisma.InputJsonValue {
  if (!value) return "{}"
  try {
    return JSON.parse(value) as Prisma.InputJsonValue
  } catch {
    return value
  }
}

export class PrismaInstallationQueryRepository implements ListInstallationsRepository {
  async list(filters: ListInstallationsFilters): Promise<InstallationResponse[]> {
    const where: Record<string, unknown> = {}

    if (filters.status) {
      where.status = filters.status
    }

    if (!filters.isAdmin) {
      where.installers = {
        some: {
          installerId: filters.userId,
        },
      }
    } else if (filters.installerId) {
      where.installers = {
        some: {
          installerId: filters.installerId,
        },
      }
    }

    const installations = await prisma.installation.findMany({
      where,
      include: {
        sale: {
          include: {
            client: true,
            seller: true,
            items: {
              include: {
                product: true,
              },
            },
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
      orderBy: [{ scheduledAt: "asc" }, { createdAt: "desc" }],
    })

    return installations.map(transformInstallation)
  }
}

export class PrismaGetInstallationRepository implements GetInstallationRepository {
  async getById(id: string, filters: ListInstallationsFilters): Promise<InstallationResponse | null> {
    const whereClause: Record<string, unknown> = { id }

    if (!filters.isAdmin) {
      whereClause.installers = {
        some: {
          installerId: filters.userId,
        },
      }
    }

    const installation = await prisma.installation.findFirst({
      where: whereClause,
      include: {
        sale: {
          include: {
            client: true,
            seller: true,
            items: {
              include: {
                product: true,
              },
            },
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
    })

    if (!installation) return null

    return transformInstallation(installation as Parameters<typeof transformInstallation>[0])
  }
}

export class PrismaUpdateInstallationRepository implements UpdateInstallationRepository {
  async update(
    id: string,
    input: UpdateInstallationInput,
    userId: string,
  ): Promise<InstallationResponse> {
    // Validate status transition against current state
    if (input.status !== undefined) {
      const current = await prisma.installation.findUnique({
        where: { id },
        select: { status: true },
      })

      if (!current) {
        throw new Error("Installation not found")
      }

      const currentStatus = current.status as InstallationStatus
      if (!canTransitionToStatus(currentStatus, input.status)) {
        throw new InstallationDomainError(
          "INVALID_STATUS_TRANSITION",
          `No se puede pasar de "${currentStatus}" a "${input.status}"`,
        )
      }
    }

    const completedAt =
      input.status === "completada" ? (input.completedAt ? new Date(input.completedAt) : new Date()) : undefined
    const startedAt = input.status === "en-progreso" ? new Date() : undefined

    // Merge usedProducts/warrantyPhotoYUrl into the existing detalles JSON payload
    let detallesJson: string | undefined
    if (input.usedProducts !== undefined || input.warrantyPhotoUrl !== undefined) {
      const current = await prisma.installation.findUnique({
        where: { id },
        select: { detalles: true },
      })
      let payload: Record<string, unknown> = {}
      if (current?.detalles) {
        try {
          const parsed = JSON.parse(current.detalles)
          if (parsed && typeof parsed === "object") payload = parsed
        } catch {
          payload = {}
        }
      }
      if (input.usedProducts) payload.usedProducts = input.usedProducts
      if (input.warrantyPhotoUrl) payload.warrantyPhotoUrl = input.warrantyPhotoUrl
      detallesJson = JSON.stringify(payload)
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
          ...(input.extraChargesNote !== undefined ? { extraChargesNote: input.extraChargesNote } : {}),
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
      })

      // Update linked sale status
      if (updated.saleId && input.status !== undefined) {
        await tx.sale.update({
          where: { id: updated.saleId },
          data: {
            installationStatus: input.status,
            ...(completedAt ? { installationCompletedAt: completedAt } : {}),
          },
        })
      }

      return updated
    })

    return transformInstallation(installation as Parameters<typeof transformInstallation>[0])
  }
}

export class PrismaDeleteInstallationRepository implements DeleteInstallationRepository {
  async delete(id: string): Promise<void> {
    const existing = await prisma.installation.findUnique({
      where: { id },
    })

    if (!existing) return

    await prisma.$transaction(async (tx) => {
      // 1. Eliminar asignaciones de instaladores
      await tx.installationInstaller.deleteMany({
        where: { installationId: id },
      })

      // 2. Eliminar kits asignados a la instalación
      await tx.installationKitInstallation.deleteMany({
        where: { installationId: id },
      })

      // 3. Desvincular movimientos de vehículo asociados (para no romper auditoría de stock)
      await tx.vehicleMovement.updateMany({
        where: { installationId: id },
        data: { installationId: null },
      })

      // 4. Eliminar físicamente la instalación de la base de datos
      await tx.installation.delete({
        where: { id },
      })

      // 5. Si la instalación estaba vinculada a una venta, resetear el estado de la venta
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
        })
      }
    })
  }
}

export class PrismaCreateInstallationRepository implements CreateInstallationRepository {
  async create(input: CreateInstallationInput, userId: string): Promise<InstallationResponse> {
    const scheduledDate = new Date(input.scheduledAt)
    if (Number.isNaN(scheduledDate.getTime())) {
      throw new Error("Invalid scheduledAt date")
    }

    const existingById = input.id
      ? await prisma.installation.findUnique({ where: { id: input.id } })
      : null
    if (existingById) {
      if (existingById.serviceType !== "technical_visit") {
        throw new Error("La visita técnica ya existe como otro tipo de instalación")
      }
      return this.createWithExisting(existingById.id, input, userId)
    }

    // Get sale if provided
    let sale = null
    if (input.saleId) {
      sale = await prisma.sale.findUnique({
        where: { id: input.saleId },
      })
    }

    // Check for existing installation
    const existingInstallation = input.saleId
      ? await prisma.installation.findUnique({
          where: { saleId: input.saleId },
        })
      : null

    if (existingInstallation) {
      return this.createWithExisting(existingInstallation.id, input, userId)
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
            (input.locationMeta ? JSON.stringify({ location: input.locationMeta }) : null),
          notes: input.notes || null,
          technicalDescription: input.technicalDescription || null,
          technicalDiagnosis: input.technicalDiagnosis || null,
          workToDo: input.workToDo || null,
          extraChargesApplicable: input.extraChargesApplicable ?? false,
          extraChargesNote: input.extraChargesNote || null,
          saleId: input.saleId || null,
          vehicleId: input.vehicleId && input.vehicleId !== "none" ? input.vehicleId : null,
          status: "pendiente",
          ...(input.installerIds?.length
            ? {
                installers: {
                  create: input.installerIds.map((installerId) => ({ installerId })),
                },
              }
            : {}),
          ...(input.kits?.length
            ? {
                kits: {
                  create: input.kits.map((k) => ({
                    ...(k.kitId !== "custom-kit-id-somme" ? { kitId: k.kitId } : {}),
                    quantity: k.quantity ?? 1,
                    unitPrice: k.unitPrice ?? 0,
                    ...(k.name ? { name: k.name } : {}),
                    ...(k.description ? { description: k.description } : {}),
                    ...(k.components ? { components: safeJson(k.components) } : {}),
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
      })

      // Update sale if linked
      if (created.saleId && sale) {
        await tx.sale.update({
          where: { id: created.saleId },
          data: {
            installationStatus: created.status,
            installationScheduledAt: created.scheduledAt,
            installationAssignedAt: new Date(),
          },
        })
      }

      return created
    })

    // ponytail: notifications outside tx — best-effort side effect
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
        placa: string
        marca: string | null
        modelo: string | null
        operators: Array<{ id: string; firstName: string; lastName: string }>
      } | null,
      installers: installation.installers as Array<{
        installer: { id: string; firstName: string; lastName: string }
      }>,
    })

    // ponytail: reminder outside tx — best-effort side effect
    if (installation.vehicleId && installation.scheduledAt) {
      scheduleInstallationReminder(installation.id, installation.scheduledAt)
    }

    return transformInstallation(installation as unknown as Parameters<typeof transformInstallation>[0])
  }

  async createWithExisting(
    id: string,
    input: Partial<CreateInstallationInput>,
    _userId: string,
  ): Promise<InstallationResponse> {
    const scheduledDate = input.scheduledAt ? new Date(input.scheduledAt) : new Date()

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
        (input.locationMeta ? JSON.stringify({ location: input.locationMeta }) : null),
      notes: input.notes || null,
      technicalDescription: input.technicalDescription || null,
      technicalDiagnosis: input.technicalDiagnosis || null,
      workToDo: input.workToDo || null,
      extraChargesApplicable: input.extraChargesApplicable ?? false,
      extraChargesNote: input.extraChargesNote || null,
    }

    // Handle vehicle connection
    if (input.vehicleId && input.vehicleId !== "none") {
      updateData.vehicle = { connect: { id: input.vehicleId } }
    } else {
      updateData.vehicle = { disconnect: true }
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
      })

      // Replace kits if provided on re-assignment
      if (input.kits?.length) {
        await tx.installationKitInstallation.deleteMany({ where: { installationId: id } })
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
        })
      }

      return updated
    })

    // ponytail: notifications outside tx — best-effort side effect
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
          placa: string
          marca: string | null
          modelo: string | null
          operators: Array<{ id: string; firstName: string; lastName: string }>
        } | null,
        installers: installation.installers as Array<{
          installer: { id: string; firstName: string; lastName: string }
        }>,
      })

      // ponytail: reminder outside tx — best-effort side effect
      scheduleInstallationReminder(installation.id, installation.scheduledAt)
    }

    return transformInstallation(installation as unknown as Parameters<typeof transformInstallation>[0])
  }
}

export class PrismaInstallationVehicleProductsRepository
  implements InstallationVehicleProductsRepository
{
  async listVehicleProductsForInstallation(
    id: string,
    context: InstallationAccessContext,
  ): Promise<InstallationVehicleProduct[]> {
    const whereClause: Record<string, unknown> = { id }

    if (!context.isAdmin) {
      whereClause.installers = {
        some: {
          installerId: context.userId,
        },
      }
    }

    const installation = await prisma.installation.findFirst({
      where: whereClause,
      include: {
        vehicle: true,
        installers: {
          include: {
            installer: true,
          },
        },
      },
    })

    if (!installation) {
      throw new Error("INSTALLATION_NOT_FOUND_OR_FORBIDDEN")
    }

    let targetVehicleId = installation.vehicleId

    if (!context.isAdmin && !targetVehicleId) {
      const userVehicles = await prisma.vehiculo.findMany({
        where: {
          operators: {
            some: {
              id: context.userId,
            },
          },
        },
        take: 1,
      })

      targetVehicleId = userVehicles[0]?.id ?? null
    }

    if (!targetVehicleId) {
      throw new Error("INSTALLATION_VEHICLE_NOT_RESOLVED")
    }

    const vehicleProducts = await prisma.vehicleProduct.findMany({
      where: {
        vehicleId: targetVehicleId,
        stock: {
          gt: 0,
        },
      },
      include: {
        product: {
          include: {
            category: true,
          },
        },
        vehicle: true,
      },
      orderBy: {
        product: {
          name: "asc",
        },
      },
    })

    return vehicleProducts.map((vp) => ({
      id: vp.id,
      productId: vp.productId,
      vehicleId: vp.vehicleId,
      stock: vp.stock,
      product: {
        id: vp.product.id,
        name: vp.product.name,
        code: vp.product.code,
        price: Number(vp.product.salePrice || 0),
      },
    }))
  }
}
