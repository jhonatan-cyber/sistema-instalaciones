import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import type { VehicleInput } from "../../domain/vehicle";
import { VehicleDomainError } from "../../domain/vehicle";
import type {
  CreateVehicleRepository,
  UpdateVehicleRepository,
  DeleteVehicleRepository,
  ToggleVehicleStatusRepository,
  UpdateVehicleOperatorsRepository,
  VehicleQueryRepository,
  VehicleReportsRepository,
  VehicleReportsResponse,
  VehicleResponse,
} from "../../application/ports/vehicle-repository";

function transformVehicle(vehiculo: {
  id: string;
  placa: string;
  marca: string | null;
  modelo: string | null;
  anio: number | null;
  color: string | null;
  descripcion: string | null;
  activo: boolean;
  createdAt: Date;
  updatedAt: Date;
  operators: Array<{
    id: string;
    ci: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string | null;
  }>;
}): VehicleResponse {
  return {
    ...vehiculo,
    createdAt: vehiculo.createdAt.toISOString(),
    updatedAt: vehiculo.updatedAt?.toISOString(),
  };
}

export class PrismaVehicleQueryRepository implements VehicleQueryRepository {
  async list(): Promise<VehicleResponse[]> {
    const vehiculos = await prisma.vehiculo.findMany({
      include: {
        operators: {
          select: {
            id: true,
            ci: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });
    return vehiculos.map(transformVehicle);
  }

  async getById(id: string): Promise<VehicleResponse | null> {
    const vehiculo = await prisma.vehiculo.findUnique({
      where: { id },
      include: {
        operators: {
          select: {
            id: true,
            ci: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });
    if (!vehiculo) return null;
    return transformVehicle(vehiculo);
  }
}

export class PrismaCreateVehicleRepository implements CreateVehicleRepository {
  async create(
    input: VehicleInput,
    operatorIds?: string[],
  ): Promise<VehicleResponse> {
    const vehiculo = await prisma.vehiculo.create({
      data: {
        ...input,
        ...(operatorIds && operatorIds.length > 0
          ? { operators: { connect: operatorIds.map((id) => ({ id })) } }
          : {}),
      } as Prisma.VehiculoCreateInput,
      include: {
        operators: {
          select: {
            id: true,
            ci: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });
    return transformVehicle(vehiculo);
  }
}

export class PrismaUpdateVehicleRepository implements UpdateVehicleRepository {
  async update(
    id: string,
    input: Partial<VehicleInput>,
    operatorIds?: string[],
  ): Promise<VehicleResponse> {
    const vehiculo = await prisma.vehiculo.update({
      where: { id },
      data: {
        ...input,
        ...(operatorIds
          ? { operators: { set: operatorIds.map((opId) => ({ id: opId })) } }
          : {}),
      } as Prisma.VehiculoUpdateInput,
      include: {
        operators: {
          select: {
            id: true,
            ci: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });
    return transformVehicle(vehiculo);
  }
}

export class PrismaDeleteVehicleRepository implements DeleteVehicleRepository {
  async delete(id: string): Promise<void> {
    await prisma.vehiculo.delete({ where: { id } });
  }
}

export class PrismaToggleVehicleStatusRepository implements ToggleVehicleStatusRepository {
  async toggleStatus(id: string, active: boolean): Promise<VehicleResponse> {
    const existingVehicle = await prisma.vehiculo.findUnique({ where: { id } });
    if (!existingVehicle) {
      throw new VehicleDomainError("NOT_FOUND", "Vehiculo no encontrado");
    }

    const updatedVehicle = await prisma.vehiculo.update({
      where: { id },
      data: { activo: active },
      include: {
        operators: {
          select: {
            id: true,
            ci: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return transformVehicle(updatedVehicle);
  }
}

export class PrismaUpdateVehicleOperatorsRepository implements UpdateVehicleOperatorsRepository {
  async updateOperators(
    id: string,
    operatorIds: string[],
  ): Promise<VehicleResponse> {
    const existingVehicle = await prisma.vehiculo.findUnique({ where: { id } });
    if (!existingVehicle) {
      throw new VehicleDomainError("NOT_FOUND", "Vehiculo no encontrado");
    }

    const updatedVehicle = await prisma.vehiculo.update({
      where: { id },
      data: {
        operators: {
          set: operatorIds.map((operatorId) => ({ id: operatorId })),
        },
      },
      include: {
        operators: {
          select: {
            id: true,
            ci: true,
            firstName: true,
            lastName: true,
            email: true,
            phone: true,
          },
        },
      },
    });

    return transformVehicle(updatedVehicle);
  }
}

export class PrismaVehicleReportsRepository implements VehicleReportsRepository {
  async getReports(id: string): Promise<VehicleReportsResponse> {
    const vehicle = await prisma.vehiculo.findUnique({ where: { id } });
    if (!vehicle) {
      throw new VehicleDomainError("NOT_FOUND", "Vehiculo no encontrado");
    }

    const supplyMovements = await prisma.vehicleMovement.findMany({
      where: {
        vehicleId: id,
        OR: [
          { type: "supply" },
          { type: "assignment" },
          { type: "adjustment", quantity: { gt: 0 } },
        ],
      },
      include: {
        product: true,
        user: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const withdrawalMovements = await prisma.vehicleMovement.findMany({
      where: {
        vehicleId: id,
        OR: [
          { type: "withdrawal" },
          { type: "adjustment", quantity: { lt: 0 } },
        ],
      },
      include: {
        product: true,
        user: true,
        installation: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return {
      supplies: supplyMovements.map((movement) => ({
        id: movement.id,
        productId: movement.productId,
        // El nombre congelado en el movimiento gana: renombrar el producto no debe
        // reescribir el historial del vehiculo.
        productName: movement.productName || movement.product.name,
        productCode: movement.product.code,
        quantityAdded: movement.quantity,
        stockBefore: movement.stockBefore || 0,
        stockAfter: movement.stockAfter || 0,
        suppliedBy: movement.userId || "",
        suppliedByName: movement.user
          ? `${movement.user.firstName} ${movement.user.lastName}`
          : "Usuario no disponible",
        suppliedAt: movement.createdAt.toISOString(),
        vehicleId: id,
        vehiclePlaca: vehicle.placa,
        reason: movement.reason,
      })),
      withdrawals: withdrawalMovements.map((movement) => ({
        id: movement.id,
        productId: movement.productId,
        // El nombre congelado en el movimiento gana: renombrar el producto no debe
        // reescribir el historial del vehiculo.
        productName: movement.productName || movement.product.name,
        productCode: movement.product.code,
        quantity: Math.abs(movement.quantity),
        withdrawnBy: movement.userId || "",
        withdrawnByName: movement.user
          ? `${movement.user.firstName} ${movement.user.lastName}`
          : "Usuario no disponible",
        withdrawnAt: movement.createdAt.toISOString(),
        installationCode: movement.installation?.id.slice(-8) || null,
        vehicleId: id,
        vehiclePlaca: vehicle.placa,
        reason: movement.reason,
      })),
    };
  }
}
