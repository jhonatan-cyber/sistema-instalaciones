import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({ products: vi.fn() }));
vi.mock("@/lib/prisma", () => ({
  prisma: { productCatalog: { findMany: mocks.products } },
}));
vi.mock(
  "@/modules/storefront-products/application/use-cases/storefront-base-url",
  () => ({ getStorefrontBaseUrl: () => "http://localhost" }),
);
vi.mock(
  "@/modules/storefront-products/infrastructure/mappers/storefront-product-mapper",
  () => ({
    mapStorefrontCatalogProduct: (p: { salePrice: number }) => ({
      price: p.salePrice,
      originalPrice: null,
    }),
  }),
);

describe("public quotation product pricing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.products.mockResolvedValue([{ salePrice: 100 }]);
  });
  it("returns the installer/technician sale price", async () => {
    const response = await GET();
    expect(response.status).toBe(200);
    expect((await response.json()).data[0].price).toBe(100);
    expect(mocks.products).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ active: true }),
      }),
    );
  });
});
