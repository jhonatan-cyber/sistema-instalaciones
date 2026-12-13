import { prisma } from "@/lib/prisma";
import type {
  InstallationAccessContext,
  InstallationVehicleProduct,
  ListInstallationsFilters,
} from "../../domain/installation";
import type {
  GetInstallationRepository,
  InstallationResponse,
  InstallationVehicleProductsRepository,
  ListInstallationsRepository,
} from "../../application/ports/installation-repository";
import { transformInstallation } from "./prisma-installation-mappers";

export class PrismaInstallationQueryRepository implements ListInstallationsRepository {
  async list(
    filters: ListInstallationsFilters,
  ): Promise<InstallationResponse[]> {
    const where: Record<string, unknown> = {};

    if (filters.status) {
      where.status = filters.status;
    }

    if (!filters.isAdmin) {
      where.installers = {
        some: {
          installerId: filters.userId,
        },
      };
    } else if (filters.installerId) {
      where.installers = {
        some: {
          installerId: filters.installerId,
        },
      };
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
    });

    return installations.map(transformInstallation);
  }
}

export class PrismaGetInstallationRepository implements GetInstallationRepository {
  async getById(
    id: string,
    filters: ListInstallationsFilters,
  ): Promise<InstallationResponse | null> {
    const whereClause: Record<string, unknown> = { id };

    if (!filters.isAdmin) {
      whereClause.installers = {
        some: {
          installerId: filters.userId,
        },
      };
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
    });

    if (!installation) return null;

    return transformInstallation(
      installation as Parameters<typeof transformInstallation>[0],
    );
  }
}

export class PrismaInstallationVehicleProductsRepository implements InstallationVehicleProductsRepository {
  async listVehicleProductsForInstallation(
    id: string,
    context: InstallationAccessContext,
  ): Promise<InstallationVehicleProduct[]> {
    const whereClause: Record<string, unknown> = { id };

    if (!context.isAdmin) {
      whereClause.installers = {
        some: {
          installerId: context.userId,
        },
      };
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
    });

    if (!installation) {
      throw new Error("INSTALLATION_NOT_FOUND_OR_FORBIDDEN");
    }

    let targetVehicleId = installation.vehicleId;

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
      });

      targetVehicleId = userVehicles[0]?.id ?? null;
    }

    if (!targetVehicleId) {
      throw new Error("INSTALLATION_VEHICLE_NOT_RESOLVED");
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
    });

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
    }));
  }
}
