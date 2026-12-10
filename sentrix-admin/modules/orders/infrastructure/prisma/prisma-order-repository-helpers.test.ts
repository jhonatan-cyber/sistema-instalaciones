import { describe, expect, it } from "vitest";
import {
  appendRegisteredByMetadata,
  generateStoreOrderCode,
  parsePickupBranchIdFromNotes,
} from "./prisma-order-repository-helpers";

describe("order repository helpers", () => {
  it("generates an eight-character order code", () => {
    expect(generateStoreOrderCode()).toMatch(/^[A-Z0-9]{8}$/);
  });

  it("adds registration metadata while preserving trimmed notes", () => {
    expect(
      appendRegisteredByMetadata("  Venta mostrador  ", {
        id: "user-1",
        firstName: "Ana",
        lastName: "Pérez",
      }),
    ).toBe(
      "Venta mostrador [registered_by_id:user-1] [registered_by_name:Ana Pérez]",
    );
  });

  it("normalizes empty notes and parses the pickup branch metadata", () => {
    expect(appendRegisteredByMetadata("  ", null)).toBeNull();
    expect(parsePickupBranchIdFromNotes(null)).toBeNull();
    expect(
      parsePickupBranchIdFromNotes("Entrega [pickup_branch_id: branch-4 ]"),
    ).toBe("branch-4");
  });
});
