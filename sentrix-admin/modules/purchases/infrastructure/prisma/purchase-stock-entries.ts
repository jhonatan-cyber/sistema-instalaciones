import type { Prisma } from "@prisma/client";

type Tx = Prisma.TransactionClient;

type PurchaseStockEntryItem = {
  productId: string;
  productCatalogId?: string | null;
  productName?: string | null;
  quantity: number;
  price: number;
  subtotal: number;
};

type PurchaseStockEntryContext = {
  purchaseId: string;
  buyerUserId: string;
  branchId: string;
  supplierName: string;
  paymentMethod: string;
  total: number;
  purchaseDate: Date;
  purchaseNotes?: string | null;
  items: PurchaseStockEntryItem[];
};

function formatPurchaseStockEntryNotes(
  context: Omit<PurchaseStockEntryContext, "items">,
  item: PurchaseStockEntryItem,
) {
  const details = [
    `[purchase:${context.purchaseId}]`,
    `proveedor=${context.supplierName}`,
    `metodoPago=${context.paymentMethod}`,
    `montoTotal=${context.total}`,
    `precioUnitario=${item.price}`,
    `subtotalItem=${item.subtotal}`,
    `cantidad=${item.quantity}`,
    `usuario=${context.buyerUserId}`,
    `fecha=${context.purchaseDate.toISOString()}`,
  ];

  const base = `Entrada por compra. ${details.join(" | ")}`;
  const notes = context.purchaseNotes?.trim();

  return notes ? `${base} | nota=${notes}` : base;
}

export async function createStockEntriesForPurchase(
  tx: Tx,
  context: PurchaseStockEntryContext,
) {
  for (const item of context.items) {
    await tx.stockEntry.create({
      data: {
        productId: item.productId,
        productCatalogId: item.productCatalogId ?? null,
        // Nombre congelado: el kardex no debe seguir al producto si se renombra.
        productName: item.productName ?? null,
        quantity: item.quantity,
        reason: "compra",
        notes: formatPurchaseStockEntryNotes(context, item),
        userId: context.buyerUserId,
        branchId: context.branchId,
        date: context.purchaseDate,
      },
    });
  }
}

export async function deleteStockEntriesForPurchase(
  tx: Tx,
  purchaseId: string,
) {
  await tx.stockEntry.deleteMany({
    where: {
      reason: "compra",
      notes: {
        contains: `[purchase:${purchaseId}]`,
      },
    },
  });
}
