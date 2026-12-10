import type { Prisma, PrismaClient } from "@prisma/client";
import { assertOpenCashRecordExists } from "@/modules/cash/domain/open-cash-record";
import { adjustProductStockWithPrisma } from "@/modules/inventory/interface/api/adjust-product-stock";
import { registerSaleIncomeWithPrisma } from "@/modules/cash/interface/api/register-sale-income";
import {
  normalizeSerialNumbers,
  assertValidCreateSaleInput,
  resolveInitialInstallationStatus,
  type CreateSaleInput,
} from "../../domain/create-sale";
import {
  normalizeAndValidateSalePayments,
  summarizePaymentMethod,
} from "../../domain/payments";
import type { CreateSaleRepository } from "../../application/ports/create-sale-repository";
import { validateSaleAmounts } from "../../domain/sale-totals";
import { SalesDomainError } from "../../domain/errors";
import { InventoryDomainError } from "@/modules/inventory/domain/errors";

export class PrismaCreateSaleRepository implements CreateSaleRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateSaleInput) {
    assertValidCreateSaleInput(input);
    input = { ...input, ...validateSaleAmounts(input) };
    if (!input.branchId || input.branchId === "none")
      throw new SalesDomainError("La sucursal es requerida", 400);
    const {
      date,
      clientId,
      clientName,
      clientPhone,
      clientAddress,
      clientCi,
      sellerUserId,
      items,
      subtotal,
      tax,
      discount,
      total,
      paymentMethod,
      payments,
      installationCost,
      saleDetails,
      notes,
      installationDetails,
      installerId,
      installerCommission,
      installationScheduledAt,
      quotationId,
      branchId,
    } = input;

    const cashRecord = await this.findOpenCashRecord(branchId);
    const cashRecordId = cashRecord.id;
    const saleItems = items ?? [];
    const finalPayments = normalizeAndValidateSalePayments(
      payments,
      total!,
      paymentMethod || "efectivo",
    );
    const summaryPaymentMethod = summarizePaymentMethod(finalPayments);
    const productIds = [
      ...new Set(
        saleItems
          .map((item) => item.productId)
          .filter((productId): productId is string => Boolean(productId)),
      ),
    ];
    const products = await this.prisma.product.findMany({
      where: {
        id: {
          in: productIds,
        },
      },
      select: {
        id: true,
        catalogProductId: true,
        purchasePrice: true,
        name: true,
        branchId: true,
        active: true,
        catalogProduct: {
          select: {
            purchasePrice: true,
            name: true,
          },
        },
      },
    });
    if (products.length !== productIds.length) {
      const foundIds = new Set(products.map((p) => p.id));
      const missing = productIds.filter((id) => !foundIds.has(id as string));
      const { SalesDomainError } = await import("../../domain/errors");
      throw new SalesDomainError(
        `Producto no encontrado: ${missing.join(", ")}`,
        400,
      );
    }
    for (const product of products) {
      if (product.branchId !== branchId || !product.active) {
        throw new SalesDomainError(
          "El producto no está activo en la sucursal de la venta",
          400,
        );
      }
    }
    const productCatalogMap = new Map(
      products.map((product) => [product.id, product.catalogProductId ?? null]),
    );
    // Congelamos costo y nombre de cada linea para que editar luego el producto
    // (nombre, precio de compra) no altere las ventas ya realizadas.
    const unitCostMap = new Map(
      products.map((product) => [
        product.id,
        Number(product.catalogProduct?.purchasePrice ?? product.purchasePrice),
      ]),
    );
    const productNameMap = new Map(
      products.map((product) => [
        product.id,
        product.catalogProduct?.name ?? product.name,
      ]),
    );

    const finalInstallationStatus = resolveInitialInstallationStatus({
      installerId,
      installationCost,
      installationDetails,
    });

    const sale = await this.prisma
      .$transaction(async (tx) => {
        const createdSale = await tx.sale.create({
        data: {
          date: new Date(date as string | Date),
          clientId: clientId || null,
          clientName: clientName || null,
          clientPhone: clientPhone || null,
          clientAddress: clientAddress || null,
          clientCi: clientCi || null,
          sellerUserId: sellerUserId as string,
          subtotal: Number(subtotal),
          tax: Number(tax),
          discount: Number(discount),
          total: Number(total),
          paymentMethod: summaryPaymentMethod,
          payments: finalPayments as unknown as Prisma.InputJsonValue,
          status: "completada",
          installationStatus: finalInstallationStatus,
          installationCost: installationCost || 0,
          saleDetails: saleDetails || null,
          notes: notes?.trim() || null,
          installationDetails: installationDetails || null,
          installerId:
            installerId && installerId !== "none" ? installerId : null,
          installerCommission: installerCommission || 0,
          installationScheduledAt: installationScheduledAt
            ? new Date(installationScheduledAt)
            : null,
          quotationId: quotationId || null,
          branchId: branchId && branchId !== "none" ? branchId : null,
          cashRecordId,
          items: {
            create: saleItems.map((item) => ({
              productId: item.productId!,
              productCatalogId: productCatalogMap.get(item.productId!) ?? null,
              quantity: Number(item.quantity),
              price: Number(item.price),
              priceType: item.priceType ?? null,
              subtotal: Number(item.quantity) * Number(item.price),
              unitCost: unitCostMap.get(item.productId!) ?? 0,
              productName: productNameMap.get(item.productId!) ?? null,
              serialNumbers: normalizeSerialNumbers(
                (item as { serialNumbers?: string | string[] | null })
                  .serialNumbers,
              ),
            })),
          },
        },
        include: {
          client: true,
          seller: true,
          installer: true,
          items: {
            include: {
              product: true,
            },
          },
        },
      });

        for (const item of saleItems) {
          await adjustProductStockWithPrisma(tx, {
            productId: item.productId!,
            delta: -Number(item.quantity),
            branchId: branchId!,
            requireActive: true,
          });
        }

        if (quotationId) {
        await tx.quotation.update({
          where: { id: quotationId },
          data: {
            status: "convertida",
            convertedToSaleId: createdSale.id,
          },
        });
      }

        await this.recordCashIncome(tx, {
        cashRecordId,
        paymentMethod: summaryPaymentMethod,
        payments: finalPayments,
        total: Number(total),
        saleId: createdSale.id,
        clientName: clientName || "Cliente sin nombre",
        timestamp: new Date().toISOString(),
      });

        await this.createInstallationIfNeeded(tx, {
        saleId: createdSale.id,
        installerId,
        installerCommission,
        installationScheduledAt,
        clientName: clientName || "Cliente sin nombre",
        clientAddress,
        clientId,
      });

        return createdSale;
      })
      .catch((error) => {
        if (error instanceof InventoryDomainError)
          throw new SalesDomainError(error.message, 400);
        throw error;
      });

    return sale;
  }

  private async findOpenCashRecord(branchId?: string | null) {
    const scopedBranchId = branchId && branchId !== "none" ? branchId : null;
    const openCashRecord = await this.prisma.cashRecord.findFirst({
      where: scopedBranchId
        ? {
            branchId: scopedBranchId,
            closedAt: null,
          }
        : {
            closedAt: null,
          },
    });

    return assertOpenCashRecordExists(openCashRecord, scopedBranchId);
  }

  private async recordCashIncome(
    client: PrismaClient | Prisma.TransactionClient,
    input: {
      cashRecordId: string;
      paymentMethod?: string | null;
      payments?: Array<{ method: string; amount: number }> | null;
      total: number;
      saleId: string;
      clientName: string;
      timestamp: string;
    },
  ) {
    await registerSaleIncomeWithPrisma(client, input);
  }

  private async createInstallationIfNeeded(
    client: PrismaClient | Prisma.TransactionClient,
    input: {
      saleId: string;
      installerId?: string | null;
      installerCommission?: number | null;
      installationScheduledAt?: string | Date | null;
      clientName: string;
      clientAddress?: string | null;
      clientId?: string | null;
    },
  ) {
    if (
      !input.installerId ||
      input.installerId === "none" ||
      !input.installerCommission ||
      input.installerCommission <= 0 ||
      !input.installationScheduledAt
    ) {
      return;
    }

    try {
      const installation = await client.installation.create({
        data: {
          saleId: input.saleId,
          installerCommission: input.installerCommission,
          scheduledAt: new Date(input.installationScheduledAt),
          status: "pendiente",
          assignedAt: new Date(),
          clientName: input.clientName,
          clientAddress: input.clientAddress || null,
          clientId: input.clientId || null,
          detalles: null,
        },
      });

      await client.installationInstaller.create({
        data: {
          installationId: installation.id,
          installerId: input.installerId,
        },
      });

      await client.sale.update({
        where: { id: input.saleId },
        data: {
          installationStatus: "programada",
          installationAssignedAt: new Date(),
        },
      });
    } catch {
      // La venta principal no debe fallar si la instalacion opcional no pudo persistirse.
      return;
    }
  }
}
