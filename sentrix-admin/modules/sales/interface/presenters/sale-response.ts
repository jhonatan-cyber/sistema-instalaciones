import {
  resolveTransactionProduct,
  resolveTransactionProductName,
  withFrozenProductName,
} from "@/modules/products-catalog/domain/services/TransactionPresenter";

type SaleItemPresenterInput = {
  product?: Parameters<typeof resolveTransactionProduct>[0];
  productCatalog?: Parameters<typeof resolveTransactionProduct>[1];
  productId?: string | null;
  productName?: string | null;
} & Record<string, unknown>;

type SalePresenterInput = {
  items: SaleItemPresenterInput[];
} & Record<string, unknown>;

type PresentedSaleItem<T extends SaleItemPresenterInput> = Omit<
  T,
  "productName"
> & {
  product: ReturnType<typeof resolveTransactionProduct>;
  productName: string;
};

type PresentedSale<T extends SalePresenterInput> = Omit<T, "items"> & {
  items: PresentedSaleItem<T["items"][number]>[];
  branchName: string | null;
  sellerName: string | null;
};

export function presentSale<T extends SalePresenterInput>(
  sale: T,
): PresentedSale<T> {
  // El detalle trae `branch` (objeto) desde Prisma; se expone `branchName`
  // para que SaleDetailDialog muestre la sucursal sin depender del listado
  // (mismo contrato que prisma-sales-query-repository).
  const branch = (sale as { branch?: { name?: string } | null }).branch;
  const seller = (
    sale as {
      seller?: { firstName?: string | null; lastName?: string | null } | null;
    }
  ).seller;
  const sellerName = [seller?.firstName, seller?.lastName]
    .filter((name): name is string => Boolean(name?.trim()))
    .join(" ");

  return {
    ...sale,
    branchName: branch?.name || null,
    sellerName: sellerName || null,
    items: sale.items.map((item) => ({
      ...item,
      // El nombre congelado se impone sobre el producto porque dialogos, PDFs y
      // exports leen `item.product.name`; asi renombrar un producto no
      // reescribe ventas ya realizadas.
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
    })),
  } as PresentedSale<T>;
}
