import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  cleanupE2EData: vi.fn(),
  createPrismaClient: vi.fn(),
  disconnect: vi.fn(),
  loadEnv: vi.fn(),
  seedE2EState: vi.fn(),
}));

vi.mock("dotenv", () => ({ config: mocks.loadEnv }));

vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    constructor(options: unknown) {
      mocks.createPrismaClient(options);
    }

    $disconnect() {
      return mocks.disconnect();
    }
  },
}));

vi.mock("../tests/e2e-fixtures", () => ({
  cleanupE2EData: mocks.cleanupE2EData,
  seedE2EState: mocks.seedE2EState,
}));

import globalSetup from "../tests/global-setup";

describe("Playwright global setup database safety", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://test:test@localhost:5432/somme_e2e",
    );
    vi.stubEnv(
      "E2E_DATABASE_URL",
      "postgresql://test:test@localhost:5432/somme_e2e",
    );
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects remote databases before creating Prisma or cleaning fixtures", async () => {
    const remoteDatabaseUrl =
      "postgresql://test:test@database.example.com:5432/somme_e2e";
    vi.stubEnv("DATABASE_URL", remoteDatabaseUrl);
    vi.stubEnv("E2E_DATABASE_URL", remoteDatabaseUrl);

    await expect(globalSetup()).rejects.toThrow(/isolada|localhost|loopback/i);

    expect(mocks.createPrismaClient).not.toHaveBeenCalled();
    expect(mocks.cleanupE2EData).not.toHaveBeenCalled();
  });

  it("requires an explicit E2E database URL", async () => {
    vi.stubEnv("E2E_DATABASE_URL", "");

    await expect(globalSetup()).rejects.toThrow(/E2E_DATABASE_URL/);

    expect(mocks.createPrismaClient).not.toHaveBeenCalled();
    expect(mocks.cleanupE2EData).not.toHaveBeenCalled();
  });

  it("rejects a database URL that differs from the E2E URL", async () => {
    vi.stubEnv("DATABASE_URL", "postgresql://test:test@localhost:5432/somme");

    await expect(globalSetup()).rejects.toThrow(/coincidir/);

    expect(mocks.createPrismaClient).not.toHaveBeenCalled();
    expect(mocks.cleanupE2EData).not.toHaveBeenCalled();
  });

  it("rejects local databases without a disposable test suffix", async () => {
    const developmentDatabaseUrl =
      "postgresql://test:test@localhost:5432/somme";
    vi.stubEnv("DATABASE_URL", developmentDatabaseUrl);
    vi.stubEnv("E2E_DATABASE_URL", developmentDatabaseUrl);

    await expect(globalSetup()).rejects.toThrow(/_e2e o _test/);

    expect(mocks.createPrismaClient).not.toHaveBeenCalled();
    expect(mocks.cleanupE2EData).not.toHaveBeenCalled();
  });

  it("seeds fixtures only after accepting an isolated local database", async () => {
    await globalSetup();

    expect(mocks.createPrismaClient).toHaveBeenCalledWith({
      datasources: {
        db: { url: "postgresql://test:test@localhost:5432/somme_e2e" },
      },
    });
    expect(mocks.cleanupE2EData).toHaveBeenCalledOnce();
    expect(mocks.seedE2EState).toHaveBeenCalledOnce();
    expect(mocks.disconnect).toHaveBeenCalledOnce();
  });
});
