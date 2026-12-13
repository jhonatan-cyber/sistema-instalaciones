import { logger } from "@/lib/server/logger";
import { prisma } from "@/lib/prisma";

export async function consolidateVehicleDuplicateProducts(
  vehicleId: string,
): Promise<void> {
  await prisma.$transaction(async (transaction) => {
    const assignments = await transaction.vehicleProduct.findMany({
      where: { vehicleId },
      include: {
        product: {
          select: {
            id: true,
            catalogProductId: true,
          },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const grouped = new Map<string, typeof assignments>();
    for (const assignment of assignments) {
      const groupKey =
        assignment.product?.catalogProductId ?? assignment.productId;
      const group = grouped.get(groupKey) ?? [];
      group.push(assignment);
      grouped.set(groupKey, group);
    }

    for (const [, group] of grouped) {
      if (group.length <= 1) continue;

      const [keeper, ...duplicates] = group;
      const totalStock = group.reduce(
        (sum, item) => sum + (item.stock ?? 0),
        0,
      );

      await transaction.vehicleProduct.update({
        where: { id: keeper.id },
        data: { stock: totalStock },
      });

      await transaction.vehicleProduct.deleteMany({
        where: { id: { in: duplicates.map((duplicate) => duplicate.id) } },
      });

      logger.info(
        `[VEHICLE_PRODUCTS] Consolidado ${duplicates.length} duplicado(s) en vehículo ${vehicleId} para catálogo ${keeper.product?.catalogProductId ?? keeper.productId}.`,
      );
    }
  });
}
