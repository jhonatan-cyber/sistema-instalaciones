import { describe, expect, it, vi } from "vitest";
import { getOrder } from "./order-use-cases";
import { OrderNotFoundError } from "../../domain/errors";
import type {
  GetOrderRepository,
  OrderResponse,
} from "../ports/order-repository";

const order = { id: "order-1", code: "ABC12345" } as OrderResponse;

const validId = "11111111-1111-4111-8111-111111111111";

function createFakeRepository() {
  return {
    getById: vi.fn<(id: string) => Promise<OrderResponse | null>>(),
    getByCode: vi.fn<(code: string) => Promise<OrderResponse | null>>(),
  };
}

describe("getOrder", () => {
  it("returns the order by id without consulting the code", async () => {
    const repository = createFakeRepository();
    repository.getById.mockResolvedValue(order);

    const result = await getOrder(
      repository as unknown as GetOrderRepository,
      validId,
    );

    expect(result).toBe(order);
    expect(repository.getById).toHaveBeenCalledWith(validId);
    expect(repository.getByCode).not.toHaveBeenCalled();
  });

  it("falls back to the public code when the id lookup does not find the order", async () => {
    const repository = createFakeRepository();
    repository.getById.mockResolvedValue(null);
    repository.getByCode.mockResolvedValue(order);

    const result = await getOrder(
      repository as unknown as GetOrderRepository,
      "ABC12345",
    );

    expect(result).toBe(order);
    expect(repository.getById).toHaveBeenCalledWith("ABC12345");
    expect(repository.getByCode).toHaveBeenCalledWith("ABC12345");
  });

  it("falls back to the code when the UUID does not exist", async () => {
    const repository = createFakeRepository();
    repository.getById.mockResolvedValue(null);
    repository.getByCode.mockResolvedValue(order);

    const result = await getOrder(
      repository as unknown as GetOrderRepository,
      validId,
    );

    expect(result).toBe(order);
    expect(repository.getById).toHaveBeenCalledWith(validId);
    expect(repository.getByCode).toHaveBeenCalledWith(validId);
  });

  it("throws OrderNotFoundError when neither id nor code exists", async () => {
    const repository = createFakeRepository();
    repository.getById.mockResolvedValue(null);
    repository.getByCode.mockResolvedValue(null);

    await expect(
      getOrder(repository as unknown as GetOrderRepository, "ZZZZZZZZ"),
    ).rejects.toBeInstanceOf(OrderNotFoundError);
  });

  it("throws for an empty id without querying", async () => {
    const repository = createFakeRepository();

    await expect(
      getOrder(repository as unknown as GetOrderRepository, ""),
    ).rejects.toBeInstanceOf(OrderNotFoundError);
    expect(repository.getById).not.toHaveBeenCalled();
    expect(repository.getByCode).not.toHaveBeenCalled();
  });
});
