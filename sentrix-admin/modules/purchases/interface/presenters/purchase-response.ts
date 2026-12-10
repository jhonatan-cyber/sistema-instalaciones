import {
  resolveTransactionProduct,
  resolveTransactionProductName,
  withFrozenProductName,
} from "@/modules/products-catalog/domain/services/TransactionPresenter";

type PurchaseItemPresenterInput = {
  product?: Parameters<typeof resolveTransactionProduct>[0];
  productCatalog?: Parameters<typeof resolveTransactionProduct>[1];
  productId?: string | null;
  productName?: string | null;
} & Record<string, unknown>;

type PurchasePresenterInput = {
  items: PurchaseItemPresenterInput[];
} & Record<string, unknown>;

type PresentedPurchaseItem<T extends PurchaseItemPresenterInput> = Omit<
  T,
  "productName"
> & {
  product: ReturnType<typeof resolveTransactionProduct>;
  productName: string;
};

type PresentedPurchase<T extends PurchasePresenterInput> = Omit<T, "items"> & {
  items: PresentedPurchaseItem<T["items"][number]>[];
};

export function presentPurchase<T extends PurchasePresenterInput>(
  purchase: T,
): PresentedPurchase<T> {
  return {
    ...purchase,
    items: purchase.items.map((item) => {
      const productName = resolveTransactionProductName({
        product: item.product,
        productCatalog: item.productCatalog,
        snapshotName: item.productName,
        productId: item.productId,
        fallback: "Producto eliminado",
      });

      return {
        ...item,
        // El nombre congelado se impone sobre el producto porque dialogos y
        // exports leen `item.product.name`.
        product: withFrozenProductName(
          resolveTransactionProduct(item.product, item.productCatalog),
          item.productName,
        ),
        productName,
      };
    }),
  } as PresentedPurchase<T>;
}
