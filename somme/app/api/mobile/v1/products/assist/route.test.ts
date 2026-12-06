import type { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AiDomainError } from "@/modules/ai/domain/ai";

const requireProductReadPermissionMock = vi.fn();
const suggestProductFeaturesWithAiMock = vi.fn();
const suggestProductImagesWithAiMock = vi.fn();

vi.mock("@/lib/server/product-access", () => ({
  requireProductReadPermission: requireProductReadPermissionMock,
}));

vi.mock("@/lib/api-permissions", () => ({
  isPermissionError: (result: unknown) => result instanceof Response,
}));

vi.mock("@/modules/ai/interface/api/ai", () => ({
  suggestProductFeaturesWithAi: suggestProductFeaturesWithAiMock,
  suggestProductImagesWithAi: suggestProductImagesWithAiMock,
}));

describe("mobile product AI assistance API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    requireProductReadPermissionMock.mockResolvedValue({ userId: "user-1" });
  });

  it("generates a product description from the submitted catalog data", async () => {
    suggestProductFeaturesWithAiMock.mockResolvedValueOnce({
      features: ["RESOLUCIÓN 4 MP", "VISIÓN NOCTURNA"],
    });
    const { POST } = await import("./route");
    const body = { action: "description", name: "Cámara", brandName: "Dahua" };
    const response = await POST(
      new Request("http://localhost/api/mobile/v1/products/assist", {
        method: "POST",
        body: JSON.stringify(body),
      }) as unknown as NextRequest,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      description: "RESOLUCIÓN 4 MP\nVISIÓN NOCTURNA",
    });
    expect(suggestProductFeaturesWithAiMock).toHaveBeenCalledWith(body);
  });

  it("generates a point-by-point feature list for mobile product forms", async () => {
    suggestProductFeaturesWithAiMock.mockResolvedValueOnce({
      features: ["RESOLUCIÓN 4 MP", "VISIÓN NOCTURNA"],
    });
    const { POST } = await import("./route");
    const body = {
      action: "features",
      name: "Cámara",
      brandName: "Dahua",
      categoryName: "Seguridad",
    };
    const response = await POST(
      new Request("http://localhost/api/mobile/v1/products/assist", {
        method: "POST",
        body: JSON.stringify(body),
      }) as unknown as NextRequest,
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      features: ["RESOLUCIÓN 4 MP", "VISIÓN NOCTURNA"],
    });
    expect(suggestProductFeaturesWithAiMock).toHaveBeenCalledWith(body);
  });

  it("reports AI timeouts instead of returning an empty description", async () => {
    suggestProductFeaturesWithAiMock.mockRejectedValueOnce(
      new AiDomainError(
        "AI_TIMEOUT",
        "El servicio de IA tardó demasiado en responder.",
      ),
    );
    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/mobile/v1/products/assist", {
        method: "POST",
        body: JSON.stringify({ action: "description", name: "Cámara" }),
      }) as unknown as NextRequest,
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({
      error: "El servicio de IA tardó demasiado en responder.",
      code: "AI_TIMEOUT",
    });
  });

  it("returns image candidates and rejects unsupported actions", async () => {
    suggestProductImagesWithAiMock.mockResolvedValueOnce({
      suggestions: [{ imageUrl: "https://example.test/camera.jpg" }],
    });
    const { POST } = await import("./route");
    const suggestionsResponse = await POST(
      new Request("http://localhost/api/mobile/v1/products/assist", {
        method: "POST",
        body: JSON.stringify({ action: "images", name: "Cámara" }),
      }) as unknown as NextRequest,
    );
    const invalidResponse = await POST(
      new Request("http://localhost/api/mobile/v1/products/assist", {
        method: "POST",
        body: JSON.stringify({ action: "other" }),
      }) as unknown as NextRequest,
    );

    expect(suggestionsResponse.status).toBe(200);
    expect((await suggestionsResponse.json()).suggestions).toHaveLength(1);
    expect(invalidResponse.status).toBe(400);
  });
});
