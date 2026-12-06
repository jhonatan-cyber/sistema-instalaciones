import { afterEach, describe, expect, it, vi } from "vitest";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { tableEndY } from "./pdf-helpers";
import { generateInstallationKitPDF } from "./pdf-generator";
import type { InstallationKit } from "./types";

const { save } = vi.hoisted(() => ({ save: vi.fn() }));
vi.mock("jspdf", async (importOriginal) => {
  const actual = await importOriginal<typeof import("jspdf")>();
  return {
    ...actual,
    default: class extends actual.default {
      constructor() {
        super();
        this.save = save;
      }
    },
  };
});

afterEach(() => vi.restoreAllMocks());

describe("installation kit PDF", () => {
  it("reads the table position from the real AutoTable plugin", () => {
    const doc = new jsPDF();
    expect(tableEndY(doc, 42)).toBe(42);
    autoTable(doc, { startY: 50, body: [["Camera", "2"]] });
    expect(tableEndY(doc, 42)).toBeGreaterThan(50);
  });

  it("generates and saves a kit using the real PDF libraries", async () => {
    vi.spyOn(
      jsPDF.API as unknown as Pick<jsPDF, "addImage">,
      "addImage",
    ).mockImplementation(() => {
      throw new Error("Logo unavailable");
    });
    let document = "";
    save.mockImplementation(function (this: jsPDF) {
      document = this.output();
      return this;
    });
    const kit: InstallationKit = {
      id: "kit-test",
      name: "Kit Camaras",
      price: 1500,
      components: [{ name: "Camara IP", quantity: 2 }],
      features: ["Soporte tecnico"],
      warranty: "1",
      installationIncluded: true,
      status: "active",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    await expect(generateInstallationKitPDF(kit)).resolves.toBeUndefined();
    expect(save).toHaveBeenCalledWith("Kit-Kit-Camaras.pdf");
    expect(document).toContain("%PDF-");
    expect(document).toContain("CAMARA IP");
    expect(document).toContain("SOPORTE TECNICO");
  });
});
