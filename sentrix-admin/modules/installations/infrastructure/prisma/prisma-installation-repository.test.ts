import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, transactionClient } = vi.hoisted(() => {
  const transactionClient = {
    installation: { update: vi.fn() },
    sale: { update: vi.fn() },
  };

  return {
    transactionClient,
    prismaMock: {
      installation: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
      },
      $transaction: vi.fn(),
    },
  };
});

vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import {
  PrismaInstallationQueryRepository,
  PrismaUpdateInstallationRepository,
} from "./prisma-installation-repository";

function installationRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "installation-1",
    saleId: null,
    sale: null,
    clientId: null,
    client: null,
    clientName: "Client",
    clientPhone: null,
    clientAddress: null,
    installers: [],
    vehicle: null,
    vehicleId: null,
    installerCommission: 0,
    installationCost: 0,
    serviceType: "installation",
    shift: null,
    status: "pendiente",
    scheduledAt: new Date("2026-12-15T10:00:00.000Z"),
    timeStart: null,
    timeEnd: null,
    assignedAt: new Date("2026-12-10T10:00:00.000Z"),
    completedAt: null,
    completedByUser: null,
    startedAt: null,
    startedByUser: null,
    installationDetails: null,
    detalles: JSON.stringify({
      usedProducts: [
        { productId: "product-1", name: "Cable", quantity: 2, price: 4 },
      ],
      warrantyPhotoUrl: "/warranty.jpg",
      location: { latitude: -17.78, longitude: -63.18, placeLabel: "Site" },
    }),
    notes: null,
    technicalDescription: null,
    technicalDiagnosis: null,
    workToDo: null,
    extraChargesApplicable: false,
    extraChargesNote: null,
    kits: [],
    createdAt: new Date("2026-12-09T10:00:00.000Z"),
    updatedAt: new Date("2026-12-10T10:00:00.000Z"),
    ...overrides,
  };
}

describe("Prisma installation repositories", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("filters non-admin reads and maps persisted details to the response contract", async () => {
    prismaMock.installation.findMany.mockResolvedValue([installationRow()]);
    const repository = new PrismaInstallationQueryRepository();

    const installations = await repository.list({
      userId: "installer-1",
      isAdmin: false,
    });

    expect(prismaMock.installation.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { installers: { some: { installerId: "installer-1" } } },
      }),
    );
    expect(installations[0]).toMatchObject({
      id: "installation-1",
      scheduledAt: "2026-12-15T10:00:00.000Z",
      installerCommission: 0,
      usedProducts: [
        { productId: "product-1", name: "Cable", quantity: 2, price: 4 },
      ],
      warrantyPhotoUrl: "/warranty.jpg",
      locationMeta: { latitude: -17.78, longitude: -63.18, placeLabel: "Site" },
    });
  });

  it("keeps installation and related sale updates inside one rollback boundary", async () => {
    let persistedStatus = "en-progreso";
    const updated = installationRow({ status: "completada", saleId: "sale-1" });
    transactionClient.installation.update.mockImplementation(
      async ({ data }) => {
        persistedStatus = data.status;
        return updated;
      },
    );
    transactionClient.sale.update.mockRejectedValue(
      new Error("sale update failed"),
    );
    prismaMock.installation.findUnique.mockResolvedValue({
      status: "en-progreso",
    });
    prismaMock.$transaction.mockImplementation(async (callback) => {
      const previousStatus = persistedStatus;
      try {
        return await callback(transactionClient);
      } catch (error) {
        persistedStatus = previousStatus;
        throw error;
      }
    });
    const repository = new PrismaUpdateInstallationRepository();

    await expect(
      repository.update("installation-1", { status: "completada" }, "user-1"),
    ).rejects.toThrow("sale update failed");

    expect(transactionClient.sale.update).toHaveBeenCalledWith({
      where: { id: "sale-1" },
      data: expect.objectContaining({ installationStatus: "completada" }),
    });
    expect(persistedStatus).toBe("en-progreso");
  });
});
