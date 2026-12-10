import { beforeEach, describe, expect, it, vi } from "vitest";
import { SalesDomainError } from "../../domain/errors";
import { PrismaFullUpdateSaleRepository } from "./prisma-full-update-sale-repository";

type FullUpdatePrismaClient = ConstructorParameters<
  typeof PrismaFullUpdateSaleRepository
>[0];

const { adjustProductStockWithPrismaMock } = vi.hoisted(() => ({
  adjustProductStockWithPrismaMock: vi.fn(),
}));

vi.mock("@/modules/inventory/interface/api/adjust-product-stock", () => ({
  adjustProductStockWithPrisma: adjustProductStockWithPrismaMock,
}));

const existingSale = {
  id: "sale-1",
  status: "pendiente",
  total: 100,
  subtotal: 100,
  discount: 0,
  tax: 0,
  paymentMethod: "efectivo",
  clientName: "Juan Perez",
  clientId: "client-1",
  clientPhone: "123456",
  clientAddress: "Calle 123",
  clientCi: "CI-001",
  sellerUserId: "seller-1",
  branchId: "branch-1",
  cashRecordId: "cash-1",
  date: new Date("2026-05-01"),
  items: [{ productId: "product-1", quantity: 2, price: 50, subtotal: 100 }],
};

const updateInput = {
  id: "sale-1",
  clientId: "client-1",
  clientName: "Juan Perez",
  clientPhone: "654321",
  items: [
    { productId: "product-1", quantity: 1, price: 50, subtotal: 50 },
    { productId: "product-2", quantity: 1, price: 30, subtotal: 30 },
  ],
  total: 80,
  subtotal: 80,
  branchId: "branch-1",
  paymentMethod: "efectivo",
};

function makePrisma(overrides: Record<string, unknown> = {}) {
  const tx = {
    product: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: "product-1",
          branchId: "branch-1",
          active: true,
          stock: 10,
          name: "Product 1",
        },
        {
          id: "product-2",
          branchId: "branch-1",
          active: true,
          stock: 5,
          name: "Product 2",
        },
      ]),
    },
    saleItem: {
      deleteMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
    sale: {
      update: vi.fn().mockResolvedValue({ id: "sale-1" }),
    },
    cashRecord: {
      findUnique: vi.fn().mockResolvedValue({
        id: "cash-1",
        metadata: {
          paymentMethods: {
            efectivo: {
              total: 100,
              count: 1,
              sales: [{ saleId: "sale-1" }],
            },
          },
        },
        closingBalance: 100,
      }),
      update: vi.fn().mockResolvedValue({}),
    },
    client: {
      findUnique: vi
        .fn()
        .mockResolvedValue({
          id: "client-1",
          creditBalance: 0,
        }),
      update: vi.fn().mockResolvedValue({}),
    },
    cashMovement: {
      updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({}),
      update: vi.fn().mockResolvedValue({}),
      deleteMany: vi.fn().mockResolvedValue({ count: 0 }),
      createMany: vi.fn().mockResolvedValue({ count: 1 }),
    },
  };

  return {
    sale: {
      findUnique: vi
        .fn()
        .mockResolvedValueOnce(existingSale)
        .mockResolvedValueOnce({
          ...existingSale,
          client: null,
          seller: null,
          installer: null,
          items: [
            {
              productId: "product-1",
              quantity: 1,
              price: 50,
              subtotal: 50,
              product: { name: "Product 1" },
              productCatalog: null,
            },
            {
              productId: "product-2",
              quantity: 1,
              price: 30,
              subtotal: 30,
              product: { name: "Product 2" },
              productCatalog: null,
            },
          ],
          convertedFrom: null,
        }),
    },
    cashRecord: {
      findUnique: vi.fn().mockResolvedValue({
        id: "cash-1",
        metadata: {
          paymentMethods: {
            efectivo: {
              total: 100,
              count: 1,
              sales: [{ saleId: "sale-1" }],
            },
          },
        },
        closingBalance: 100,
      }),
      update: vi.fn().mockResolvedValue({}),
    },
    $transaction: vi.fn(async (callback: (client: typeof tx) => unknown) =>
      callback(tx),
    ),
    ...overrides,
  };
}

describe("PrismaFullUpdateSaleRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws when sale does not exist", async () => {
    const prisma = {
      sale: { findUnique: vi.fn().mockResolvedValue(null) },
    };

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );

    await expect(repository.updateFull(updateInput)).rejects.toThrowError(
      new SalesDomainError("Venta no encontrada", 404),
    );
  });

  it("throws when sale is cancelled", async () => {
    const prisma = {
      sale: {
        findUnique: vi.fn().mockResolvedValue({
          ...existingSale,
          status: "cancelada",
        }),
      },
    };

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );

    await expect(repository.updateFull(updateInput)).rejects.toThrowError(
      new SalesDomainError("No se puede editar una venta cancelada", 400),
    );
  });

  it("throws when product does not exist", async () => {
    const prisma = makePrisma();
    prisma.sale.findUnique = vi.fn().mockResolvedValueOnce(existingSale);
    (prisma.$transaction as ReturnType<typeof vi.fn>).mockImplementation(
      async (
        callback: (client: {
          product: { findMany: ReturnType<typeof vi.fn> };
        }) => unknown,
      ) =>
        callback({
          product: { findMany: vi.fn().mockResolvedValue([]) },
        }),
    );

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );

    await expect(repository.updateFull(updateInput)).rejects.toThrowError(
      new SalesDomainError("Producto product-1 no encontrado", 400),
    );
  });

  it("throws when stock is insufficient", async () => {
    const prisma = makePrisma();
    (prisma.$transaction as ReturnType<typeof vi.fn>).mockImplementation(
      async (
        callback: (client: {
          product: { findMany: ReturnType<typeof vi.fn> };
        }) => unknown,
      ) =>
        callback({
          product: {
            findMany: vi.fn().mockResolvedValue([
              {
                id: "product-1",
                branchId: "branch-1",
                active: true,
                stock: 0,
                name: "Product 1",
              },
              {
                id: "product-2",
                branchId: "branch-1",
                active: true,
                stock: 0,
                name: "Product 2",
              },
            ]),
          },
        }),
    );

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );





    await expect(repository.updateFull(updateInput)).rejects.toThrowError(
      new SalesDomainError(
        "Stock insuficiente para el producto Product 2. Disponible: 0, solicitado: 1",
        400,
      ),
    );
  });

  it("updates sale successfully with stock adjustment", async () => {
    const prisma = makePrisma();

    (prisma.$transaction as ReturnType<typeof vi.fn>).mockImplementation(
      async (
        callback: (client: {
          product: { findMany: ReturnType<typeof vi.fn> };
          saleItem: { deleteMany: ReturnType<typeof vi.fn> };
          sale: { update: ReturnType<typeof vi.fn> };
          cashMovement: {
            updateMany: ReturnType<typeof vi.fn>;
            findUnique: ReturnType<typeof vi.fn>;
            create: ReturnType<typeof vi.fn>;
            update: ReturnType<typeof vi.fn>;
          };
        }) => unknown,
      ) =>
        callback({
          product: {
            findMany: vi.fn().mockResolvedValue([
              {
                id: "product-1",
                branchId: "branch-1",
                active: true,
                stock: 10,
                name: "Product 1",
              },
              {
                id: "product-2",
                branchId: "branch-1",
                active: true,
                stock: 10,
                name: "Product 2",
              },
            ]),
          },
          saleItem: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
          sale: { update: vi.fn().mockResolvedValue({ id: "sale-1" }) },
          cashMovement: {
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
            findUnique: vi.fn().mockResolvedValue(null),
            create: vi.fn().mockResolvedValue({}),
            update: vi.fn().mockResolvedValue({}),
          },
        }),
    );

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );

    const result = await repository.updateFull(updateInput);

    expect(result).toBeDefined();
    expect(result.id).toBe("sale-1");


    expect(adjustProductStockWithPrismaMock).toHaveBeenCalledTimes(2);


    expect(adjustProductStockWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({ product: expect.any(Object) }),
      { productId: "product-1", delta: 1 },
    );


    expect(adjustProductStockWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({ product: expect.any(Object) }),
      {
        productId: "product-2",
        delta: -1,
        branchId: "branch-1",
        requireActive: true,
      },
    );


    expect(prisma.$transaction).toHaveBeenCalled();


    expect(prisma.cashRecord.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "cash-1" },
        data: expect.objectContaining({
          closingBalance: { increment: -20 },
        }),
      }),
    );
  });

  it("handles payment method change correctly", async () => {
    const prisma = makePrisma();
    (prisma.$transaction as ReturnType<typeof vi.fn>).mockImplementation(
      async (
        callback: (client: {
          product: { findMany: ReturnType<typeof vi.fn> };
          saleItem: { deleteMany: ReturnType<typeof vi.fn> };
          sale: { update: ReturnType<typeof vi.fn> };
          cashMovement: {
            updateMany: ReturnType<typeof vi.fn>;
            findUnique: ReturnType<typeof vi.fn>;
            create: ReturnType<typeof vi.fn>;
            update: ReturnType<typeof vi.fn>;
          };
        }) => unknown,
      ) =>
        callback({
          product: {
            findMany: vi.fn().mockResolvedValue([
              {
                id: "product-1",
                branchId: "branch-1",
                active: true,
                stock: 10,
                name: "Product 1",
              },
              {
                id: "product-2",
                branchId: "branch-1",
                active: true,
                stock: 10,
                name: "Product 2",
              },
            ]),
          },
          saleItem: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
          sale: { update: vi.fn().mockResolvedValue({ id: "sale-1" }) },
          cashMovement: {
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
            findUnique: vi.fn().mockResolvedValue(null),
            create: vi.fn().mockResolvedValue({}),
            update: vi.fn().mockResolvedValue({}),
          },
        }),
    );

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );

    await repository.updateFull({
      ...updateInput,
      paymentMethod: "qr",
    });



    expect(prisma.cashRecord.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "cash-1" },
        data: expect.objectContaining({
          cashIncome: { increment: -100 },
          qrIncome: { increment: 80 },
        }),
      }),
    );
  });

  it("records payment method reclassification in metadata", async () => {
    const prisma = makePrisma();
    (prisma.$transaction as ReturnType<typeof vi.fn>).mockImplementation(
      async (
        callback: (client: {
          product: { findMany: ReturnType<typeof vi.fn> };
          saleItem: { deleteMany: ReturnType<typeof vi.fn> };
          sale: { update: ReturnType<typeof vi.fn> };
          cashMovement: {
            updateMany: ReturnType<typeof vi.fn>;
            findUnique: ReturnType<typeof vi.fn>;
            create: ReturnType<typeof vi.fn>;
            update: ReturnType<typeof vi.fn>;
          };
        }) => unknown,
      ) =>
        callback({
          product: {
            findMany: vi.fn().mockResolvedValue([
              {
                id: "product-1",
                branchId: "branch-1",
                active: true,
                stock: 10,
                name: "Product 1",
              },
              {
                id: "product-2",
                branchId: "branch-1",
                active: true,
                stock: 10,
                name: "Product 2",
              },
            ]),
          },
          saleItem: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
          sale: { update: vi.fn().mockResolvedValue({ id: "sale-1" }) },
          cashMovement: {
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
            findUnique: vi.fn().mockResolvedValue(null),
            create: vi.fn().mockResolvedValue({}),
            update: vi.fn().mockResolvedValue({}),
          },
        }),
    );

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );

    await repository.updateFull({
      ...updateInput,
      paymentMethod: "qr",
    });


    const updateCall = (prisma.cashRecord.update as ReturnType<typeof vi.fn>)
      .mock.calls[0];
    const metadata = updateCall[0].data.metadata;

    expect(metadata.reclassifications).toBeDefined();
    expect(metadata.reclassifications).toHaveLength(1);
    expect(metadata.reclassifications[0]).toMatchObject({
      type: "payment_method_change",
      saleId: "sale-1",
      oldPaymentMethod: "efectivo",
      newPaymentMethod: "qr",
      amount: 80,
    });
    expect(metadata.reclassifications[0].description).toContain(
      "efectivo → qr",
    );
  });

  it("does not update cash record when payment method and total are unchanged", async () => {
    const prisma = makePrisma();
    (prisma.$transaction as ReturnType<typeof vi.fn>).mockImplementation(
      async (
        callback: (client: {
          product: { findMany: ReturnType<typeof vi.fn> };
          saleItem: { deleteMany: ReturnType<typeof vi.fn> };
          sale: { update: ReturnType<typeof vi.fn> };
          cashMovement: {
            updateMany: ReturnType<typeof vi.fn>;
            findUnique: ReturnType<typeof vi.fn>;
            create: ReturnType<typeof vi.fn>;
            update: ReturnType<typeof vi.fn>;
          };
        }) => unknown,
      ) =>
        callback({
          product: {
            findMany: vi
              .fn()
              .mockResolvedValue([
                {
                  id: "product-1",
                  branchId: "branch-1",
                  active: true,
                  stock: 10,
                  name: "Product 1",
                },
              ]),
          },
          saleItem: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
          sale: { update: vi.fn().mockResolvedValue({ id: "sale-1" }) },
          cashMovement: {
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
            findUnique: vi.fn().mockResolvedValue(null),
            create: vi.fn().mockResolvedValue({}),
            update: vi.fn().mockResolvedValue({}),
          },
        }),
    );

    const sameInput = {
      ...updateInput,
      items: [
        { productId: "product-1", quantity: 2, price: 50, subtotal: 100 },
      ],
      total: 100,
      subtotal: 100,
      paymentMethod: "efectivo",
    };

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );

    await repository.updateFull(sameInput);


    expect(prisma.cashRecord.update).not.toHaveBeenCalled();
  });

  it("aggregates duplicated products in input to avoid double stock discount", async () => {
    const prisma = makePrisma();
    (prisma.$transaction as ReturnType<typeof vi.fn>).mockImplementation(
      async (
        callback: (client: {
          product: { findMany: ReturnType<typeof vi.fn> };
          saleItem: { deleteMany: ReturnType<typeof vi.fn> };
          sale: { update: ReturnType<typeof vi.fn> };
          cashMovement: {
            updateMany: ReturnType<typeof vi.fn>;
            findUnique: ReturnType<typeof vi.fn>;
            create: ReturnType<typeof vi.fn>;
            update: ReturnType<typeof vi.fn>;
          };
        }) => unknown,
      ) =>
        callback({
          product: {
            findMany: vi
              .fn()
              .mockResolvedValue([
                {
                  id: "product-1",
                  branchId: "branch-1",
                  active: true,
                  stock: 10,
                  name: "Product 1",
                },
              ]),
          },
          saleItem: { deleteMany: vi.fn().mockResolvedValue({ count: 1 }) },
          sale: { update: vi.fn().mockResolvedValue({ id: "sale-1" }) },
          cashMovement: {
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
            findUnique: vi.fn().mockResolvedValue(null),
            create: vi.fn().mockResolvedValue({}),
            update: vi.fn().mockResolvedValue({}),
          },
        }),
    );

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );

    await repository.updateFull({
      ...updateInput,
      items: [
        { productId: "product-1", quantity: 1, price: 50, subtotal: 50 },
        { productId: "product-1", quantity: 2, price: 50, subtotal: 100 },
      ],
      total: 150,
      subtotal: 150,
    });


    expect(adjustProductStockWithPrismaMock).toHaveBeenCalledTimes(1);
    expect(adjustProductStockWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({ product: expect.any(Object) }),
      {
        productId: "product-1",
        delta: -1,
        branchId: "branch-1",
        requireActive: true,
      },
    );
  });

  it("returns stock and decreases cash balance when a product is removed from sale", async () => {
    const existingSaleWithTwoProducts = {
      ...existingSale,
      total: 130,
      subtotal: 130,
      items: [
        { productId: "product-1", quantity: 2, price: 50, subtotal: 100 },
        { productId: "product-2", quantity: 1, price: 30, subtotal: 30 },
      ],
    };

    const prisma = makePrisma({
      sale: {
        findUnique: vi
          .fn()
          .mockResolvedValueOnce(existingSaleWithTwoProducts)
          .mockResolvedValueOnce({
            ...existingSaleWithTwoProducts,
            total: 100,
            subtotal: 100,
            client: null,
            seller: null,
            installer: null,
            items: [
              {
                productId: "product-1",
                quantity: 2,
                price: 50,
                subtotal: 100,
                product: { name: "Product 1" },
                productCatalog: null,
              },
            ],
            convertedFrom: null,
          }),
      },
      cashRecord: {
        findUnique: vi.fn().mockResolvedValue({
          id: "cash-1",
          metadata: {
            paymentMethods: {
              efectivo: {
                total: 130,
                count: 1,
                sales: [{ saleId: "sale-1" }],
              },
            },
          },
          closingBalance: 130,
        }),
        update: vi.fn().mockResolvedValue({}),
      },
    });

    (prisma.$transaction as ReturnType<typeof vi.fn>).mockImplementation(
      async (
        callback: (client: {
          product: { findMany: ReturnType<typeof vi.fn> };
          saleItem: { deleteMany: ReturnType<typeof vi.fn> };
          sale: { update: ReturnType<typeof vi.fn> };
          cashMovement: {
            updateMany: ReturnType<typeof vi.fn>;
            findUnique: ReturnType<typeof vi.fn>;
            create: ReturnType<typeof vi.fn>;
            update: ReturnType<typeof vi.fn>;
          };
        }) => unknown,
      ) =>
        callback({
          product: {
            findMany: vi.fn().mockResolvedValue([
              {
                id: "product-1",
                branchId: "branch-1",
                active: true,
                stock: 10,
                name: "Product 1",
              },
              {
                id: "product-2",
                branchId: "branch-1",
                active: true,
                stock: 10,
                name: "Product 2",
              },
            ]),
          },
          saleItem: { deleteMany: vi.fn().mockResolvedValue({ count: 2 }) },
          sale: { update: vi.fn().mockResolvedValue({ id: "sale-1" }) },
          cashMovement: {
            updateMany: vi.fn().mockResolvedValue({ count: 0 }),
            findUnique: vi.fn().mockResolvedValue(null),
            create: vi.fn().mockResolvedValue({}),
            update: vi.fn().mockResolvedValue({}),
          },
        }),
    );

    const repository = new PrismaFullUpdateSaleRepository(
      prisma as unknown as FullUpdatePrismaClient,
    );

    await repository.updateFull({
      ...updateInput,
      items: [
        { productId: "product-1", quantity: 2, price: 50, subtotal: 100 },
      ],
      total: 100,
      subtotal: 100,
      paymentMethod: "efectivo",
    });


    expect(adjustProductStockWithPrismaMock).toHaveBeenCalledWith(
      expect.objectContaining({ product: expect.any(Object) }),
      { productId: "product-2", delta: 1 },
    );


    expect(adjustProductStockWithPrismaMock).toHaveBeenCalledTimes(1);


    const cashUpdateCall = (
      prisma.cashRecord.update as ReturnType<typeof vi.fn>
    ).mock.calls[0];
    expect(cashUpdateCall[0]).toMatchObject({
      where: { id: "cash-1" },
      data: expect.objectContaining({
        closingBalance: { increment: -30 },
        cashIncome: { increment: -30 },
      }),
    });
  });
});
