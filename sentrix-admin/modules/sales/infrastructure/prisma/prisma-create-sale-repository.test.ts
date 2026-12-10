import { beforeEach, describe, expect, it, vi } from "vitest";
import { CashDomainError } from "@/modules/cash/domain/errors";
import { PrismaCreateSaleRepository } from "./prisma-create-sale-repository";

type CreateSalePrismaClient = ConstructorParameters<
  typeof PrismaCreateSaleRepository
>[0];

const { adjustProductStockWithPrismaMock, registerSaleIncomeWithPrismaMock } =
  vi.hoisted(() => ({
    adjustProductStockWithPrismaMock: vi.fn(),
    registerSaleIncomeWithPrismaMock: vi.fn(),
  }));

vi.mock("@/modules/inventory/interface/api/adjust-product-stock", () => ({
  adjustProductStockWithPrisma: adjustProductStockWithPrismaMock,
}));

vi.mock("@/modules/cash/interface/api/register-sale-income", () => ({
  registerSaleIncomeWithPrisma: registerSaleIncomeWithPrismaMock,
}));

const baseInput = {
  date: "2026-04-24",
  clientId: "client-1",
  clientName: "Juan Perez",
  sellerUserId: "seller-1",
  items: [{ productId: "product-1", quantity: 2, price: 10 }],
  subtotal: 20,
  tax: 0,
  discount: 0,
  total: 20,
  paymentMethod: "efectivo",
  branchId: "branch-1",
};

describe("PrismaCreateSaleRepository", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fails when there is no open cash record for the branch", async () => {
    const prisma = {
      cashRecord: {
        findFirst: vi.fn().mockResolvedValue(null),
      },
    };

    const repository = new PrismaCreateSaleRepository(
      prisma as unknown as CreateSalePrismaClient,
    );

    await expect(repository.create(baseInput)).rejects.toThrowError(
      new CashDomainError(
        "No se puede realizar la venta. No hay una caja abierta para esta sucursal.",
      ),
    );
  });

  it("creates the sale, adjusts stock and registers cash income", async () => {
    const createdSale = { id: "sale-1" };
    const prisma = {
      cashRecord: {
        findFirst: vi.fn().mockResolvedValue({ id: "cash-1" }),
      },
      product: {
        findMany: vi
          .fn()
          .mockResolvedValue([
            {
              id: "product-1",
              branchId: "branch-1",
              active: true,
              catalogProductId: null,
            },
          ]),
      },
      installation: {
        create: vi.fn(),
      },
      installationInstaller: {
        create: vi.fn(),
      },
      sale: {
        create: vi.fn().mockResolvedValue(createdSale),
        update: vi.fn(),
      },
      quotation: {
        update: vi.fn(),
      },
      $transaction: vi.fn(
        async (callback: (client: typeof prisma) => unknown) =>
          callback(prisma),
      ),
    };

    registerSaleIncomeWithPrismaMock.mockResolvedValueOnce(undefined);

    const repository = new PrismaCreateSaleRepository(
      prisma as unknown as CreateSalePrismaClient,
    );

    await expect(
      repository.create({ ...baseInput, notes: "  Entregar por la tarde  " }),
    ).resolves.toEqual(createdSale);

    expect(prisma.sale.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          cashRecordId: "cash-1",
          subtotal: 20,
          tax: 0,
          discount: 0,
          total: 20,
          installationStatus: "sin_instalacion",
          notes: "Entregar por la tarde",
        }),
      }),
    );
    expect(adjustProductStockWithPrismaMock).toHaveBeenCalledWith(prisma, {
      productId: "product-1",
      delta: -2,
      branchId: "branch-1",
      requireActive: true,
    });
    expect(registerSaleIncomeWithPrismaMock).toHaveBeenCalledWith(
      prisma,
      expect.objectContaining({
        cashRecordId: "cash-1",
        saleId: "sale-1",
        total: 20,
        paymentMethod: "efectivo",
      }),
    );
  });

  it("congela el costo de compra del catalogo en cada linea de la venta", async () => {
    const createdSale = { id: "sale-cost" };
    const prisma = {
      cashRecord: {
        findFirst: vi.fn().mockResolvedValue({ id: "cash-1" }),
      },
      product: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: "product-1",
            branchId: "branch-1",
            active: true,
            catalogProductId: "catalog-1",
            purchasePrice: 8,
            catalogProduct: { purchasePrice: 6 },
          },
        ]),
      },
      installation: {
        create: vi.fn(),
      },
      installationInstaller: {
        create: vi.fn(),
      },
      sale: {
        create: vi.fn().mockResolvedValue(createdSale),
        update: vi.fn(),
      },
      quotation: {
        update: vi.fn(),
      },
      $transaction: vi.fn(
        async (callback: (client: typeof prisma) => unknown) =>
          callback(prisma),
      ),
    };

    registerSaleIncomeWithPrismaMock.mockResolvedValueOnce(undefined);

    const repository = new PrismaCreateSaleRepository(
      prisma as unknown as CreateSalePrismaClient,
    );

    await repository.create(baseInput);

    expect(prisma.sale.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          items: expect.objectContaining({
            create: [
              expect.objectContaining({
                productId: "product-1",
                unitCost: 6,
              }),
            ],
          }),
        }),
      }),
    );
  });

  it("congela el nombre del producto en cada linea de la venta", async () => {
    const createdSale = { id: "sale-name" };
    const prisma = {
      cashRecord: {
        findFirst: vi.fn().mockResolvedValue({ id: "cash-1" }),
      },
      product: {
        findMany: vi.fn().mockResolvedValue([
          {
            id: "product-1",
            branchId: "branch-1",
            active: true,
            catalogProductId: "catalog-1",
            purchasePrice: 8,
            name: "Nombre Legacy",
            catalogProduct: { purchasePrice: 6, name: "Cámara HD 4K" },
          },
        ]),
      },
      installation: {
        create: vi.fn(),
      },
      installationInstaller: {
        create: vi.fn(),
      },
      sale: {
        create: vi.fn().mockResolvedValue(createdSale),
        update: vi.fn(),
      },
      quotation: {
        update: vi.fn(),
      },
      $transaction: vi.fn(
        async (callback: (client: typeof prisma) => unknown) =>
          callback(prisma),
      ),
    };

    registerSaleIncomeWithPrismaMock.mockResolvedValueOnce(undefined);

    const repository = new PrismaCreateSaleRepository(
      prisma as unknown as CreateSalePrismaClient,
    );

    await repository.create(baseInput);

    expect(prisma.sale.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          items: expect.objectContaining({
            create: [
              expect.objectContaining({
                productId: "product-1",
                productName: "Cámara HD 4K",
              }),
            ],
          }),
        }),
      }),
    );
  });

  it("creates a sale with split payments and registers income per method", async () => {
    const createdSale = { id: "sale-split" };
    const prisma = {
      cashRecord: {
        findFirst: vi.fn().mockResolvedValue({ id: "cash-1" }),
      },
      product: {
        findMany: vi
          .fn()
          .mockResolvedValue([
            {
              id: "product-1",
              branchId: "branch-1",
              active: true,
              catalogProductId: null,
            },
          ]),
      },
      installation: {
        create: vi.fn(),
      },
      installationInstaller: {
        create: vi.fn(),
      },
      sale: {
        create: vi.fn().mockResolvedValue(createdSale),
        update: vi.fn(),
      },
      quotation: {
        update: vi.fn(),
      },
      $transaction: vi.fn(
        async (callback: (client: typeof prisma) => unknown) =>
          callback(prisma),
      ),
    };
    registerSaleIncomeWithPrismaMock.mockResolvedValueOnce(undefined);

    const repository = new PrismaCreateSaleRepository(
      prisma as unknown as CreateSalePrismaClient,
    );

    await repository.create({
      ...baseInput,
      payments: [
        { method: "efectivo", amount: 5 },
        { method: "qr", amount: 15 },
      ],
    });

    expect(prisma.sale.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          paymentMethod: "mixto",
          payments: [
        { method: "efectivo", amount: 5 },
        { method: "qr", amount: 15 },
      ],
        }),
      }),
    );
    expect(registerSaleIncomeWithPrismaMock).toHaveBeenCalledWith(
      prisma,
      expect.objectContaining({
        cashRecordId: "cash-1",
        saleId: "sale-split",
        total: 20,
        paymentMethod: "mixto",
        payments: [
        { method: "efectivo", amount: 5 },
        { method: "qr", amount: 15 },
      ],
      }),
    );
  });

  it("creates installation records and converts the quotation when needed", async () => {
    const createdSale = { id: "sale-2" };
    const installation = { id: "installation-1" };
    const prisma = {
      cashRecord: {
        findFirst: vi.fn().mockResolvedValue({ id: "cash-1" }),
      },
      product: {
        findMany: vi
          .fn()
          .mockResolvedValue([
            {
              id: "product-1",
              branchId: "branch-1",
              active: true,
              catalogProductId: "catalog-1",
            },
          ]),
      },
      installation: {
        create: vi.fn().mockResolvedValue(installation),
      },
      installationInstaller: {
        create: vi.fn().mockResolvedValue({}),
      },
      sale: {
        create: vi.fn().mockResolvedValue(createdSale),
        update: vi.fn().mockResolvedValue({}),
      },
      quotation: {
        update: vi.fn().mockResolvedValue({}),
      },
      $transaction: vi.fn(
        async (callback: (client: typeof prisma) => unknown) =>
          callback(prisma),
      ),
    };

    registerSaleIncomeWithPrismaMock.mockResolvedValueOnce(undefined);

    const repository = new PrismaCreateSaleRepository(
      prisma as unknown as CreateSalePrismaClient,
    );

    await expect(
      repository.create({
        ...baseInput,
        quotationId: "quotation-1",
        installerId: "installer-1",
        installerCommission: 15,
        installationScheduledAt: "2026-04-25T10:00:00.000Z",
        installationCost: 50,
      }),
    ).resolves.toEqual(createdSale);

    expect(prisma.quotation.update).toHaveBeenCalledWith({
      where: { id: "quotation-1" },
      data: {
        status: "convertida",
        convertedToSaleId: "sale-2",
      },
    });
    expect(prisma.installation.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          saleId: "sale-2",
          installerCommission: 15,
          status: "pendiente",
        }),
      }),
    );
    expect(prisma.installationInstaller.create).toHaveBeenCalledWith({
      data: {
        installationId: "installation-1",
        installerId: "installer-1",
      },
    });
    expect(prisma.sale.update).toHaveBeenCalledWith({
      where: { id: "sale-2" },
      data: {
        installationStatus: "programada",
        installationAssignedAt: expect.any(Date),
      },
    });
  });
});
