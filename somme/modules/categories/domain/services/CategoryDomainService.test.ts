import { describe, expect, it } from "vitest"
import {
  sanitizeCategoryName,
  getCategorySemanticKey,
  normalizeCategoryDescription,
  shouldUpdateCategoryDescription,
  sortCanonicalCategories,
} from "./CategoryDomainService"

describe("CategoryDomainService", () => {
  describe("sanitizeCategoryName", () => {
    it("trims whitespace", () => {
      expect(sanitizeCategoryName("  Camara  ")).toBe("Camara")
    })

    it("normalizes multiple spaces", () => {
      expect(sanitizeCategoryName("Camara   IP")).toBe("Camara IP")
    })
  })

  describe("getCategorySemanticKey", () => {
    it("lowercases and strips accents", () => {
      expect(getCategorySemanticKey("CÁMARA")).toBe("camara")
    })

    it("removes special characters", () => {
      expect(getCategorySemanticKey("Cámara IP!")).toBe("camara ip")
    })

    it("singularizes tokens", () => {
      expect(getCategorySemanticKey("Cámaras IP")).toBe("camara ip")
    })

    it("preserves invariable tokens", () => {
      expect(getCategorySemanticKey("cctv")).toBe("cctv")
    })

    it("keeps wifi uppercase by not singularizing", () => {
      // wifi is invariable
      expect(getCategorySemanticKey("Repetidores de wifi")).toBe("repetidor de wifi")
    })
  })

  describe("normalizeCategoryDescription", () => {
    it("returns null for empty", () => {
      expect(normalizeCategoryDescription("")).toBeNull()
    })

    it("truncates long descriptions", () => {
      const long = "a".repeat(300)
      const result = normalizeCategoryDescription(long)
      expect(result?.length).toBe(220)
      expect(result?.endsWith("...")).toBe(true)
    })
  })

  describe("shouldUpdateCategoryDescription", () => {
    it("returns true when current is null", () => {
      expect(shouldUpdateCategoryDescription(null, "Nueva", "Cat")).toBe(true)
    })

    it("returns true when current equals name semantically", () => {
      expect(shouldUpdateCategoryDescription("Camaras", "Camaras detalladas", "Cámaras")).toBe(true)
    })

    it("returns false when next is null/empty", () => {
      expect(shouldUpdateCategoryDescription("old", null, "Cat")).toBe(false)
    })
  })

  describe("sortCanonicalCategories", () => {
    const catA = { name: "A", _count: { children: 2, products: 5, productCatalogs: 0 } }
    const catB = { name: "B", _count: { children: 1, products: 5, productCatalogs: 0 } }

    it("sorts by children count first", () => {
      expect(sortCanonicalCategories(catA, catB)).toBeLessThan(0)
    })

    it("returns 0 for equal categories", () => {
      expect(sortCanonicalCategories(catA, catA)).toBe(0)
    })
  })
})
