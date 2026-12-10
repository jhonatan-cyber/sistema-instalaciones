import { describe, expect, it } from "vitest"
import {
  validateWithdrawalInput,
  calculateTotalWithdrawalQuantity,
  canCancelWithdrawal,
  canCompleteWithdrawal,
  getNextWithdrawalStatus,
  validateWithdrawalQuantities,
  canUserModifyWithdrawal,
} from "./WithdrawalDomainService"

describe("WithdrawalDomainService", () => {
  describe("validateWithdrawalInput", () => {
    const validInput = {
      products: [{ productId: "prod-1", quantity: 2 }],
      userId: "user-1",
      reason: "Merma",
      branchId: "branch-1",
    }

    it("accepts valid input", () => {
      expect(validateWithdrawalInput(validInput).valid).toBe(true)
    })

    it("requires products", () => {
      expect(validateWithdrawalInput({ ...validInput, products: [] }).valid).toBe(false)
    })

    it("requires userId", () => {
      expect(validateWithdrawalInput({ ...validInput, userId: "" }).valid).toBe(false)
    })

    it("requires reason", () => {
      expect(validateWithdrawalInput({ ...validInput, reason: "" }).valid).toBe(false)
    })

    it("requires branchId", () => {
      expect(validateWithdrawalInput({ ...validInput, branchId: "" }).valid).toBe(false)
    })
  })

  describe("calculateTotalWithdrawalQuantity", () => {
    it("sums all quantities", () => {
      expect(calculateTotalWithdrawalQuantity([
        { productId: "p1", quantity: 3 },
        { productId: "p2", quantity: 5 },
      ])).toBe(8)
    })
  })

  describe("canCancelWithdrawal", () => {
    it("allows cancel when pending", () => {
      expect(canCancelWithdrawal("pending")).toBe(true)
    })

    it("blocks cancel when completed", () => {
      expect(canCancelWithdrawal("completed")).toBe(false)
    })

    it("blocks cancel when cancelled", () => {
      expect(canCancelWithdrawal("cancelled")).toBe(false)
    })
  })

  describe("canCompleteWithdrawal", () => {
    it("allows complete when pending", () => {
      expect(canCompleteWithdrawal("pending")).toBe(true)
    })

    it("blocks complete when already completed", () => {
      expect(canCompleteWithdrawal("completed")).toBe(false)
    })
  })

  describe("getNextWithdrawalStatus", () => {
    it("transitions pending → completed", () => {
      expect(getNextWithdrawalStatus("pending", "complete")).toBe("completed")
    })

    it("transitions pending → cancelled", () => {
      expect(getNextWithdrawalStatus("pending", "cancel")).toBe("cancelled")
    })

    it("rejects invalid transition", () => {
      expect(getNextWithdrawalStatus("completed", "cancel")).toBeNull()
    })
  })

  describe("validateWithdrawalQuantities", () => {
    it("rejects zero quantities", () => {
      expect(validateWithdrawalQuantities([{ quantity: 0 }]).valid).toBe(false)
    })

    it("rejects negative quantities", () => {
      expect(validateWithdrawalQuantities([{ quantity: -1 }]).valid).toBe(false)
    })

    it("accepts valid quantities", () => {
      expect(validateWithdrawalQuantities([{ quantity: 5 }]).valid).toBe(true)
    })
  })

  describe("canUserModifyWithdrawal", () => {
    it("admin can always modify", () => {
      expect(canUserModifyWithdrawal(
        { userId: "user-1", status: "completed" },
        "user-2",
        true,
      )).toBe(true)
    })

    it("owner can modify pending withdrawal", () => {
      expect(canUserModifyWithdrawal(
        { userId: "user-1", status: "pending" },
        "user-1",
        false,
      )).toBe(true)
    })

    it("non-owner cannot modify", () => {
      expect(canUserModifyWithdrawal(
        { userId: "user-1", status: "pending" },
        "user-2",
        false,
      )).toBe(false)
    })
  })
})
