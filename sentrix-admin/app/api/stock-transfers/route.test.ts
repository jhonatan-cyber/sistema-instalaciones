import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  requirePermissionMock,
  transactionMock,
  triggerInventoryUpdateMock,
  loggerErrorMock,
} = vi.hoisted(() => ({
  requirePermissionMock: vi.fn(),
  transactionMock: vi.fn(),
  triggerInventoryUpdateMock: vi.fn(),
  loggerErrorMock: vi.fn(),
}));

vi.mock("@/lib/api-permissions", () => ({
  requirePermission: requirePermissionMock,
  isPermissionError: (result: unknown) => result instanceof Response,
}));
vi.mock("@/lib/prisma", () => ({ prisma: { $transaction: transactionMock } }));
vi.mock("@/lib/server/logger", () => ({ logger: { error: loggerErrorMock } }));
vi.mock(
  "@/modules/products-catalog/infrastructure/realtime/PusherInventoryPublisher",
  () => ({
    triggerInventoryUpdate: triggerInventoryUpdateMock,
  }),
);

interface ProductRecord {
  id: string;
  catalogProductId: string;
  branchId: string;
  name: string;
  stock: number;
}

interface DatabaseState {
  products: ProductRecord[];
  transfers: Array<{
    id: string;
    fromBranchId: string;
    toBranchId: string;
    notes?: string | null;
  }>;
}

interface ProductWhere {
  id?: string;
  catalogProductId?: string;
  branchId?: string;
}

interface StockUpdate {
  decrement?: number;
  increment?: number;
}

let databaseState: DatabaseState;

function createTransactionClient(state: DatabaseState) {
  return {
    stockTransfer: {
      create: async ({
        data,
      }: {
        data: {
          fromBranchId: string;
          toBranchId: string;
          notes?: string | null;
        };
      }) => {
        const transfer = {
          id: "transfer-1",
          fromBranchId: data.fromBranchId,
          toBranchId: data.toBranchId,
          notes: data.notes,
        };
        state.transfers.push(transfer);
        return transfer;
      },
    },
    product: {
      findFirst: async ({ where }: { where: ProductWhere }) => {
        const product = state.products.find(
          (candidate) =>
            (!where.id || candidate.id === where.id) &&
            (!where.catalogProductId ||
              candidate.catalogProductId === where.catalogProductId) &&
            (!where.branchId || candidate.branchId === where.branchId),
        );
        return product
          ? { id: product.id, name: product.name, stock: product.stock }
          : null;
      },
      update: async ({
        where,
        data,
      }: {
        where: { id: string };
        data: { stock: StockUpdate };
      }) => {
        const product = state.products.find(
          (candidate) => candidate.id === where.id,
        );
        if (!product) throw new Error(`Unknown product ${where.id}`);
        product.stock += data.stock.increment ?? 0;
        product.stock -= data.stock.decrement ?? 0;
        return product;
      },
    },
  };
}

function createPostRequest(body: unknown) {
  return new Request("https://somme.test/api/stock-transfers", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  }) as NextRequest;
}

describe("POST /api/stock-transfers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requirePermissionMock.mockResolvedValue({ userId: "user-1" });
    triggerInventoryUpdateMock.mockResolvedValue(undefined);
    databaseState = {
      products: [
        {
          id: "product-origin",
          catalogProductId: "catalog-1",
          branchId: "branch-a",
          name: "Camera",
          stock: 5,
        },
        {
          id: "product-destination",
          catalogProductId: "catalog-1",
          branchId: "branch-b",
          name: "Camera",
          stock: 1,
        },
      ],
      transfers: [],
    };
    transactionMock.mockImplementation(
      async (
        callback: (
          tx: ReturnType<typeof createTransactionClient>,
        ) => Promise<unknown>,
      ) => {
        const snapshot = structuredClone(databaseState);
        try {
          return await callback(createTransactionClient(databaseState));
        } catch (error) {
          databaseState = snapshot;
          throw error;
        }
      },
    );
  });

  it("creates a completed transfer, moves stock and publishes after success", async () => {
    const { POST } = await import("./route");
    const response = await POST(
      createPostRequest({
        fromBranchId: "branch-a",
        toBranchId: "branch-b",
        notes: "Traslado operativo",
        items: [{ catalogProductId: "catalog-1", quantity: 3 }],
      }),
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      id: "transfer-1",
      fromBranchId: "branch-a",
      toBranchId: "branch-b",
      notes: "Traslado operativo",
    });
    expect(
      databaseState.products.map(({ id, stock }) => ({ id, stock })),
    ).toEqual([
      { id: "product-origin", stock: 2 },
      { id: "product-destination", stock: 4 },
    ]);
    expect(databaseState.transfers).toHaveLength(1);
    expect(transactionMock).toHaveBeenCalledOnce();
    expect(triggerInventoryUpdateMock).toHaveBeenCalledOnce();
  });

  it("rejects incomplete data before opening a transaction", async () => {
    const { POST } = await import("./route");
    const response = await POST(
      createPostRequest({
        fromBranchId: "branch-a",
        toBranchId: "",
        items: [],
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Datos incompletos",
    });
    expect(transactionMock).not.toHaveBeenCalled();
  });

  it("returns the source product's error when stock is insufficient", async () => {
    databaseState.products[0].stock = 1;
    const { POST } = await import("./route");
    const response = await POST(
      createPostRequest({
        fromBranchId: "branch-a",
        toBranchId: "branch-b",
        items: [{ catalogProductId: "catalog-1", quantity: 3 }],
      }),
    );

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({
      error: "Stock insuficiente en sucursal de origen para: Camera",
    });
    expect(databaseState.products[0].stock).toBe(1);
    expect(databaseState.transfers).toHaveLength(0);
    expect(triggerInventoryUpdateMock).not.toHaveBeenCalled();
  });

  it("rolls back earlier item changes when a later item lacks stock", async () => {
    const { POST } = await import("./route");
    const response = await POST(
      createPostRequest({
        fromBranchId: "branch-a",
        toBranchId: "branch-b",
        items: [
          { catalogProductId: "catalog-1", quantity: 4 },
          { catalogProductId: "catalog-1", quantity: 2 },
        ],
      }),
    );

    expect(response.status).toBe(400);
    expect(
      databaseState.products.map(({ id, stock }) => ({ id, stock })),
    ).toEqual([
      { id: "product-origin", stock: 5 },
      { id: "product-destination", stock: 1 },
    ]);
    expect(databaseState.transfers).toHaveLength(0);
    expect(triggerInventoryUpdateMock).not.toHaveBeenCalled();
  });
});
