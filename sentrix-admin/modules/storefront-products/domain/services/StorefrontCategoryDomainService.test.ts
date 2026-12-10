import { describe, expect, it } from "vitest"
import {
  getStorefrontCommercialCategoryName,
  getStorefrontCommercialCategoryKey,
} from "./StorefrontCategoryDomainService"

describe("StorefrontCategoryDomainService", () => {
  describe("getStorefrontCommercialCategoryName", () => {
    it("returns alias for known categories", () => {
      expect(getStorefrontCommercialCategoryName("Camara IP")).toBe("Camaras IP")
    })

    it("strips variant information", () => {
      expect(getStorefrontCommercialCategoryName("Camara IP 4MP")).toBe("Camaras IP")
    })

    it("title-cases unknown categories", () => {
      expect(getStorefrontCommercialCategoryName("luces led")).toBe("Luces Led")
    })

    it("uppercases special words", () => {
      expect(getStorefrontCommercialCategoryName("camara ip")).toBe("Camaras IP")
    })

    it("strips channel variants", () => {
      expect(getStorefrontCommercialCategoryName("Grabador 16ch")).toBe("Grabadores")
    })

    it("returns alias from Map", () => {
      expect(getStorefrontCommercialCategoryName("micro sd")).toBe("Micro SD")
    })
  })

  describe("getStorefrontCommercialCategoryKey", () => {
    it("generates comparable key", () => {
      const key = getStorefrontCommercialCategoryKey("Camara IP 4MP")
      expect(key).toBe("camaras ip")
    })

    it("normalizes accents", () => {
      const key = getStorefrontCommercialCategoryKey("Cámara IP")
      expect(key).toBe("camaras ip")
    })

    it("returns same key for similar categories", () => {
      const key1 = getStorefrontCommercialCategoryKey("Camara IP 4MP")
      const key2 = getStorefrontCommercialCategoryKey("Camara IP 8MP")
      expect(key1).toBe(key2)
    })
  })
})
