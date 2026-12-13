import { describe, expect, it } from "vitest";
import {
  getMatchLabel,
  getQualityScore,
  getTrustScore,
  rankSuggestion,
} from "./product-image-ranking";
import type { ProductImageSuggestionInput } from "./ProductImageSuggestionService";

const product: ProductImageSuggestionInput = {
  name: "Cámara DS-2CD2143G2",
  brandName: "Hikvision",
  model: "DS-2CD2143G2",
  categoryName: "Cámaras",
};

describe("product image ranking", () => {
  it("scores trusted, high-resolution product matches and assigns a label", () => {
    const suggestion = rankSuggestion(
      product,
      "Hikvision DS-2CD2143G2 camera",
      {
        image: "https://hikvision.com/images/camera.jpg",
        thumbnail: "https://hikvision.com/images/camera-thumb.jpg",
        url: "https://hikvision.com/products/camera",
        title: "Cámara Hikvision DS-2CD2143G2 4MP",
        width: 1200,
        height: 1000,
      },
      0,
    );

    expect(suggestion).not.toBeNull();
    expect(suggestion).toMatchObject({
      sourceDomain: "hikvision.com",
      trustScore: 40,
      qualityScore: 20,
      matchLabel: "high",
    });
    expect(suggestion?.reasons).toContain("Modelo detectado");
  });

  it("rejects blocked hosts and unsupported image URLs", () => {
    expect(
      rankSuggestion(
        product,
        "camera",
        {
          image: "https://images.test/camera.jpg",
          url: "https://pinterest.com/pin/1",
          title: "Hikvision camera DS-2CD2143G2",
          width: 1200,
          height: 1000,
        },
        0,
      ),
    ).toBeNull();

    expect(
      rankSuggestion(
        product,
        "camera",
        {
          image: "data:image/png;base64,abc",
          url: "https://hikvision.com/products/camera",
          title: "Hikvision camera",
        },
        0,
      ),
    ).toBeNull();
  });

  it("scores trusted-domain tiers and image resolution boundaries", () => {
    const reasons: string[] = [];
    expect(getTrustScore("store.hikvision.com", reasons)).toBe(40);
    expect(getTrustScore("shop.memorykings.com.pe", reasons)).toBe(20);
    expect(getTrustScore("pinterest.com", reasons)).toBe(-100);
    expect(getQualityScore(200, 1200, reasons)).toBe(-20);
    expect(getQualityScore(500, 600, reasons)).toBe(12);
    expect(getQualityScore(900, 1000, reasons)).toBe(20);
  });

  it("maps scores to the existing match-label thresholds", () => {
    expect(getMatchLabel(60)).toBe("high");
    expect(getMatchLabel(35)).toBe("medium");
    expect(getMatchLabel(34)).toBe("low");
  });
});
