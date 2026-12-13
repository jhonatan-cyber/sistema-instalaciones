import type { Prisma } from "@prisma/client";
import type { ProductVehicleResponse } from "../../application/ports/product-vehicle-repository";

export type VehicleProductWithIncludes = Prisma.VehicleProductGetPayload<{
  include: {
    product: { include: { category: true; brand: true } };
    vehicle: true;
    creator: true;
    updater: true;
  };
}>;

export function serializeProductVehicle(
  assignment: unknown,
): ProductVehicleResponse | null {
  const record = assignment as VehicleProductWithIncludes;
  if (!record) return null;

  return {
    id: record.id,
    vehicleId: record.vehicleId,
    productId: record.productId,
    stock: record.stock,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
    createdBy: record.createdBy ?? undefined,
    updatedBy: record.updatedBy ?? undefined,
    product: record.product
      ? {
          id: record.product.id,
          name: record.product.name,
          code: record.product.code,
          description: record.product.description ?? null,
          photo: record.product.photo ?? null,
          unit: record.product.unit ?? null,
          brand: record.product.brandText ?? record.product.brand?.name ?? null,
          stock: record.product.stock,
          category: record.product.category
            ? {
                id: record.product.category.id,
                name: record.product.category.name,
              }
            : null,
        }
      : undefined,
    vehicle: record.vehicle
      ? {
          id: record.vehicle.id,
          name: [record.vehicle.marca, record.vehicle.modelo]
            .filter(Boolean)
            .join(" "),
          plate: record.vehicle.placa ?? null,
        }
      : undefined,
    creator: record.creator
      ? {
          id: record.creator.id,
          name: `${record.creator.firstName} ${record.creator.lastName}`.trim(),
        }
      : null,
    updater: record.updater
      ? {
          id: record.updater.id,
          name: `${record.updater.firstName} ${record.updater.lastName}`.trim(),
        }
      : null,
  };
}
