import { afterEach, describe, expect, it, vi } from "vitest";
import { generateQuotationPDFLikeSale } from "./quotation-pdf-html";
import type { Quotation } from "./types";

const { html2canvas, save } = vi.hoisted(() => ({
  html2canvas: vi.fn(),
  save: vi.fn(),
}));

vi.mock("html2canvas", () => ({ default: html2canvas }));
vi.mock("jspdf", async (importOriginal) => {
  const actual = await importOriginal<typeof import("jspdf")>();
  return {
    ...actual,
    default: class extends actual.default {
      constructor() {
        super();
        this.addImage = vi.fn();
        this.save = save;
      }
    },
  };
});

afterEach(() => vi.restoreAllMocks());

describe("quotation HTML PDF", () => {
  it("escapes user content and cleans up after rendering", async () => {
    vi.spyOn(window, "setTimeout").mockImplementation((callback) => {
      if (typeof callback === "function") callback();
      return 0 as unknown as ReturnType<typeof setTimeout>;
    });
    html2canvas.mockImplementation(async (element: HTMLElement) => {
      expect(element.innerHTML).toContain("&lt;img src=x onerror=alert(1)&gt;");
      return {
        width: 794,
        height: 1123,
        toDataURL: () => "mock-image",
      };
    });
    const quotation: Quotation = {
      id: "quote-42",
      date: new Date(),
      clientId: null,
      sellerUserId: "seller-1",
      subtotal: 0,
      tax: 0,
      discount: 0,
      total: 0,
      validUntil: new Date(),
      status: "draft",
      createdAt: new Date(),
      items: [],
      notes: "<img src=x onerror=alert(1)>",
    };

    await expect(
      generateQuotationPDFLikeSale(quotation),
    ).resolves.toBeUndefined();

    expect(save).toHaveBeenCalledWith("Cotizacion-quote-42.pdf");
    expect(document.querySelector("iframe")).toBeNull();
  });
});
