import type { PrismaClient } from "@prisma/client";
import { CashDomainError } from "../../domain/errors";
import type { CashRecordSalesQueryRepository } from "../../application/ports/cash-record-sales-query-repository";
import {
  resolveTransactionProduct,
  resolveTransactionProductName,
  withFrozenProductName,
} from "@/modules/products-catalog/domain/services/TransactionPresenter";

export class PrismaCashRecordSalesQueryRepository implements CashRecordSalesQueryRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async listSales(cashRecordId: string) {
    const cashRecord = await this.prisma.cashRecord.findUnique({
      where: { id: cashRecordId },
    });

    if (!cashRecord) {
      throw new CashDomainError("Registro de caja no encontrado", 404);
    }

    const sales = await this.prisma.sale.findMany({
      where: {
        cashRecordId,
      },
      include: {
        client: true,
        seller: true,
        installer: true,
        items: {
          include: {
            product: true,
            productCatalog: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return sales.map((sale) => ({
      id: sale.id,
      date: sale.date.toISOString(),
      clientId: sale.clientId,
      client: sale.client,
      clientName: sale.client
        ? `${sale.client.firstName} ${sale.client.lastName}`
        : sale.clientName || "Cliente Manual",
      sellerUserId: sale.sellerUserId,
      seller: sale.seller,
      sellerName: `${sale.seller.firstName} ${sale.seller.lastName}`,
      cashRecordId: sale.cashRecordId,
      items: sale.items.map((item) => ({
        productId: item.productId,
        // El nombre congelado se impone sobre el producto porque la UI lee
        // `item.product.name`.
        product: withFrozenProductName(
          resolveTransactionProduct(item.product, item.productCatalog),
          item.productName,
        ),
        productName: resolveTransactionProductName({
          product: item.product,
          productCatalog: item.productCatalog,
          snapshotName: item.productName,
          productId: item.productId,
        }),
        quantity: item.quantity,
        price: item.price,
        subtotal: item.subtotal,
      })),
      subtotal: sale.subtotal,
      tax: sale.tax,
      discount: sale.discount,
      total: sale.total,
      paymentMethod: sale.paymentMethod,
      payments:
        (sale.payments as { method: string; amount: number }[] | null) ??
        undefined,
      status: sale.status,
      installationStatus: sale.installationStatus,
      installationCost: sale.installationCost,
      saleDetails: sale.saleDetails,
      installationDetails: sale.installationDetails,
      installerId: sale.installerId,
      installer: sale.installer,
      installerName: sale.installer
        ? `${sale.installer.firstName} ${sale.installer.lastName}`
        : null,
      installerCommission: sale.installerCommission,
      installationScheduledAt: sale.installationScheduledAt
        ? sale.installationScheduledAt.toISOString()
        : null,
      quotationId: sale.quotationId,
      createdAt: sale.createdAt.toISOString(),
    }));
  }
}
