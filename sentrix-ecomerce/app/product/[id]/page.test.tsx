import { beforeEach, describe, expect, it, vi } from "vitest";
import { getProductById } from "@/lib/api";
import { generateMetadata } from "./page";
import type { Product } from "@/lib/types";

vi.mock("@/lib/api", () => ({ getProductById: vi.fn() }));

const product: Product = {
  id: "camera/1",
  name: "Cámara HD",
  description: "Cámara IP para interiores",
  price: 250,
  image_url: "/img/products/camera.jpg",
  stock: 5,
  category: "CCTV",
  brand: "Sentrix",
};

describe("product detail metadata", () => {
  beforeEach(() => vi.clearAllMocks());

  it("builds canonical, Open Graph and Twitter metadata from a product", async () => {
    vi.mocked(getProductById).mockResolvedValue({
      ok: true,
      product,
      sourceUrl: "/api/store/products/camera/1",
      error: null,
    });

    const metadata = await generateMetadata({
      params: Promise.resolve({ id: "camera/1" }),
    });

    expect(metadata).toMatchObject({
      title: "Cámara HD | SENTRIX",
      description: "Cámara IP para interiores",
      alternates: { canonical: "/product/camera%2F1" },
      openGraph: {
        url: "/product/camera%2F1",
        images: [
          {
            url: "https://sommetechnology.com/img/products/camera.jpg",
            width: 1200,
            height: 630,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        images: ["https://sommetechnology.com/img/products/camera.jpg"],
      },
    });
  });

  it("returns the not-found title when the catalog lookup fails", async () => {
    vi.mocked(getProductById).mockResolvedValue({
      ok: false,
      product: null,
      sourceUrl: "/api/store/products/missing",
      error: "Not found",
    });

    await expect(
      generateMetadata({ params: Promise.resolve({ id: "missing" }) }),
    ).resolves.toMatchObject({ title: "Producto no encontrado" });
  });
});
